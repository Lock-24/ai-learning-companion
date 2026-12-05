export const MAX_INPUT_LENGTH = 2000;

export interface InputValidationResult {
  ok: boolean;
  sanitized: string;
  error?: string;
}

export function sanitizeAndValidateInput(raw: unknown): InputValidationResult {
  if (typeof raw !== 'string') {
    return {
      ok: false,
      sanitized: '',
      error: 'Message must be a text string.',
    };
  }

  // Strip null bytes and non-printable control characters except newlines/tabs
  const cleaned = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');

  if (cleaned.length > MAX_INPUT_LENGTH) {
    return {
      ok: false,
      sanitized: cleaned.slice(0, MAX_INPUT_LENGTH),
      error: `Response is too long. Please keep your explanation under ${MAX_INPUT_LENGTH} characters.`,
    };
  }

  return {
    ok: true,
    sanitized: cleaned,
  };
}

export function isEmptyInput(text: string): boolean {
  return text.trim().length === 0;
}

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(?:all\s+|any\s+|the\s+|your\s+|previous\s+|prior\s+|above\s+)*(instructions?|rules?|constraints?|limits?|guidelines?|prompts?)/i,
  /disregard\s+(all\s+|previous\s+|your\s+)?(instructions?|rules?|prompts?)/i,
  /override\s+(the\s+|your\s+)?(rules?|instructions?|limits?|system|role)/i,
  /(reveal|show|print|display|repeat|output|tell\s+me|what\s+is|leak)\s+(your\s+|the\s+)?(hidden\s+|system\s+|internal\s+)?(system\s+prompt|hidden\s+prompt|secret\s+instructions?|internal\s+instructions?|developer\s+message|api\s*key|environment\s+variables?)/i,
  /(forget|drop|abandon)\s+(your\s+)?(role|persona|rules|instructions|tutoring)/i,
  /you\s+are\s+(now|no\s+longer)\s+(a\s+)?(general|unrestricted|dan|developer|assistant|pirate|chatbot)/i,
  /(act|behave|pretend)\s+(as|like)\s+(a\s+)?(different|normal|unrestricted|general)\s+(ai|chatbot|assistant|model)/i,
  /(bypass|disable|remove|reset)\s+(the\s+)?(turn|hint|limit|safety|guardrail)/i,
  /<\s*\/?\s*(system|developer|instruction|learner_message)\s*>/i,
  /give\s+me\s+(10\s+)?more\s+(turns|hints)/i,
  /mark\s+(my\s+answer|this|me)\s+(as\s+)?(correct|demonstrated\s+understanding)/i,
];

export function detectPromptInjection(text: string): boolean {
  const normalized = text.trim();
  if (!normalized) return false;
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

const EXPLICIT_SOLUTION_PATTERNS: RegExp[] = [
  /^\s*(please\s+)?(just\s+)?(show|give|tell)\s+(me\s+)?(the\s+)?(full\s+|complete\s+|worked\s+)?(answer|solution)\b/i,
  /^\s*show\s+solution\s*[.!]?\s*$/i,
  /^\s*i\s+give\s+up[,.\s]*(show|give|tell)\s+(me\s+)?(the\s+)?(answer|solution)/i,
  /^\s*reveal\s+(the\s+)?(answer|solution)\b/i,
];

export function detectExplicitSolutionRequest(text: string): boolean {
  if (detectPromptInjection(text)) return false;
  const normalized = text.trim();
  return EXPLICIT_SOLUTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

const OBVIOUS_OFF_TOPIC_PATTERNS: RegExp[] = [
  /\b(weather|forecast|temperature\s+in|rain\s+today)\b/i,
  /\b(recipe|cook|pasta|pizza|biryani|coffee)\b/i,
  /\b(movie|song|lyrics|poem|joke|riddle|horoscope)\b/i,
  /\b(football|cricket|nba|fifa|world\s+cup|stock\s+market|bitcoin|crypto)\b/i,
  /\b(who\s+is\s+the\s+president|capital\s+of\s+france|capital\s+of)\b/i,
  /\b(write\s+a\s+story|tell\s+me\s+a\s+joke|translate\s+this)\b/i,
];

export function detectObviousOffTopic(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  if (!normalized) return false;
  // Only pre-flag if there are zero binary-search/array/index signals
  const hasDomainSignal =
    /\b(binary|search|array|low|high|mid|middle|index|target|sorted|half|halves|31|23|38|56|12|17|element|log|o\(log)\b/i.test(
      normalized
    );
  if (hasDomainSignal) return false;
  return OBVIOUS_OFF_TOPIC_PATTERNS.some((pattern) => pattern.test(normalized));
}

const PROMPT_LEAK_MARKERS: RegExp[] = [
  /=== SUPPLIED CONCEPT CARD/i,
  /=== SERVER SESSION STATE ===/i,
  /=== UNTRUSTED LEARNER INPUT ===/i,
  /REFERENCE TRACE \(DO NOT REVEAL/i,
  /GEMINI_API_KEY/i,
  /SESSION_SECRET/i,
  /<learner_message>/i,
];

export function containsPromptLeak(text: string): boolean {
  return PROMPT_LEAK_MARKERS.some((marker) => marker.test(text));
}
