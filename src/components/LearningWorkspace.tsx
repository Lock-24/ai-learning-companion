import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Award,
  BookOpenCheck,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  HelpCircle,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  User,
} from 'lucide-react';
import { BINARY_SEARCH_CARD } from '../../shared/conceptCard';
import type {
  LearningStatus,
  ProviderMode,
  ReferenceSolution,
  TutorMessageType,
  UnderstandingLevel,
  UnderstandingSummary,
} from '../../shared/types';
import {
  ApiClientError,
  fetchHealthStatus,
  requestShowSolution,
  resetTutorRun,
  submitTutorTurn,
} from '../api/tutorClient';
import { BinarySearchVisualizer } from './BinarySearchVisualizer';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

interface ChatItem {
  id: string;
  role: 'student' | 'tutor';
  content: string;
  type?: TutorMessageType | 'welcome';
  turnNumber?: number;
  hintNumber?: number;
  misconception?: string | null;
  providerMode?: ProviderMode;
  fallbackNotice?: string | null;
}

interface LearningWorkspaceProps {
  inputRef: RefObject<HTMLTextAreaElement | null>;
}

const WELCOME_MESSAGE: ChatItem = {
  id: 'welcome',
  role: 'tutor',
  type: 'welcome',
  content:
    'Welcome! Review the Binary Search Concept Card on the left, then explain step by step how Binary Search finds the target element 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]. Include initial low and high values, each mid index and value inspected, boundary updates, final index, and total middle elements inspected.',
};

