import type { ReferenceSolution } from './types.js';

export const BINARY_SEARCH_CARD = {
  topic: 'Binary Search',
  array: [3, 8, 12, 17, 23, 31, 38, 42, 56] as const,
  target: 31,
  learningObjectives: [
    'Explain how Binary Search works on a sorted array.',
    'Trace changes to search boundaries (low, high, and mid).',
    "Identify the target element's zero-based position.",
  ],
  conceptExplanation:
    'Binary Search is an efficient searching algorithm used to find an element in a sorted collection. Instead of checking every element one by one, it repeatedly divides the search range into two halves.',
  rules: [
    'Initialize low to the first index (0) and high to the last index (8).',
    'Calculate mid = floor((low + high) / 2).',
    'Compare array[mid] with the target.',
    'If array[mid] equals the target, the element has been found.',
    'If array[mid] is smaller than the target, continue searching the right half by updating low = mid + 1.',
    'If array[mid] is greater than the target, continue searching the left half by updating high = mid - 1.',
    'Repeat while low <= high.',
    'If low > high, the target is not present.',
  ],
  importantFacts: [
    'Input must be sorted in ascending order.',
    'Array indexing starts from zero.',
    'Each iteration eliminates approximately half of the remaining search range.',
    'Time complexity: O(log n).',
    'Auxiliary space for iterative implementation: O(1).',
    'Assumes all array elements are distinct.',
  ],
  taskRequirements: [
    'The initial values of low and high.',
    'The mid index and corresponding array element in every iteration.',
    'How low or high changes after each comparison.',
    'The final index at which the target is found.',
    'The number of middle elements inspected.',
  ],
  evaluationCheckpoints: [
    'Understands why Binary Search requires sorted input.',
    'Calculates the middle index correctly using floor((low + high) / 2).',
    'Understands why one half of the search range can be eliminated.',
    'Updates low and high boundaries correctly (mid + 1 / mid - 1).',
    'Understands termination conditions (target found or low > high).',
    'Identifies the final target index (5).',
    'Counts middle elements inspected correctly (3).',
  ],
} as const;

export const REFERENCE_SOLUTION: ReferenceSolution = {
  iterations: [
    {
      iteration: 1,
      low: 0,
      high: 8,
      mid: 4,
      arrayMid: 23,
      decision: '31 is greater than 23. Set low = 5',
      nextLow: 5,
      nextHigh: 8,
    },
    {
      iteration: 2,
      low: 5,
      high: 8,
      mid: 6,
      arrayMid: 38,
      decision: '31 is smaller than 38. Set high = 5',
      nextLow: 5,
      nextHigh: 5,
    },
    {
      iteration: 3,
      low: 5,
      high: 5,
      mid: 5,
      arrayMid: 31,
      decision: 'Target found at index 5',
      nextLow: 5,
      nextHigh: 5,
    },
  ],
  finalResult: {
    target: 31,
    foundAtIndex: 5,
    middleElementsInspected: 3,
    searchSuccessful: true,
  },
  conciseExplanation:
    'Start with low = 0 and high = 8. First check mid = floor((0 + 8) / 2) = 4, where array[4] = 23 < 31, so eliminate the left half and set low = 5. Next, mid = floor((5 + 8) / 2) = 6, where array[6] = 38 > 31, so eliminate the right half and set high = 5. Finally, mid = floor((5 + 5) / 2) = 5, where array[5] = 31 equals the target. The target 31 is found at index 5 after inspecting 3 middle elements.',
};
