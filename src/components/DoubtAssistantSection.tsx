import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Bot,
  HelpCircle,
  Loader2,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import type { DoubtHistoryItem, ProviderMode } from '../../shared/types';
import { ApiClientError, askDoubtAssistant } from '../api/tutorClient';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { VoiceMicButton, VoiceStatusBanner } from './VoiceMicControls';

interface DoubtChatItem {
  id: string;
  role: 'student' | 'assistant';
  content: string;
  followUpQuestion?: string | null;
  isOffTopic?: boolean;
  providerMode?: ProviderMode;
  fallbackNotice?: string | null;
}

const WELCOME_MESSAGE: DoubtChatItem = {
  id: 'doubt-welcome',
  role: 'assistant',
  content: "Have more questions about Binary Search? I'm here to help you understand it.",
};

const SUGGESTED_QUESTIONS = [
  'Why must an array be sorted?',
  'How do we calculate mid?',
  'Why do we update low and high?',
  'What happens when the target is not found?',
  'Why is Binary Search O(log n)?',
] as const;

export function DoubtAssistantSection() {
  const [messages, setMessages] = useState<DoubtChatItem[]>([WELCOME_MESSAGE]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const inFlightRef = useRef(false);
  const voiceBaseDraftRef = useRef('');

  const {
    isSupported: speechSupported,
    voiceState,
    voiceError,
    isListening,
    stopListening,
    toggleListening,
    resetVoiceState,
  } = useSpeechRecognition({
    onTranscriptChange: (transcript) => {
      const combined = [voiceBaseDraftRef.current, transcript]
        .filter(Boolean)
        .join(' ')
        .slice(0, 2000);
      setDraft(combined);
    },
  });

  function handleMicToggle() {
    setErrorBanner(null);
    if (!isListening && voiceState !== 'requesting_permission') {
      voiceBaseDraftRef.current = draft.trim();
    }
    toggleListening();
  }

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading]);

  async function submitQuestion(rawQuestion: string) {
    const trimmed = rawQuestion.trim();
    if (!trimmed || inFlightRef.current || loading) return;

    if (isListening) stopListening();
    else resetVoiceState();

    inFlightRef.current = true;
    setErrorBanner(null);
    const studentMsg: DoubtChatItem = {
      id: `doubt-student-${Date.now()}`,
      role: 'student',
      content: trimmed,
    };

    const history: DoubtHistoryItem[] = messages
      .filter((m) => m.id !== 'doubt-welcome')
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, studentMsg]);
    setDraft('');
    setLoading(true);

    try {
      const res = await askDoubtAssistant({
        question: trimmed,
        history,
      });

      const assistantMsg: DoubtChatItem = {
        id: `doubt-ai-${Date.now()}`,
        role: 'assistant',
        content: res.answer,
        followUpQuestion: res.followUpQuestion,
        isOffTopic: res.isOffTopic,
        providerMode: res.providerMode,
        fallbackNotice: res.fallbackNotice,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to reach the AI Doubt Assistant right now. Please try again.';
      setErrorBanner(msg);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submitQuestion(draft);
  }

  function handleResetChat() {
    if (loading) return;
    resetVoiceState();
    setMessages([WELCOME_MESSAGE]);
    setDraft('');
    setErrorBanner(null);
    inputRef.current?.focus();
  }

  return (
    <section
      id="ask-ai-tutor"
      className="border-t border-slate-200/80 bg-slate-50/70 py-16 dark:border-slate-800/80 dark:bg-slate-950/70 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <MessageCircleQuestion className="h-3.5 w-3.5" />
              Separate Q&amp;A Mode
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Ask AI Tutor
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Clear any remaining doubts about Binary Search without affecting your 3-turn
              assessment counters or understanding level.
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetChat}
            disabled={loading || messages.length <= 1}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear Chat
          </button>
        </div>

        {/* Chat Card */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {/* Card Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50/70 px-5 py-4 dark:border-slate-800 dark:bg-slate-950/60 sm:px-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-xs">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Binary Search Doubt Assistant
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Teaches with separate examples • Unlimited questions
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              <Sparkles className="h-3 w-3" />
              Independent from Assessment
            </span>
          </div>

          {/* Suggested Question Chips */}
          <div className="border-b border-slate-200/70 bg-slate-50/40 px-5 py-3 dark:border-slate-800/80 dark:bg-slate-950/30 sm:px-6">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <HelpCircle className="h-3.5 w-3.5 text-blue-500" />
              Suggested Questions
            </div>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => void submitQuestion(q)}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-600 dark:hover:bg-blue-950/50 dark:hover:text-blue-300"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Messages Area */}
          <div
            aria-live="polite"
            aria-label="Ask AI Tutor conversation"
            className="max-h-[420px] min-h-[260px] space-y-4 overflow-y-auto px-5 py-5 sm:px-6"
          >
            {messages.map((item) => {
              const isStudent = item.role === 'student';
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18 }}
                  className={`flex gap-3 ${isStudent ? 'justify-end' : 'justify-start'}`}
                >
                  {!isStudent && (
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-2xs">
                      <Bot className="h-3.5 w-3.5" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%] ${
                      isStudent
                        ? 'bg-slate-900 text-white dark:bg-blue-600'
                        : 'border border-slate-200/90 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200'
                    }`}
                  >
                    {!isStudent && item.isOffTopic && (
                      <span className="mb-2 inline-block rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        Focus Redirect
                      </span>
                    )}

                    <p className="whitespace-pre-wrap">{item.content}</p>

                    {!isStudent && item.followUpQuestion && (
                      <div className="mt-2.5 rounded-xl border border-blue-200/80 bg-blue-50/70 px-3 py-2 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
                        <span className="font-semibold">Think about this: </span>
                        {item.followUpQuestion}
                      </div>
                    )}

                    {!isStudent && item.providerMode === 'fallback' && item.fallbackNotice && (
                      <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">
                        Fallback Mode: {item.fallbackNotice}
                      </p>
                    )}
                  </div>

                  {isStudent && (
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      <User className="h-3.5 w-3.5" />
                    </div>
                  )}
                </motion.div>
              );
            })}

            {loading && (
              <div className="flex items-center gap-3" role="status">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" aria-hidden="true" />
                  Thinking through your Binary Search question…
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Error Banner */}
          {errorBanner && (
            <div
              role="alert"
              className="mx-5 mb-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200 sm:mx-6"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorBanner}</span>
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="space-y-2.5 border-t border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/50 sm:px-6"
          >
            <VoiceStatusBanner
              isSupported={speechSupported}
              voiceState={voiceState}
              voiceError={voiceError}
              onRetry={handleMicToggle}
              contextLabel="your Binary Search question"
            />
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <label htmlFor="doubt-question-input" className="sr-only">
                Ask a Binary Search question
              </label>
              <input
                ref={inputRef}
                id="doubt-question-input"
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={loading}
                maxLength={2000}
                placeholder="Ask or speak any question about Binary Search (e.g., Why do we use floor((low + high) / 2)?)..."
                className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-500 shadow-2xs transition-colors focus:ring-2 focus:outline-none disabled:opacity-60 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-400 ${
                  isListening
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-600'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20 dark:border-slate-700'
                }`}
              />
              <div className="flex shrink-0 items-center gap-2">
                <VoiceMicButton
                  isSupported={speechSupported}
                  voiceState={voiceState}
                  disabled={loading}
                  onToggle={handleMicToggle}
                />
                <button
                  type="submit"
                  disabled={loading || draft.trim().length === 0}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-blue-700 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  {loading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Send
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
