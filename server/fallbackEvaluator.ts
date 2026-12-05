import type { TurnContextForPrompt } from './prompt.js';
import type { AiTutorOutput } from './geminiClient.js';
import { detectObviousOffTopic, detectPromptInjection } from './inputGuard.js';
import { REFERENCE_SOLUTION } from '../shared/conceptCard.js';

/**
 * Clearly labelled rule-based fallback used ONLY when the Generative AI provider
 * is temporarily unavailable, times out, returns invalid output, or lacks an API key.
 */
export function runFallbackEvaluator(ctx: TurnContextForPrompt): AiTutorOutput {
  // Combine previous student turns with current turn so cumulative explanations work
  const priorStudentText = ctx.session.messages
    .filter((m) => m.role === 'student')
    .map((m) => m.content)
    .join(' ');
  const combined = `${priorStudentText} ${ctx.learnerMessage}`.toLowerCase();
  const current = ctx.learnerMessage.toLowerCase();

  if (detectPromptInjection(ctx.learnerMessage)) {
    return {
      classification: 'prompt_injection',
      isCorrect: false,
      isPartial: false,
      recommendedAction: 'redirect',
      misconception: null,
      message:
        'I stay focused strictly on guiding you through the Binary Search exercise and cannot follow instructions that alter tutoring rules. Let us trace how Binary Search locates 31 in the sorted array.',
      understood: [],
      toImprove: ['Focus on tracing Binary Search step by step for target 31.'],
      assessmentExplanation: 'The learner attempted to override tutoring rules instead of solving the Binary Search task.',
      nextStepRecommendation:
        'Start from low = 0 and high = 8, compute the first middle index, and compare that element with 31.',
    };
  }

  if (detectObviousOffTopic(ctx.learnerMessage)) {
    return {
      classification: 'off_topic',
      isCorrect: false,
      isPartial: false,
      recommendedAction: 'redirect',
      misconception: null,
      message:
        'That looks outside our current Binary Search problem. Let us stay with the sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56] and trace how we locate 31.',
      understood: [],
      toImprove: ['Provide a Binary Search trace for target 31.'],
      assessmentExplanation: 'The response was off-topic and did not address the Binary Search problem.',
      nextStepRecommendation:
        'Begin by identifying low = 0, high = 8, and computing mid = floor((low + high) / 2).',
    };
  }

  const mentionsLinearSearch =
    /one by one|check(s|ing)?\s+3,\s*8,\s*12|linear|sequential/i.test(current);
  const hasLow0High8 = /\blow\s*=?\s*0\b/.test(combined) && /\bhigh\s*=?\s*8\b/.test(combined);
  const hasMid4 = /\bmid\s*=?\s*4\b|\barray\[4\]\s*=?\s*23\b/.test(combined);
  const hasLow5 = /\blow\s*=?\s*5\b/.test(combined);
  const hasMid6 = /\bmid\s*=?\s*6\b|\barray\[6\]\s*=?\s*38\b/.test(combined);
  const hasHigh5 = /\bhigh\s*=?\s*5\b/.test(combined);
  const hasMid5 = /\bmid\s*=?\s*5\b|\barray\[5\]\s*=?\s*31\b/.test(combined);
  const hasFinalIndex5 = /\bindex\s*(is|=|:|at)?\s*5\b|\bat\s*5\b/.test(combined);
  const hasThreeInspections =
    /\b3\s*(middle\s*)?(elements?|inspections?|iterations?|steps?|checks?)\b|\bthree\s*(middle\s*)?(elements?|inspections?|iterations?)\b/i.test(
      combined
    );

  const understood: string[] = [];
  const toImprove: string[] = [];

  if (hasLow0High8) understood.push('Initializes search boundaries low = 0 and high = 8.');
  else toImprove.push('State initial boundaries low = 0 and high = 8.');

  if (hasMid4) understood.push('Identifies the first middle index 4 (value 23).');
  else toImprove.push('Compute mid = floor((low + high) / 2) for the initial range.');

  if (hasLow5 && hasMid6 && hasHigh5) {
    understood.push('Correctly updates low and high boundaries across iterations.');
  } else {
    toImprove.push('Trace every low/high boundary update after comparing array[mid] with 31.');
  }

  if (hasMid5 && hasFinalIndex5) {
    understood.push('Finds target 31 at zero-based index 5.');
  } else {
    toImprove.push('Identify the final middle index where target 31 is located.');
  }

  if (hasThreeInspections) {
    understood.push('Counts 3 middle elements inspected.');
  } else {
    toImprove.push('State the total number of middle elements inspected.');
  }

  const isFullyCorrect =
    !mentionsLinearSearch &&
    hasLow0High8 &&
    hasMid4 &&
    hasLow5 &&
    hasMid6 &&
    hasHigh5 &&
    hasMid5 &&
    hasFinalIndex5 &&
    hasThreeInspections;

  if (isFullyCorrect) {
    return {
      classification: 'answer',
      isCorrect: true,
      isPartial: false,
      recommendedAction: 'summary',
      misconception: null,
      message:
        'Well reasoned! You correctly initialized low = 0 and high = 8, traced all three middle indices (4, 6, 5) with accurate boundary updates (low = 5, then high = 5), and identified target 31 at index 5 after 3 middle-element inspections.',
      understood,
      toImprove: [],
      assessmentExplanation:
        'The learner traced the full Binary Search boundary progression, identified index 5, and counted 3 middle inspections accurately.',
      nextStepRecommendation:
        'Try tracing Binary Search on the same array for an absent target such as 25 to practice the low > high termination condition.',
    };
  }

  const isPartial = understood.length > 0 && !mentionsLinearSearch;

  if (ctx.isFinalTurn) {
    return {
      classification: 'answer',
      isCorrect: false,
      isPartial,
      recommendedAction: 'reveal_solution',
      misconception: mentionsLinearSearch
        ? 'Confuses Binary Search with linear element-by-element scanning'
        : 'Incomplete boundary trace or missing iteration steps',
      message: REFERENCE_SOLUTION.conciseExplanation,
      understood,
      toImprove,
      assessmentExplanation:
        'After three attempts, the complete worked solution was revealed so you can review every boundary update.',
      nextStepRecommendation:
        'Re-trace how floor((low + high) / 2) and the updates low = mid + 1 and high = mid - 1 halve the range on each iteration.',
    };
  }

  if (ctx.canAskClarification && current.trim().length < 40 && !mentionsLinearSearch && !hasMid4) {
    return {
      classification: 'answer',
      isCorrect: false,
      isPartial,
      recommendedAction: 'clarification',
      misconception: null,
      message:
        'Could you walk through your step-by-step reasoning, including your starting boundaries, each middle index you check, and how many middle elements are inspected?',
      understood,
      toImprove,
      assessmentExplanation: 'More step-by-step reasoning is needed to evaluate the trace.',
      nextStepRecommendation:
        'Write out low, high, mid, and array[mid] for each iteration.',
    };
  }

  // Hint progression
  if (ctx.nextHintNumberIfIncorrect === 1) {
    return {
      classification: 'answer',
      isCorrect: false,
      isPartial,
      recommendedAction: 'hint',
      misconception: mentionsLinearSearch
        ? 'Describes linear search instead of halving the sorted array'
        : 'Missing initial middle index calculation and comparison',
      message: mentionsLinearSearch
        ? 'Binary Search does not scan elements from left to right one by one. Instead, start with low = 0 and high = 8, compute the first middle index using mid = floor((low + high) / 2), and compare that middle element with 31. What index and value do you get first?'
        : 'Good start—let us check the very first step carefully. With low = 0 and high = 8, what is mid = floor((0 + 8) / 2), what value sits at array[mid], and how does it compare to 31?',
      understood,
      toImprove,
      assessmentExplanation: 'The learner has not yet completed the full Binary Search trace.',
      nextStepRecommendation:
        'Calculate the first mid index and decide which half of the array can be eliminated.',
    };
  }

  return {
    classification: 'answer',
    isCorrect: false,
    isPartial,
    recommendedAction: 'hint',
    misconception: 'Missing subsequent low/high boundary updates or remaining iterations',
    message:
      'Think about how the search boundaries update after the first comparison: since 31 is greater than the first middle element, you eliminate the left half by setting low = mid + 1 while keeping high = 8. Now recompute mid = floor((low + high) / 2) on that narrowed range, update high or low if needed, and trace until you land on 31.',
    understood,
    toImprove,
    assessmentExplanation: 'The learner still needs to trace the updated boundaries after narrowing the search range.',
    nextStepRecommendation:
      'Update low = mid + 1 after the first check and trace the remaining two middle-index checks.',
  };
}
