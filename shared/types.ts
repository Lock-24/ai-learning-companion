export type UnderstandingLevel =
  | 'DEMONSTRATED UNDERSTANDING'
  | 'DEVELOPING'
  | 'GETTING STARTED';

export type TutorMessageType =
  | 'summary'
  | 'hint'
  | 'clarification'
  | 'solution'
  | 'redirect';

export type NextAction = 'wait_for_student' | 'completed';

export type LearningStatus =
  | 'ready'
  | 'exploring'
  | 'clarifying'
  | 'hint_1'
  | 'hint_2'
  | 'completed';

export type ProviderMode = 'ai' | 'fallback';

export interface ReferenceIteration {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  arrayMid: number;
  decision: string;
  nextLow: number;
  nextHigh: number;
}

export interface ReferenceSolution {
  iterations: ReferenceIteration[];
  finalResult: {
    target: number;
    foundAtIndex: number;
    middleElementsInspected: number;
    searchSuccessful: boolean;
  };
  conciseExplanation: string;
}

export interface UnderstandingSummary {
  label: UnderstandingLevel;
  explanation: string;
  understood: string[];
  toImprove: string[];
  nextStepRecommendation: string;
}

export interface ConversationTurn {
  role: 'student' | 'tutor';
  content: string;
  type?: TutorMessageType;
  turnNumber: number;
  hintNumber?: number;
  misconception?: string | null;
  providerMode?: ProviderMode;
  fallbackNotice?: string | null;
  timestamp: string;
}

export interface SessionState {
  sessionId: string;
  turnCount: number;
  hintCount: number;
  clarificationUsed: boolean;
  status: 'in_progress' | 'completed';
  learningStatus: LearningStatus;
  solutionRevealed: boolean;
  understandingLevel: UnderstandingLevel | null;
  summary: UnderstandingSummary | null;
  messages: ConversationTurn[];
  createdAt: string;
  updatedAt: string;
}

export interface TutorApiResponse {
  sessionId: string;
  sessionToken: string;
  type: TutorMessageType;
  isCorrect: boolean;
  isPartial: boolean;
  misconception: string | null;
  message: string;
  nextAction: NextAction;
  understandingLevel: UnderstandingLevel | null;
  turnCount: number;
  hintCount: number;
  clarificationUsed: boolean;
  maxTurns: number;
  maxHints: number;
  learningStatus: LearningStatus;
  solutionRevealed: boolean;
  referenceSolution: ReferenceSolution | null;
  summary: UnderstandingSummary | null;
  providerMode: ProviderMode;
  fallbackNotice: string | null;
}

export interface ResetApiResponse {
  sessionId: string;
  sessionToken: string;
  turnCount: number;
  hintCount: number;
  clarificationUsed: boolean;
  maxTurns: number;
  maxHints: number;
  learningStatus: LearningStatus;
  solutionRevealed: boolean;
  understandingLevel: null;
  summary: null;
  message: string;
}

export interface DoubtHistoryItem {
  role: 'student' | 'assistant';
  content: string;
}

export interface DoubtApiResponse {
  answer: string;
  followUpQuestion: string | null;
  isOffTopic: boolean;
  providerMode: ProviderMode;
  fallbackNotice: string | null;
}
