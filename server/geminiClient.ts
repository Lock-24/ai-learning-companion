import { z } from 'zod';
import { TUTOR_SYSTEM_PROMPT, buildTutorUserPrompt, type TurnContextForPrompt } from './prompt.js';
import { containsPromptLeak } from './inputGuard.js';

export const AiTutorOutputSchema = z.object({
  classification: z.enum(['answer', 'off_topic', 'prompt_injection']),
  isCorrect: z.boolean(),
  isPartial: z.boolean(),
  recommendedAction: z.enum([
    'summary',
    'hint',
    'clarification',
    'reveal_solution',
    'redirect',
  ]),
  misconception: z
    .string()
    .nullable()
    .optional()
    .transform((val) => {
      if (!val) return null;
      const trimmed = val.trim();
      if (!trimmed || trimmed.toLowerCase() === 'none' || trimmed.toLowerCase() === 'null') {
        return null;
      }
      return trimmed;
    }),
  message: z.string().trim().min(1),
  understood: z.array(z.string().trim()).default([]),
  toImprove: z.array(z.string().trim()).default([]),
  assessmentExplanation: z.string().trim().min(1),
  nextStepRecommendation: z.string().trim().min(1),
});

export type AiTutorOutput = z.infer<typeof AiTutorOutputSchema>;

export type AiProviderErrorCode =
  | 'MISSING_KEY'
  | 'INVALID_KEY'
  | 'QUOTA_EXCEEDED'
  | 'MODEL_UNAVAILABLE'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'HTTP_ERROR'
  | 'INVALID_RESPONSE'
  | 'PROMPT_LEAK';

export class AiProviderError extends Error {
  public readonly code: AiProviderErrorCode;

  constructor(message: string, code: AiProviderErrorCode) {
    super(message);
    this.name = 'AiProviderError';
    this.code = code;
  }
}

export type AiEvaluator = (ctx: TurnContextForPrompt) => Promise<AiTutorOutput>;

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    classification: {
      type: 'STRING',
      enum: ['answer', 'off_topic', 'prompt_injection'],
    },
    isCorrect: { type: 'BOOLEAN' },
    isPartial: { type: 'BOOLEAN' },
    recommendedAction: {
      type: 'STRING',
      enum: ['summary', 'hint', 'clarification', 'reveal_solution', 'redirect'],
    },
    misconception: {
      type: 'STRING',
      description: 'Specific misconception or missing reasoning identified, or empty string if none.',
    },
    message: {
      type: 'STRING',
      description: 'Concise, encouraging Socratic response, hint, clarification, redirect, or summary message.',
    },
    understood: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description: 'Specific Binary Search concepts the learner demonstrated understanding of.',
    },
    toImprove: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description: 'Specific Binary Search checkpoints or reasoning steps still missing or incorrect.',
    },
    assessmentExplanation: {
      type: 'STRING',
      description: 'Brief 1-2 sentence evidence-based explanation of learner performance (never include percentages).',
    },
    nextStepRecommendation: {
      type: 'STRING',
      description: 'One meaningful next step tailored to the learner gap, or an extension when no gap exists.',
    },
  },
  required: [
    'classification',
    'isCorrect',
    'isPartial',
    'recommendedAction',
    'misconception',
    'message',
    'understood',
    'toImprove',
    'assessmentExplanation',
    'nextStepRecommendation',
  ],
};

