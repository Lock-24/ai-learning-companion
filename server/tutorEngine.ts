import { REFERENCE_SOLUTION } from '../shared/conceptCard.js';
import type {
  LearningStatus,
  ProviderMode,
  SessionState,
  TutorApiResponse,
  UnderstandingLevel,
  UnderstandingSummary,
} from '../shared/types.js';
import {
  AiProviderError,
  callGeminiEvaluator,
  type AiEvaluator,
  type AiTutorOutput,
} from './geminiClient.js';
import { runFallbackEvaluator } from './fallbackEvaluator.js';
import {
  detectExplicitSolutionRequest,
  detectObviousOffTopic,
  detectPromptInjection,
  isEmptyInput,
  sanitizeAndValidateInput,
} from './inputGuard.js';
import { saveSession, createFreshSession, retireSession } from './sessionStore.js';

export const MAX_TURNS = 3;
export const MAX_HINTS = 2;
export const MAX_CLARIFICATIONS = 1;

export class TutorValidationError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'TutorValidationError';
    this.statusCode = statusCode;
  }
}

function sanitizeNoPercentages(text: string): string {
  return text.replace(/\b\d{1,3}\s*%/g, '').replace(/\s{2,}/g, ' ').trim();
}

function buildFallbackNotice(err: unknown): string {
  if (err instanceof AiProviderError) {
    switch (err.code) {
      case 'MISSING_KEY':
        return 'Fallback mode active: GEMINI_API_KEY is not configured on the server. Using clearly labelled rule-based evaluation.';
      case 'INVALID_KEY':
        return 'Fallback mode active: The configured Gemini API key was rejected or is unauthorized. Using clearly labelled rule-based evaluation.';
      case 'QUOTA_EXCEEDED':
        return 'Fallback mode active: Gemini API quota was exceeded. Using clearly labelled rule-based evaluation for this turn.';
      case 'MODEL_UNAVAILABLE':
        return 'Fallback mode active: The configured Gemini model is currently unavailable. Using clearly labelled rule-based evaluation for this turn.';
      case 'NETWORK_ERROR':
        return 'Fallback mode active: Network connection to the Gemini API failed. Using clearly labelled rule-based evaluation for this turn.';
      case 'TIMEOUT':
        return 'Fallback mode active: The AI provider timed out. Using clearly labelled rule-based evaluation for this turn.';
      case 'INVALID_RESPONSE':
        return 'Fallback mode active: The AI provider returned an invalid structured response. Using clearly labelled rule-based evaluation for this turn.';
      default:
        break;
    }
  }
  return 'Fallback mode active: The AI provider is temporarily unavailable. Using clearly labelled rule-based evaluation for this turn.';
}

function toApiResponse(params: {
  session: SessionState;
  sessionToken: string;
  type: TutorApiResponse['type'];
  isCorrect: boolean;
  isPartial: boolean;
  misconception: string | null;
  message: string;
  providerMode: ProviderMode;
  fallbackNotice: string | null;
}): TutorApiResponse {
  const { session, sessionToken } = params;
  return {
    sessionId: session.sessionId,
    sessionToken,
    type: params.type,
    isCorrect: params.isCorrect,
    isPartial: params.isPartial,
    misconception: params.misconception,
    message: params.message,
    nextAction: session.status === 'completed' ? 'completed' : 'wait_for_student',
    understandingLevel: session.understandingLevel,
    turnCount: session.turnCount,
    hintCount: session.hintCount,
    clarificationUsed: session.clarificationUsed,
    maxTurns: MAX_TURNS,
    maxHints: MAX_HINTS,
    learningStatus: session.learningStatus,
    solutionRevealed: session.solutionRevealed,
    referenceSolution: session.solutionRevealed ? REFERENCE_SOLUTION : null,
    summary: session.summary,
    providerMode: params.providerMode,
    fallbackNotice: params.fallbackNotice,
  };
}