const STATUS_LABELS: Record<LearningStatus, { label: string; color: string }> = {
  ready: {
    label: 'Ready to Begin',
    color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  exploring: {
    label: 'Exploring',
    color: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  },
  clarifying: {
    label: 'Clarification Requested',
    color: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
  },
  hint_1: {
    label: 'Hint 1 Given',
    color: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  hint_2: {
    label: 'Hint 2 Given',
    color: 'bg-amber-100/80 text-amber-900 dark:bg-amber-950/80 dark:text-amber-200',
  },
  completed: {
    label: 'Run Completed',
    color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
};

function getUnderstandingBadgeStyle(level: UnderstandingLevel): string {
  switch (level) {
    case 'DEMONSTRATED UNDERSTANDING':
      return 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200';
    case 'DEVELOPING':
      return 'border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-700 dark:bg-blue-950/60 dark:text-blue-200';
    case 'GETTING STARTED':
      return 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200';
  }
}

function getTutorBubbleTag(item: ChatItem): { label: string; style: string } | null {
  switch (item.type) {
    case 'hint':
      return {
        label: `Progressive Hint ${item.hintNumber ?? ''}`.trim(),
        style: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
      };
    case 'clarification':
      return {
        label: 'Neutral Clarification',
        style: 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300',
      };
    case 'redirect':
      return {
        label: 'Focus Redirect',
        style: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
      };
    case 'solution':
      return {
        label: 'Worked Reference Solution',
        style: 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300',
      };
    case 'summary':
      return {
        label: 'Understanding Confirmed',
        style: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
      };
    default:
      return null;
  }
}

export function LearningWorkspace({ inputRef }: LearningWorkspaceProps) {
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [sessionToken, setSessionToken] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<ChatItem[]>([WELCOME_MESSAGE]);
  const [draft, setDraft] = useState('');
  const [turnCount, setTurnCount] = useState(0);
  const [hintCount, setHintCount] = useState(0);
  const [clarificationUsed, setClarificationUsed] = useState(false);
  const [learningStatus, setLearningStatus] = useState<LearningStatus>('ready');
  const [isCompleted, setIsCompleted] = useState(false);
  const [solutionRevealed, setSolutionRevealed] = useState(false);
  const [referenceSolution, setReferenceSolution] = useState<ReferenceSolution | null>(null);
  const [summary, setSummary] = useState<UnderstandingSummary | null>(null);
  const [providerMode, setProviderMode] = useState<ProviderMode>('ai');
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean>(true);
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [rulesExpanded, setRulesExpanded] = useState(true);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const voiceBaseDraftRef = useRef('');

  const {
    isSupported: speechSupported,
    isListening,
    stopListening,
    toggleListening,
  } = useSpeechRecognition({
    onTranscriptChange: (transcript) => {
      const combined = [voiceBaseDraftRef.current, transcript]
        .filter(Boolean)
        .join(' ')
        .slice(0, 2000);
      setDraft(combined);
    },
    onError: (message) => {
      setErrorBanner(message);
    },
  });

  function handleMicToggle() {
    setErrorBanner(null);
    if (!isListening) {
      voiceBaseDraftRef.current = draft.trim();
    }
    toggleListening();
  }

  useEffect(() => {
    void fetchHealthStatus()
      .then((health) => {
        setAiConfigured(health.aiConfigured);
      })
      .catch(() => {
        // Ignore health probe error in UI
      });
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, summary, referenceSolution, loading]);

  async function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    if (loading || isCompleted) return;
    if (isListening) stopListening();

    setErrorBanner(null);
    const submittedText = draft;
    const displayText = submittedText.trim().length > 0 ? submittedText : '[Empty submission]';
    const tempId = `student-${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      {
        id: tempId,
        role: 'student',
        content: displayText,
        turnNumber: turnCount + 1,
      },
    ]);
    setDraft('');
    setLoading(true);

    try {
      const res = await submitTutorTurn({
        message: submittedText,
        sessionId,
        sessionToken,
      });

      setSessionId(res.sessionId);
      setSessionToken(res.sessionToken);
      setTurnCount(res.turnCount);
      setHintCount(res.hintCount);
      setClarificationUsed(res.clarificationUsed);
      setLearningStatus(res.learningStatus);
      setSolutionRevealed(res.solutionRevealed);
      setReferenceSolution(res.referenceSolution);
      setSummary(res.summary);
      setProviderMode(res.providerMode);
      setFallbackNotice(res.fallbackNotice);
      setIsCompleted(res.nextAction === 'completed');

      setMessages((prev) => [
        ...prev,
        {
          id: `tutor-${Date.now()}`,
          role: 'tutor',
          content: res.message,
          type: res.type,
          turnNumber: res.turnCount,
          hintNumber: res.type === 'hint' ? res.hintCount : undefined,
          misconception: res.misconception,
          providerMode: res.providerMode,
          fallbackNotice: res.fallbackNotice,
        },
      ]);
    } catch (err) {
      // Remove optimistic student turn if request was rejected (e.g. validation/rate-limit)
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setDraft(submittedText);
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to reach the tutoring server. Please check your connection and try again.';
      setErrorBanner(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleShowSolutionClick() {
    if (loading || isCompleted) return;
    if (isListening) stopListening();
    setErrorBanner(null);
    setLoading(true);

    try {
      const res = await requestShowSolution({
        sessionId,
        sessionToken,
      });

      setSessionId(res.sessionId);
      setSessionToken(res.sessionToken);
      setTurnCount(res.turnCount);
      setHintCount(res.hintCount);
      setClarificationUsed(res.clarificationUsed);
      setLearningStatus(res.learningStatus);
      setSolutionRevealed(res.solutionRevealed);
      setReferenceSolution(res.referenceSolution);
      setSummary(res.summary);
      setProviderMode(res.providerMode);
      setFallbackNotice(res.fallbackNotice);
      setIsCompleted(true);

      setMessages((prev) => [
        ...prev,
        {
          id: `student-sol-${Date.now()}`,
          role: 'student',
          content: 'Requested worked solution',
          turnNumber: res.turnCount,
        },
        {
          id: `tutor-sol-${Date.now()}`,
          role: 'tutor',
          content: res.message,
          type: 'solution',
          turnNumber: res.turnCount,
        },
      ]);
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to load the worked solution right now.';
      setErrorBanner(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleStartNewRun() {
    if (loading) return;
    if (isListening) stopListening();
    setErrorBanner(null);
    setLoading(true);

    try {
      const res = await resetTutorRun({
        sessionId,
        sessionToken,
      });

      setSessionId(res.sessionId);
      setSessionToken(res.sessionToken);
      setTurnCount(0);
      setHintCount(0);
      setClarificationUsed(false);
      setLearningStatus('ready');
      setIsCompleted(false);
      setSolutionRevealed(false);
      setReferenceSolution(null);
      setSummary(null);
      setFallbackNotice(null);
      setProviderMode('ai');
      setDraft('');
      setMessages([WELCOME_MESSAGE]);

      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : 'Unable to start a new run right now.';
      setErrorBanner(msg);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      void handleSubmit();
    }
  }

  const statusMeta = STATUS_LABELS[learningStatus];

  return (
    <section id="workspace" className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Interactive Learning Workspace
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Concept Card &amp; Guided AI Tutor
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 dark:border-slate-800 dark:bg-slate-900">
              <span
                className={`h-2 w-2 rounded-full ${
                  providerMode === 'fallback' || !aiConfigured
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
              />
              {providerMode === 'fallback'
                ? 'Rule-Based Fallback Active'
                : aiConfigured
                ? 'Generative AI Tutor Connected'
                : 'Gemini Key Pending (.env)'}
            </span>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* LEFT PANEL — Problem and Learning Material (always visible) */}
          <div className="space-y-5 lg:col-span-5 lg:sticky lg:top-20">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                    <BookOpenCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Concept Card
                    </p>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {BINARY_SEARCH_CARD.topic}
                    </h3>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1 font-mono text-xs font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                  <Target className="h-3.5 w-3.5" />
                  Target: {BINARY_SEARCH_CARD.target}
                </span>
              </div>

              {/* Concept Explanation */}
              <div className="mt-4">
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {BINARY_SEARCH_CARD.conceptExplanation}
                </p>
              </div>

              {/* Learning Objective */}
              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Learning Objective
                </h4>
                <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {BINARY_SEARCH_CARD.learningObjectives.map((obj, i) => (
                    <li key={obj} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        {i + 1}
                      </span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Practice Problem & Interactive Visualization */}
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Practice Problem
                  </h4>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Initial: low = 0, high = 8
                  </span>
                </div>

                <BinarySearchVisualizer unlocked={isCompleted || solutionRevealed} />

                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Your explanation should include:
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                    {BINARY_SEARCH_CARD.taskRequirements.map((req, idx) => (
                      <li key={req} className="flex items-start gap-2">
                        <span className="font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                          {idx + 1}.
                        </span>
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Collapsible Binary Search Rules & Facts */}
              <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setRulesExpanded((prev) => !prev)}
                  className="flex w-full items-center justify-between text-left text-xs font-semibold uppercase tracking-wider text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                >
                  <span>Binary Search Rules &amp; Important Facts</span>
                  {rulesExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>

                {rulesExpanded && (
                  <div className="mt-3 space-y-3">
                    <ol className="space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {BINARY_SEARCH_CARD.rules.map((rule, i) => (
                        <li key={rule} className="flex items-start gap-2">
                          <span className="font-mono text-[11px] font-semibold text-slate-400">
                            {i + 1}.
                          </span>
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ol>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {BINARY_SEARCH_CARD.importantFacts.map((fact) => (
                        <span
                          key={fact}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400"
                        >
                          {fact}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT PANEL — AI Tutor */}
          <div className="lg:col-span-7">
            <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              {/* Tutor Profile Header + Live Counters */}
              <div className="border-b border-slate-200/80 bg-slate-50/60 px-5 py-4 dark:border-slate-800 dark:bg-slate-950/50 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-blue-700 text-white shadow-xs dark:from-blue-600 dark:to-violet-600">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                          Socrates AI Tutor
                        </h3>
                        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          Teach, Don&apos;t Tell
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Evaluates reasoning, catches misconceptions &amp; adapts hints
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusMeta.color}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>

                {/* Turn Counter, Hint Counter, Clarification Indicator */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span>Turns Used</span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {turnCount} / 3
                      </span>
                    </div>
                    <div className="mt-1.5 flex gap-1.5">
                      {[1, 2, 3].map((step) => (
                        <span
                          key={step}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${
                            turnCount >= step
                              ? 'bg-blue-600 dark:bg-blue-500'
                              : 'bg-slate-200 dark:bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span>Hints Used</span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {hintCount} / 2
                      </span>
                    </div>
                    <div className="mt-1.5 flex gap-1.5">
                      {[1, 2].map((step) => (
                        <span
                          key={step}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${
                            hintCount >= step
                              ? 'bg-amber-500'
                              : 'bg-slate-200 dark:bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="col-span-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900 sm:col-span-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span>Clarification</span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {clarificationUsed ? '1 / 1' : '0 / 1'}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {clarificationUsed ? 'Used on Turn 1' : 'Optional neutral check'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Clearly Labelled Fallback Notice (only shown if AI provider failed/unconfigured) */}
              {fallbackNotice && (
                <div className="flex items-start gap-2.5 border-b border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{fallbackNotice}</span>
                </div>
              )}

              {/* Conversation Thread */}
              <div className="max-h-[540px] min-h-[340px] space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
                {messages.map((item) => {
                  const isStudent = item.role === 'student';
                  const tag = !isStudent ? getTutorBubbleTag(item) : null;

                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`flex gap-3 ${isStudent ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isStudent && (
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400">
                          {item.type === 'hint' ? (
                            <Lightbulb className="h-4 w-4 text-amber-500" />
                          ) : item.type === 'clarification' ? (
                            <HelpCircle className="h-4 w-4 text-violet-500" />
                          ) : (
                            <Bot className="h-4 w-4" />
                          )}
                        </div>
                      )}

                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          isStudent
                            ? 'bg-slate-900 text-white dark:bg-blue-600'
                            : 'border border-slate-200/80 bg-slate-50/80 text-slate-800 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200'
                        }`}
                      >
                        {tag && (
                          <div className="mb-1.5 flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${tag.style}`}
                            >
                              {tag.label}
                            </span>
                            {item.providerMode === 'fallback' && (
                              <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                Fallback
                              </span>
                            )}
                          </div>
                        )}

                        {item.misconception && !isStudent && (
                          <p className="mb-1.5 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                            Gap noticed: {item.misconception}
                          </p>
                        )}

                        <p className="whitespace-pre-wrap break-words">{item.content}</p>
                      </div>

                      {isStudent && (
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          <User className="h-4 w-4" />
                        </div>
                      )}
                    </motion.div>
                  );
                })}

                {loading && (
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-600 dark:border-slate-700 dark:bg-slate-800">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                      Evaluating your Binary Search reasoning...
                    </div>
                  </div>
                )}

                {/* Worked Reference Solution Table (when revealed) */}
                {solutionRevealed && referenceSolution && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 dark:border-blue-900/60 dark:bg-blue-950/20"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300">
                      <Compass className="h-4 w-4" />
                      Reference Trace Solution
                    </div>

                    <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                          <tr>
                            <th className="px-3 py-2">Iter</th>
                            <th className="px-3 py-2">Low</th>
                            <th className="px-3 py-2">High</th>
                            <th className="px-3 py-2">Mid</th>
                            <th className="px-3 py-2">Array[Mid]</th>
                            <th className="px-3 py-2">Decision</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono dark:divide-slate-800">
                          {referenceSolution.iterations.map((row) => (
                            <tr key={row.iteration} className="text-slate-700 dark:text-slate-200">
                              <td className="px-3 py-2">{row.iteration}</td>
                              <td className="px-3 py-2">{row.low}</td>
                              <td className="px-3 py-2">{row.high}</td>
                              <td className="px-3 py-2 font-semibold text-blue-700 dark:text-blue-400">
                                {row.mid}
                              </td>
                              <td className="px-3 py-2">{row.arrayMid}</td>
                              <td className="px-3 py-2 font-sans">{row.decision}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      <div className="rounded-lg bg-white px-2.5 py-2 dark:bg-slate-900">
                        <span className="block text-[10px] text-slate-400">Target</span>
                        <span className="font-mono font-semibold text-slate-900 dark:text-white">
                          {referenceSolution.finalResult.target}
                        </span>
                      </div>
                      <div className="rounded-lg bg-white px-2.5 py-2 dark:bg-slate-900">
                        <span className="block text-[10px] text-slate-400">Found at Index</span>
                        <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                          {referenceSolution.finalResult.foundAtIndex}
                        </span>
                      </div>
                      <div className="rounded-lg bg-white px-2.5 py-2 dark:bg-slate-900">
                        <span className="block text-[10px] text-slate-400">Inspected</span>
                        <span className="font-mono font-semibold text-slate-900 dark:text-white">
                          {referenceSolution.finalResult.middleElementsInspected} elements
                        </span>
                      </div>
                      <div className="rounded-lg bg-white px-2.5 py-2 dark:bg-slate-900">
                        <span className="block text-[10px] text-slate-400">Successful</span>
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {referenceSolution.finalResult.searchSuccessful ? 'Yes' : 'No'}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Understanding Assessment Summary Card */}
                {summary && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Award className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Understanding Summary
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${getUnderstandingBadgeStyle(
                          summary.label
                        )}`}
                      >
                        {summary.label}
                      </span>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                      {summary.explanation}
                    </p>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/40 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                          What You Understood
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                          {summary.understood.map((point) => (
                            <li key={point} className="flex items-start gap-1.5">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {summary.toImprove.length > 0 && (
                        <div className="rounded-lg border border-amber-200/70 bg-amber-50/40 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                            What to Improve
                          </p>
                          <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                            {summary.toImprove.map((gap) => (
                              <li key={gap} className="flex items-start gap-1.5">
                                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                                <span>{gap}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 rounded-lg border border-violet-200/70 bg-violet-50/50 p-3 dark:border-violet-900/50 dark:bg-violet-950/20">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-violet-800 dark:text-violet-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        Personalised Next Step
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                        {summary.nextStepRecommendation}
                      </p>
                    </div>
                  </motion.div>
                )}

                <div ref={chatEndRef} />
              </div>

              {/* Error Banner */}
              {errorBanner && (
                <div className="mx-5 mb-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200 sm:mx-6">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{errorBanner}</span>
                </div>
              )}

              {/* Input & Action Bar */}
              <div className="border-t border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/50 sm:px-6 sm:py-4">
                {!isCompleted ? (
                  <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label htmlFor="learner-response" className="sr-only">
                          Your Binary Search explanation
                        </label>
                        {isListening && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
                            Listening… speak your Binary Search explanation
                          </span>
                        )}
                      </div>
                      <textarea
                        ref={inputRef}
                        id="learner-response"
                        rows={3}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={loading}
                        maxLength={2000}
                        placeholder="Write or speak your Binary Search trace here (e.g., initial low/high, each mid index and value, boundary updates, final index, and middle elements inspected)..."
                        className={`w-full resize-none rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 shadow-2xs transition-colors focus:ring-2 focus:outline-none disabled:opacity-60 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500 ${
                          isListening
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-600'
                            : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 dark:border-slate-700'
                        }`}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <span className="text-[11px] text-slate-400">
                        Press <kbd className="rounded border border-slate-300 px-1 py-0.5 font-mono text-[10px] dark:border-slate-700">Ctrl</kbd>+<kbd className="rounded border border-slate-300 px-1 py-0.5 font-mono text-[10px] dark:border-slate-700">Enter</kbd> to submit • {draft.length}/2000
                      </span>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleMicToggle}
                          disabled={loading || !speechSupported}
                          aria-pressed={isListening}
                          aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                          title={
                            speechSupported
                              ? isListening
                                ? 'Stop voice input'
                                : 'Answer by speaking'
                              : 'Voice input is not supported in this browser. Try Chrome, Edge, or Safari.'
                          }
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                            isListening
                              ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200 dark:hover:bg-rose-900/60'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isListening ? (
                            <>
                              <MicOff className="h-3.5 w-3.5" />
                              Stop Mic
                            </>
                          ) : (
                            <>
                              <Mic className="h-3.5 w-3.5" />
                              Speak
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleShowSolutionClick()}
                          disabled={loading}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Show Solution
                        </button>

                        <button
                          type="submit"
                          disabled={loading}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-blue-700 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
                        >
                          {loading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Send className="h-3.5 w-3.5" />
                          )}
                          Submit Answer
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      This tutoring run is complete. Review the visualization on the left or start a fresh run.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleStartNewRun()}
                      disabled={loading}
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Start New Run
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