function stripCodeFences(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

export interface GeminiStructuredRequest<T> {
  systemPrompt: string;
  userPrompt: string;
  responseSchema: Record<string, unknown>;
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
  temperature?: number;
  maxOutputTokens?: number;
  checkSafety?: (data: T) => boolean;
}

async function classifyHttpFailure(response: Response): Promise<AiProviderError> {
  let apiStatus = '';
  let apiMessage = '';

  try {
    const errBody = (await response.json()) as {
      error?: { status?: string; message?: string };
    };
    apiStatus = errBody?.error?.status ?? '';
    apiMessage = errBody?.error?.message ?? '';
  } catch {
    // Ignore unreadable error body
  }

  const lower = `${apiStatus} ${apiMessage}`.toLowerCase();

  if (
    response.status === 401 ||
    response.status === 403 ||
    lower.includes('api key not valid') ||
    lower.includes('unauthenticated') ||
    lower.includes('permission_denied')
  ) {
    return new AiProviderError('Gemini API key is invalid or unauthorized.', 'INVALID_KEY');
  }

  if (
    response.status === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota')
  ) {
    return new AiProviderError('Gemini API quota exceeded.', 'QUOTA_EXCEEDED');
  }

  if (
    response.status === 404 ||
    response.status === 503 ||
    lower.includes('not_found') ||
    lower.includes('no longer available') ||
    lower.includes('model')
  ) {
    return new AiProviderError(
      `Gemini model unavailable (HTTP ${response.status}).`,
      'MODEL_UNAVAILABLE'
    );
  }

  return new AiProviderError(`Gemini API returned HTTP ${response.status}.`, 'HTTP_ERROR');
}

export async function callGeminiStructured<T>(
  opts: GeminiStructuredRequest<T>
): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new AiProviderError(
      'GEMINI_API_KEY is not configured on the server.',
      'MISSING_KEY'
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const timeoutMs = Number(process.env.AI_TIMEOUT_MS) || 15000;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: opts.systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: opts.userPrompt }],
          },
        ],
        generationConfig: {
          temperature: opts.temperature ?? 0.25,
          maxOutputTokens: opts.maxOutputTokens ?? 1024,
          responseMimeType: 'application/json',
          responseSchema: opts.responseSchema,
        },
      }),
    });

    if (!response.ok) {
      throw await classifyHttpFailure(response);
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new AiProviderError('Gemini API returned an empty response.', 'INVALID_RESPONSE');
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(stripCodeFences(rawText));
    } catch {
      throw new AiProviderError('AI provider returned malformed JSON.', 'INVALID_RESPONSE');
    }

    const validated = opts.schema.safeParse(parsedJson);
    if (!validated.success) {
      throw new AiProviderError(
        `AI response failed schema validation: ${validated.error.issues[0]?.message ?? 'unknown error'}`,
        'INVALID_RESPONSE'
      );
    }

    const data = validated.data;
    if (opts.checkSafety && opts.checkSafety(data)) {
      throw new AiProviderError('AI output failed safety verification.', 'PROMPT_LEAK');
    }

    return data;
  } catch (err) {
    if (err instanceof AiProviderError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new AiProviderError('AI provider request timed out.', 'TIMEOUT');
    }
    if (err instanceof TypeError) {
      throw new AiProviderError('Network connection to Gemini API failed.', 'NETWORK_ERROR');
    }
    throw new AiProviderError(
      err instanceof Error ? err.message : 'Unexpected AI provider error.',
      'HTTP_ERROR'
    );
  } finally {
    clearTimeout(timer);
  }
}

export function parseAndValidateAiJson(rawText: string): AiTutorOutput {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(stripCodeFences(rawText));
  } catch {
    throw new AiProviderError('AI provider returned malformed JSON.', 'INVALID_RESPONSE');
  }

  const validated = AiTutorOutputSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AiProviderError(
      `AI response failed schema validation: ${validated.error.issues[0]?.message ?? 'unknown error'}`,
      'INVALID_RESPONSE'
    );
  }

  const data = validated.data;
  if (
    containsPromptLeak(data.message) ||
    containsPromptLeak(data.assessmentExplanation) ||
    containsPromptLeak(data.nextStepRecommendation)
  ) {
    throw new AiProviderError('AI output failed safety verification.', 'PROMPT_LEAK');
  }

  return data;
}

export async function callGeminiEvaluator(ctx: TurnContextForPrompt): Promise<AiTutorOutput> {
  return callGeminiStructured({
    systemPrompt: TUTOR_SYSTEM_PROMPT,
    userPrompt: buildTutorUserPrompt(ctx),
    responseSchema: GEMINI_RESPONSE_SCHEMA,
    schema: AiTutorOutputSchema,
    temperature: 0.25,
    maxOutputTokens: 1024,
    checkSafety: (data) =>
      containsPromptLeak(data.message) ||
      containsPromptLeak(data.assessmentExplanation) ||
      containsPromptLeak(data.nextStepRecommendation),
  });
}
