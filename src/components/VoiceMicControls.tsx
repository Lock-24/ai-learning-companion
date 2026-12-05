import { CheckCircle2, Loader2, Mic, MicOff, RotateCcw } from 'lucide-react';
import type { VoiceInputState } from '../hooks/useSpeechRecognition';

interface VoiceMicButtonProps {
  isSupported: boolean;
  voiceState: VoiceInputState;
  disabled: boolean;
  onToggle: () => void;
}

export function VoiceMicButton({
  isSupported,
  voiceState,
  disabled,
  onToggle,
}: VoiceMicButtonProps) {
  const isListening = voiceState === 'listening';
  const isRequesting = voiceState === 'requesting_permission';
  const isProcessing = voiceState === 'processing';

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled || !isSupported || isProcessing}
      aria-pressed={isListening}
      aria-label={
        !isSupported
          ? 'Voice input unsupported in this browser'
          : isListening
          ? 'Stop voice input'
          : isRequesting
          ? 'Requesting microphone permission'
          : 'Start voice input'
      }
      title={
        !isSupported
          ? 'Voice input is not supported in this browser. Try Chrome, Edge, or Safari.'
          : isListening
          ? 'Stop listening'
          : 'Answer by speaking'
      }
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
        isListening
          ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200 dark:hover:bg-rose-900/60'
          : isRequesting || isProcessing
          ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
      }`}
    >
      {isRequesting || isProcessing ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          {isRequesting ? 'Allow Mic…' : 'Processing…'}
        </>
      ) : isListening ? (
        <>
          <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
          Stop Mic
        </>
      ) : (
        <>
          <Mic className="h-3.5 w-3.5" aria-hidden="true" />
          Speak
        </>
      )}
    </button>
  );
}

interface VoiceStatusBannerProps {
  isSupported: boolean;
  voiceState: VoiceInputState;
  voiceError: string | null;
  onRetry: () => void;
  contextLabel?: string;
}

export function VoiceStatusBanner({
  isSupported,
  voiceState,
  voiceError,
  onRetry,
  contextLabel = 'your response',
}: VoiceStatusBannerProps) {
  if (!isSupported) {
    return (
      <span className="text-[11px] text-slate-500 dark:text-slate-400">
        Voice input requires Chrome, Edge, or Safari — typing works normally.
      </span>
    );
  }

  if (voiceState === 'requesting_permission') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
      >
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        Requesting microphone permission…
      </span>
    );
  }

  if (voiceState === 'listening') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
        Listening… speak {contextLabel}
      </span>
    );
  }

  if (voiceState === 'processing') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
      >
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        Finalizing speech transcript…
      </span>
    );
  }

  if (voiceState === 'completed') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
      >
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Speech captured — edit if needed, then submit
      </span>
    );
  }

  if (voiceState === 'error' && voiceError) {
    return (
      <div
        role="status"
        className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200"
      >
        <span>{voiceError}</span>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 font-semibold text-amber-900 hover:bg-amber-200 dark:bg-amber-900/60 dark:text-amber-100 dark:hover:bg-amber-800/70"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Retry Mic
        </button>
      </div>
    );
  }

  return null;
}
