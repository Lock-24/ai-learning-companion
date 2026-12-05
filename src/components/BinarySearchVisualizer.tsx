import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import { BINARY_SEARCH_CARD, REFERENCE_SOLUTION } from '../../shared/conceptCard';

interface BinarySearchVisualizerProps {
  unlocked: boolean;
}

interface VisualStep {
  title: string;
  low: number;
  high: number;
  mid: number | null;
  caption: string;
  found: boolean;
}

const TRACE_STEPS: VisualStep[] = [
  {
    title: 'Initial',
    low: 0,
    high: 8,
    mid: null,
    caption: 'Initialize low = 0 (first index) and high = 8 (last index). Search range covers all 9 elements.',
    found: false,
  },
  ...REFERENCE_SOLUTION.iterations.map((iter) => ({
    title: `Iteration ${iter.iteration}`,
    low: iter.low,
    high: iter.high,
    mid: iter.mid,
    caption: `mid = floor((${iter.low} + ${iter.high}) / 2) = ${iter.mid}, array[${iter.mid}] = ${iter.arrayMid}. ${iter.decision}.`,
    found: iter.iteration === 3,
  })),
];

export function BinarySearchVisualizer({ unlocked }: BinarySearchVisualizerProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Reset stepper whenever a fresh run locks the trace again
  useEffect(() => {
    if (!unlocked) {
      setStepIndex(0);
      setIsPlaying(false);
    }
  }, [unlocked]);

  // Auto-play progression when unlocked
  useEffect(() => {
    if (!unlocked || !isPlaying) return;
    if (stepIndex >= TRACE_STEPS.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(TRACE_STEPS.length - 1, prev + 1));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [unlocked, isPlaying, stepIndex]);

  const activeStep: VisualStep = unlocked ? TRACE_STEPS[stepIndex] : TRACE_STEPS[0];

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Array &amp; Boundary View
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-violet-100/80 px-2 py-0.5 font-mono text-[11px] font-medium text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
            <Target className="h-3 w-3" />
            Target: {BINARY_SEARCH_CARD.target}
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="rounded bg-blue-100/80 px-1.5 py-0.5 font-medium text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
            low = {activeStep.low}
          </span>
          <span className="rounded bg-violet-100/80 px-1.5 py-0.5 font-medium text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
            high = {activeStep.high}
          </span>
          {activeStep.mid !== null && (
            <span className="rounded bg-amber-100/90 px-1.5 py-0.5 font-medium text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
              mid = {activeStep.mid}
            </span>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-blue-500 bg-blue-100 dark:bg-blue-900" />
          Low boundary
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-violet-500 bg-violet-100 dark:bg-violet-900" />
          High boundary
        </span>
        {unlocked && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs border border-amber-500 bg-amber-100 dark:bg-amber-900" />
            Middle (mid)
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-emerald-500 bg-emerald-100 dark:bg-emerald-900" />
          Target ({BINARY_SEARCH_CARD.target})
        </span>
        {unlocked && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs border border-slate-300 bg-slate-200/70 opacity-60 dark:border-slate-700 dark:bg-slate-800" />
            Eliminated
          </span>
        )}
      </div>

      {/* Array Element Boxes */}
      <div className="mt-3.5 grid grid-cols-3 gap-2 sm:grid-cols-9 sm:gap-1.5">
        {BINARY_SEARCH_CARD.array.map((value, idx) => {
          const isLow = idx === activeStep.low;
          const isHigh = idx === activeStep.high;
          const isMid = activeStep.mid === idx;
          const isTarget = value === BINARY_SEARCH_CARD.target;
          const isEliminated = idx < activeStep.low || idx > activeStep.high;
          const isFoundNow = activeStep.found && isMid;

          let cardStyles =
            'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';

          if (isEliminated) {
            cardStyles =
              'border-slate-200/70 bg-slate-100/80 text-slate-400 opacity-45 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-600';
          } else if (isFoundNow) {
            cardStyles =
              'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/25 dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-100';
          } else if (isMid) {
            cardStyles =
              'border-amber-500 bg-amber-50 text-amber-950 ring-2 ring-amber-500/25 dark:border-amber-400 dark:bg-amber-950/50 dark:text-amber-100';
          } else if (isLow && isHigh) {
            cardStyles =
              'border-blue-600 bg-blue-50/60 text-slate-900 ring-1 ring-violet-500/40 dark:border-blue-400 dark:bg-blue-950/40 dark:text-white';
          } else if (isLow) {
            cardStyles =
              'border-blue-500 bg-blue-50/40 text-slate-900 dark:border-blue-400 dark:bg-blue-950/30 dark:text-white';
          } else if (isHigh) {
            cardStyles =
              'border-violet-500 bg-violet-50/40 text-slate-900 dark:border-violet-400 dark:bg-violet-950/30 dark:text-white';
          }

          return (
            <motion.div
              key={idx}
              layout
              animate={{
                scale: isFoundNow ? 1.04 : isMid ? 1.03 : 1,
                opacity: isEliminated ? 0.45 : 1,
              }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className={`relative flex flex-col items-center rounded-lg border px-1.5 py-2.5 text-center transition-colors ${cardStyles}`}
            >
              <span className="font-mono text-[10px] font-medium text-slate-500 dark:text-slate-400">
                [{idx}]
              </span>
              <span className="mt-0.5 font-mono text-sm font-bold">{value}</span>

              <div className="mt-1.5 flex min-h-[16px] flex-wrap items-center justify-center gap-0.5">
                {isLow && (
                  <span className="rounded bg-blue-600 px-1 py-0.2 font-mono text-[9px] font-semibold text-white">
                    L
                  </span>
                )}
                {isMid && (
                  <span className="rounded bg-amber-500 px-1 py-0.2 font-mono text-[9px] font-semibold text-white">
                    M
                  </span>
                )}
                {isHigh && (
                  <span className="rounded bg-violet-600 px-1 py-0.2 font-mono text-[9px] font-semibold text-white">
                    H
                  </span>
                )}
                {isTarget && (
                  <span className="rounded bg-emerald-600 px-1 py-0.2 font-mono text-[9px] font-semibold text-white">
                    T
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Anti-Spoiler Locked Bar vs Interactive Trace Stepper */}
      {!unlocked ? (
        <div className="mt-3.5 flex items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white/70 px-3 py-2 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
          <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            Boundary trace animation unlocks after you solve the problem or click{' '}
            <strong className="font-medium text-slate-700 dark:text-slate-200">
              Show Solution
            </strong>
            .
          </span>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {TRACE_STEPS.map((step, idx) => (
                <button
                  key={step.title}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex(idx);
                  }}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                    idx === stepIndex
                      ? 'bg-slate-900 text-white dark:bg-blue-600'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {step.title}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous step"
                disabled={stepIndex === 0}
                onClick={() => {
                  setIsPlaying(false);
                  setStepIndex((i) => Math.max(0, i - 1));
                }}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label={isPlaying ? 'Pause trace animation' : 'Play trace animation'}
                onClick={() => {
                  if (stepIndex >= TRACE_STEPS.length - 1) {
                    setStepIndex(0);
                    setIsPlaying(true);
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                aria-label="Next step"
                disabled={stepIndex >= TRACE_STEPS.length - 1}
                onClick={() => {
                  setIsPlaying(false);
                  setStepIndex((i) => Math.min(TRACE_STEPS.length - 1, i + 1));
                }}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Reset visualization"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIndex(0);
                }}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <p
            aria-live="polite"
            className="font-mono text-xs leading-relaxed text-slate-700 dark:text-slate-300"
          >
            {activeStep.caption}
          </p>
        </div>
      )}
    </div>
  );
}