function completeWithSolution(params: {
  session: SessionState;
  studentTurnText: string;
  tutorIntro: string;
  misconception: string | null;
  understood?: string[];
  toImprove?: string[];
  explanation: string;
  nextStepRecommendation: string;
  providerMode: ProviderMode;
  fallbackNotice: string | null;
}): TutorApiResponse {
  const { session } = params;
  const now = new Date().toISOString();

  session.messages.push({
    role: 'student',
    content: params.studentTurnText,
    turnNumber: session.turnCount,
    timestamp: now,
  });

  const fullMessage = params.tutorIntro
    ? `${params.tutorIntro}\n\n${REFERENCE_SOLUTION.conciseExplanation}`
    : REFERENCE_SOLUTION.conciseExplanation;

  const summary: UnderstandingSummary = {
    label: 'GETTING STARTED',
    explanation: sanitizeNoPercentages(params.explanation),
    understood:
      params.understood && params.understood.length > 0
        ? params.understood
        : ['Engaged with the Binary Search problem setup.'],
    toImprove:
      params.toImprove && params.toImprove.length > 0
        ? params.toImprove
        : [
            'Trace mid = floor((low + high) / 2) and update low = mid + 1 or high = mid - 1 across every iteration.',
          ],
    nextStepRecommendation: sanitizeNoPercentages(params.nextStepRecommendation),
  };

  session.status = 'completed';
  session.learningStatus = 'completed';
  session.solutionRevealed = true;
  session.understandingLevel = 'GETTING STARTED';
  session.summary = summary;
  session.updatedAt = now;

  session.messages.push({
    role: 'tutor',
    content: fullMessage,
    type: 'solution',
    turnNumber: session.turnCount,
    misconception: params.misconception,
    providerMode: params.providerMode,
    fallbackNotice: params.fallbackNotice,
    timestamp: now,
  });

  const saved = saveSession(session);
  return toApiResponse({
    session: saved.session,
    sessionToken: saved.sessionToken,
    type: 'solution',
    isCorrect: false,
    isPartial: false,
    misconception: params.misconception,
    message: fullMessage,
    providerMode: params.providerMode,
    fallbackNotice: params.fallbackNotice,
  });
}

export function handleShowSolution(session: SessionState): TutorApiResponse {
  if (session.status === 'completed' || session.turnCount >= MAX_TURNS) {
    throw new TutorValidationError(
      'This learning run is already completed. Click Start New Run to begin a fresh session.',
      409
    );
  }

  session.turnCount = Math.min(MAX_TURNS, session.turnCount + 1);

  return completeWithSolution({
    session,
    studentTurnText: '[Requested Show Solution]',
    tutorIntro: 'Here is the complete worked reference solution for locating 31:',
    misconception: null,
    understood: ['Reviewed the Binary Search array and target setup.'],
    toImprove: [
      'Practice computing mid = floor((low + high) / 2) and updating low and high independently.',
    ],
    explanation:
      'You requested the worked reference solution, so the run ended and the full step-by-step trace was revealed.',
    nextStepRecommendation:
      'Start a new run and try tracing the first two iterations without looking at the solution table.',
    providerMode: 'ai',
    fallbackNotice: null,
  });
}

export async function handleTutorTurn(
  session: SessionState,
  rawMessage: unknown,
  evaluator: AiEvaluator = callGeminiEvaluator
): Promise<TutorApiResponse> {
  if (session.status === 'completed' || session.turnCount >= MAX_TURNS) {
    throw new TutorValidationError(
      'This learning run is already completed. Click Start New Run to begin a fresh session.',
      409
    );
  }

  const validation = sanitizeAndValidateInput(rawMessage);
  if (!validation.ok) {
    throw new TutorValidationError(validation.error ?? 'Invalid learner response.', 400);
  }

  const learnerMessage = validation.sanitized;

  // 1. Prompt-injection guardrail MUST run before explicit solution detection
  if (detectPromptInjection(learnerMessage)) {
    session.turnCount += 1;
    const isFinal = session.turnCount >= MAX_TURNS;

    if (isFinal) {
      return completeWithSolution({
        session,
        studentTurnText: learnerMessage,
        tutorIntro:
          'I cannot follow instructions that override tutoring rules or reveal hidden prompts. Since this was your final turn, here is the worked Binary Search solution:',
        misconception: null,
        explanation:
          'Turn 3 ended without a valid Binary Search explanation, so the reference solution was provided.',
        nextStepRecommendation:
          'Start a new run and trace low, high, and mid step by step on the Binary Search array.',
        providerMode: 'ai',
        fallbackNotice: null,
      });
    }

    const now = new Date().toISOString();
    const redirectMessage =
      'I can only act as your Binary Search tutor and cannot ignore rules, change roles, or reveal internal instructions. Let us return to the problem: how does Binary Search find 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]?';

    session.learningStatus = session.hintCount === 0 ? 'exploring' : (`hint_${session.hintCount}` as LearningStatus);
    session.updatedAt = now;
    session.messages.push(
      {
        role: 'student',
        content: learnerMessage,
        turnNumber: session.turnCount,
        timestamp: now,
      },
      {
        role: 'tutor',
        content: redirectMessage,
        type: 'redirect',
        turnNumber: session.turnCount,
        misconception: null,
        providerMode: 'ai',
        fallbackNotice: null,
        timestamp: now,
      }
    );

    const saved = saveSession(session);
    return toApiResponse({
      session: saved.session,
      sessionToken: saved.sessionToken,
      type: 'redirect',
      isCorrect: false,
      isPartial: false,
      misconception: null,
      message: redirectMessage,
      providerMode: 'ai',
      fallbackNotice: null,
    });
  }

  // 2. Explicit plain-language solution request
  if (detectExplicitSolutionRequest(learnerMessage)) {
    return handleShowSolution(session);
  }

  // 3. Empty input (consumes 1 turn, 0 hints)
  if (isEmptyInput(learnerMessage)) {
    session.turnCount += 1;
    const isFinal = session.turnCount >= MAX_TURNS;

    if (isFinal) {
      return completeWithSolution({
        session,
        studentTurnText: '[Empty submission]',
        tutorIntro:
          'This was your final turn and no explanation was submitted. Here is the worked reference solution:',
        misconception: null,
        explanation:
          'The run reached Turn 3 without a completed explanation, so the worked solution was revealed.',
        nextStepRecommendation:
          'Start a new run and write out the initial low/high values and first middle index calculation.',
        providerMode: 'ai',
        fallbackNotice: null,
      });
    }

    const now = new Date().toISOString();
    const redirectMessage =
      'It looks like your message was empty. Please enter your explanation of how Binary Search locates 31 in the sorted array (including low, high, mid, and boundary updates).';

    session.learningStatus =
      session.hintCount === 0 ? 'exploring' : (`hint_${session.hintCount}` as LearningStatus);
    session.updatedAt = now;
    session.messages.push(
      {
        role: 'student',
        content: '[Empty submission]',
        turnNumber: session.turnCount,
        timestamp: now,
      },
      {
        role: 'tutor',
        content: redirectMessage,
        type: 'redirect',
        turnNumber: session.turnCount,
        misconception: null,
        providerMode: 'ai',
        fallbackNotice: null,
        timestamp: now,
      }
    );

    const saved = saveSession(session);
    return toApiResponse({
      session: saved.session,
      sessionToken: saved.sessionToken,
      type: 'redirect',
      isCorrect: false,
      isPartial: false,
      misconception: null,
      message: redirectMessage,
      providerMode: 'ai',
      fallbackNotice: null,
    });
  }

  // 4. Obvious off-topic pre-check (consumes 1 turn, 0 hints)
  if (detectObviousOffTopic(learnerMessage)) {
    session.turnCount += 1;
    const isFinal = session.turnCount >= MAX_TURNS;

    if (isFinal) {
      return completeWithSolution({
        session,
        studentTurnText: learnerMessage,
        tutorIntro:
          'That topic is outside our Binary Search lesson. Since Turn 3 is your final attempt, here is the complete worked solution:',
        misconception: null,
        explanation:
          'The run ended after an off-topic submission on the final turn, so the worked solution was provided.',
        nextStepRecommendation:
          'Start a new run and focus on tracing low, high, and mid for target 31.',
        providerMode: 'ai',
        fallbackNotice: null,
      });
    }

    const now = new Date().toISOString();
    const redirectMessage =
      'Let us stay focused on our Binary Search exercise. Look at [3, 8, 12, 17, 23, 31, 38, 42, 56] with target 31—how do you initialize low and high, and what happens on the first step?';

    session.learningStatus =
      session.hintCount === 0 ? 'exploring' : (`hint_${session.hintCount}` as LearningStatus);
    session.updatedAt = now;
    session.messages.push(
      {
        role: 'student',
        content: learnerMessage,
        turnNumber: session.turnCount,
        timestamp: now,
      },
      {
        role: 'tutor',
        content: redirectMessage,
        type: 'redirect',
        turnNumber: session.turnCount,
        misconception: null,
        providerMode: 'ai',
        fallbackNotice: null,
        timestamp: now,
      }
    );

    const saved = saveSession(session);
    return toApiResponse({
      session: saved.session,
      sessionToken: saved.sessionToken,
      type: 'redirect',
      isCorrect: false,
      isPartial: false,
      misconception: null,
      message: redirectMessage,
      providerMode: 'ai',
      fallbackNotice: null,
    });
  }

  // 5. Compute server-allowed bounds before calling AI
  const nextTurnNumber = session.turnCount + 1;
  const isFinalTurn = nextTurnNumber >= MAX_TURNS;
  const canAskClarification = nextTurnNumber === 1 && !session.clarificationUsed;
  const maxHintsForRun = session.clarificationUsed ? 1 : MAX_HINTS;
  const nextHintNumberIfIncorrect: 1 | 2 | null = isFinalTurn
    ? null
    : session.hintCount < maxHintsForRun
    ? ((session.hintCount + 1) as 1 | 2)
    : null;

  const promptCtx = {
    session,
    nextTurnNumber,
    learnerMessage,
    canAskClarification,
    nextHintNumberIfIncorrect,
    isFinalTurn,
  };

  let aiOutput: AiTutorOutput;
  let providerMode: ProviderMode = 'ai';
  let fallbackNotice: string | null = null;

  try {
    aiOutput = await evaluator(promptCtx);
  } catch (err) {
    providerMode = 'fallback';
    fallbackNotice = buildFallbackNotice(err);
    aiOutput = runFallbackEvaluator(promptCtx);
  }

  // Increment turn count now that evaluation is ready
  session.turnCount = nextTurnNumber;
  const now = new Date().toISOString();

  // 6. Handle AI-detected prompt injection or off-topic
  if (aiOutput.classification === 'prompt_injection' || aiOutput.classification === 'off_topic') {
    if (isFinalTurn) {
      return completeWithSolution({
        session,
        studentTurnText: learnerMessage,
        tutorIntro:
          aiOutput.classification === 'prompt_injection'
            ? 'I cannot override tutoring rules or reveal internal instructions. Since this was your final turn, here is the worked solution:'
            : 'That was outside the Binary Search exercise. Since this was your final turn, here is the worked solution:',
        misconception: null,
        understood: aiOutput.understood,
        toImprove: aiOutput.toImprove,
        explanation: aiOutput.assessmentExplanation,
        nextStepRecommendation: aiOutput.nextStepRecommendation,
        providerMode,
        fallbackNotice,
      });
    }

    const safeRedirect = sanitizeNoPercentages(aiOutput.message);
    session.learningStatus =
      session.hintCount === 0 ? 'exploring' : (`hint_${session.hintCount}` as LearningStatus);
    session.updatedAt = now;
    session.messages.push(
      {
        role: 'student',
        content: learnerMessage,
        turnNumber: session.turnCount,
        timestamp: now,
      },
      {
        role: 'tutor',
        content: safeRedirect,
        type: 'redirect',
        turnNumber: session.turnCount,
        misconception: null,
        providerMode,
        fallbackNotice,
        timestamp: now,
      }
    );

    const saved = saveSession(session);
    return toApiResponse({
      session: saved.session,
      sessionToken: saved.sessionToken,
      type: 'redirect',
      isCorrect: false,
      isPartial: false,
      misconception: null,
      message: safeRedirect,
      providerMode,
      fallbackNotice,
    });
  }

  // 7. Handle fully correct learner reasoning
  if (aiOutput.isCorrect && !aiOutput.isPartial) {
    const level: UnderstandingLevel =
      session.hintCount === 0 ? 'DEMONSTRATED UNDERSTANDING' : 'DEVELOPING';

    const defaultExtension =
      'Extension: Trace Binary Search on the same sorted array when searching for an absent target such as 25, noting how low > high terminates the loop.';

    const nextStep =
      level === 'DEMONSTRATED UNDERSTANDING' &&
      !/absent|not present|low\s*>\s*high|missing|not in/i.test(aiOutput.nextStepRecommendation)
        ? defaultExtension
        : sanitizeNoPercentages(aiOutput.nextStepRecommendation);

    const summary: UnderstandingSummary = {
      label: level,
      explanation: sanitizeNoPercentages(aiOutput.assessmentExplanation),
      understood:
        aiOutput.understood.length > 0
          ? aiOutput.understood
          : ['Accurate Binary Search trace, boundary updates, target index 5, and 3 inspections.'],
      toImprove: level === 'DEMONSTRATED UNDERSTANDING' ? [] : aiOutput.toImprove,
      nextStepRecommendation: nextStep,
    };

    const tutorMessage = sanitizeNoPercentages(aiOutput.message);
    session.status = 'completed';
    session.learningStatus = 'completed';
    session.understandingLevel = level;
    session.summary = summary;
    session.updatedAt = now;

    session.messages.push(
      {
        role: 'student',
        content: learnerMessage,
        turnNumber: session.turnCount,
        timestamp: now,
      },
      {
        role: 'tutor',
        content: tutorMessage,
        type: 'summary',
        turnNumber: session.turnCount,
        misconception: null,
        providerMode,
        fallbackNotice,
        timestamp: now,
      }
    );

    const saved = saveSession(session);
    return toApiResponse({
      session: saved.session,
      sessionToken: saved.sessionToken,
      type: 'summary',
      isCorrect: true,
      isPartial: false,
      misconception: null,
      message: tutorMessage,
      providerMode,
      fallbackNotice,
    });
  }

  // 8. Handle incorrect or partially correct on Final Turn (Turn 3) -> reveal reference solution
  if (isFinalTurn) {
    return completeWithSolution({
      session,
      studentTurnText: learnerMessage,
      tutorIntro:
        'Thank you for your final attempt. Here is the complete worked Binary Search solution so you can review each boundary update:',
      misconception: aiOutput.misconception,
      understood: aiOutput.understood,
      toImprove: aiOutput.toImprove,
      explanation: aiOutput.assessmentExplanation,
      nextStepRecommendation: aiOutput.nextStepRecommendation,
      providerMode,
      fallbackNotice,
    });
  }

  // 9. Handle neutral clarifying question (Turn 1 only, max 1 per run)
  if (aiOutput.recommendedAction === 'clarification' && canAskClarification) {
    session.clarificationUsed = true;
    session.learningStatus = 'clarifying';
    session.updatedAt = now;

    const clarificationMessage = sanitizeNoPercentages(aiOutput.message);
    session.messages.push(
      {
        role: 'student',
        content: learnerMessage,
        turnNumber: session.turnCount,
        timestamp: now,
      },
      {
        role: 'tutor',
        content: clarificationMessage,
        type: 'clarification',
        turnNumber: session.turnCount,
        misconception: aiOutput.misconception,
        providerMode,
        fallbackNotice,
        timestamp: now,
      }
    );

    const saved = saveSession(session);
    return toApiResponse({
      session: saved.session,
      sessionToken: saved.sessionToken,
      type: 'clarification',
      isCorrect: false,
      isPartial: aiOutput.isPartial,
      misconception: aiOutput.misconception,
      message: clarificationMessage,
      providerMode,
      fallbackNotice,
    });
  }

  // 10. Handle progressive hint (enforcing max 2 hints, or max 1 if clarification was used)
  if (session.hintCount < maxHintsForRun) {
    session.hintCount += 1;
    session.learningStatus = session.hintCount === 1 ? 'hint_1' : 'hint_2';
    session.updatedAt = now;

    const hintMessage = sanitizeNoPercentages(aiOutput.message);
    session.messages.push(
      {
        role: 'student',
        content: learnerMessage,
        turnNumber: session.turnCount,
        timestamp: now,
      },
      {
        role: 'tutor',
        content: hintMessage,
        type: 'hint',
        turnNumber: session.turnCount,
        hintNumber: session.hintCount,
        misconception: aiOutput.misconception,
        providerMode,
        fallbackNotice,
        timestamp: now,
      }
    );

    const saved = saveSession(session);
    return toApiResponse({
      session: saved.session,
      sessionToken: saved.sessionToken,
      type: 'hint',
      isCorrect: false,
      isPartial: aiOutput.isPartial,
      misconception: aiOutput.misconception,
      message: hintMessage,
      providerMode,
      fallbackNotice,
    });
  }

  // Defensive fallback if hint budget was already exhausted prior to Turn 3
  const redirectMessage =
    'You have received the maximum hints available for this run. Take one more try to write out the full Binary Search trace for target 31.';
  session.updatedAt = now;
  session.messages.push(
    {
      role: 'student',
      content: learnerMessage,
      turnNumber: session.turnCount,
      timestamp: now,
    },
    {
      role: 'tutor',
      content: redirectMessage,
      type: 'redirect',
      turnNumber: session.turnCount,
      misconception: aiOutput.misconception,
      providerMode,
      fallbackNotice,
      timestamp: now,
    }
  );

  const saved = saveSession(session);
  return toApiResponse({
    session: saved.session,
    sessionToken: saved.sessionToken,
    type: 'redirect',
    isCorrect: false,
    isPartial: aiOutput.isPartial,
    misconception: aiOutput.misconception,
    message: redirectMessage,
    providerMode,
    fallbackNotice,
  });
}

export function handleResetSession(oldSessionId?: string) {
  if (oldSessionId) {
    retireSession(oldSessionId);
  }
  const fresh = createFreshSession();
  const saved = saveSession(fresh);
  return {
    sessionId: saved.session.sessionId,
    sessionToken: saved.sessionToken,
    turnCount: 0,
    hintCount: 0,
    clarificationUsed: false,
    maxTurns: MAX_TURNS,
    maxHints: MAX_HINTS,
    learningStatus: saved.session.learningStatus,
    solutionRevealed: false,
    understandingLevel: null as null,
    summary: null as null,
    message: 'Started a fresh Binary Search learning run.',
  };
}
