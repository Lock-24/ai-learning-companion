import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import { BINARY_SEARCH_CARD } from '../../shared/conceptCard';

interface VisualizationStep {
  stepNumber: number;
  label: string;
  low: number;
  high: number;
  mid: number;
  arrMid: number;
  comparison: string;
  nextActionText: string;
  explanation: string;
  found: boolean;
}

const VISUALIZATION_STEPS: VisualizationStep[] = [
  {
    stepNumber: 1,
    label: 'Initial State (Iteration 1)',
    low: 0,
    high: 8,
    mid: 4,
    arrMid: 23,
    comparison: '23 < 31',
    nextActionText: 'Update low = 5',
    explanation:
      'Since the middle element 23 is smaller than the target 31, we can eliminate the left portion of the current search range and continue searching on the right. Update low = 5.',
    found: false,
  },
  {
    stepNumber: 2,
    label: 'Iteration 2',
    low: 5,
    high: 8,
    mid: 6,
    arrMid: 38,
    comparison: '38 > 31',
    nextActionText: 'Update high = 5',
    explanation:
      'Since the middle element 38 is greater than the target 31, we can eliminate the right portion of the current search range and continue searching on the left. Update high = 5.',
    found: false,
  },
  {
    stepNumber: 3,
    label: 'Iteration 3',
    low: 5,
    high: 5,
    mid: 5,
    arrMid: 31,
    comparison: '31 == 31',
    nextActionText: 'Target found at index 5',
    explanation:
      'The middle element at index 5 is 31, which matches our target 31! The search is complete.',
    found: true,
  },
];

export function VisualizeBinarySearchSection() {
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    if (stepIndex >= VISUALIZATION_STEPS.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(VISUALIZATION_STEPS.length - 1, prev + 1));
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex]);

  const activeStep = VISUALIZATION_STEPS[stepIndex];

  function handlePrev() {
    setIsPlaying(false);
    setStepIndex((prev) => Math.max(0, prev - 1));
  }

  function handleNext() {
    setIsPlaying(false);
    setStepIndex((prev) => Math.min(VISUALIZATION_STEPS.length - 1, prev + 1));
  }

  function handleAutoPlay() {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (stepIndex >= VISUALIZATION_STEPS.length - 1) {
      setStepIndex(0);
    }
    setIsPlaying(true);
  }

  function handleReset() {
    setIsPlaying(false);
    setStepIndex(0);
  }

  return (
    <section
      id="visualize-binary-search"
      className="border-t border-slate-200/80 bg-white py-16 dark:border-slate-800/80 dark:bg-slate-900/40 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <Layers className="h-3.5 w-3.5" />
              Interactive 2D Step-by-Step Trace
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Visualize Binary Search
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Watch how <code className="font-mono text-xs">low</code>,{' '}
              <code className="font-mono text-xs">high</code>, and{' '}
              <code className="font-mono text-xs">mid</code> narrow down the sorted array to find
              target <strong className="text-slate-900 dark:text-white">31</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <Target className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            Target: <span className="font-mono font-bold">{BINARY_SEARCH_CARD.target}</span>
            <span className="mx-1 text-slate-300 dark:text-slate-700">•</span>
            Iteration:{' '}
            <span className="font-mono font-bold">
              {activeStep.stepNumber} / {VISUALIZATION_STEPS.length}
            </span>
          </div>
        </div>

        {/* Main Visualization Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 sm:p-6">
          {/* Top Metrics & Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span className="rounded-md bg-blue-100/90 px-2.5 py-1 font-semibold text-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                low = {activeStep.low}
              </span>
              <span className="rounded-md bg-violet-100/90 px-2.5 py-1 font-semibold text-violet-800 dark:bg-violet-950/70 dark:text-violet-300">
                high = {activeStep.high}
              </span>
              <span className="rounded-md bg-amber-100/90 px-2.5 py-1 font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                mid = {activeStep.mid}
              </span>
              <span className="rounded-md bg-slate-200/80 px-2.5 py-1 font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                arr[{activeStep.mid}] = {activeStep.arrMid}
              </span>
              <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                {activeStep.comparison}
              </span>
            </div>

            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {activeStep.label}
            </span>
          </div>

          {/* Color Legend */}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs border border-blue-500 bg-blue-100 dark:bg-blue-900" />
              Low boundary
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs border border-violet-500 bg-violet-100 dark:bg-violet-900" />
              High boundary
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs border border-amber-500 bg-amber-100 dark:bg-amber-900" />
              Middle element (mid)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs border border-emerald-500 bg-emerald-100 dark:bg-emerald-900" />
              Target found
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs border border-slate-300 bg-slate-200/70 opacity-60 dark:border-slate-700 dark:bg-slate-800" />
              Eliminated
            </span>
          </div>

          {/* 9 Array Element Boxes */}
          <div className="mt-6 grid grid-cols-3 gap-2.5 sm:grid-cols-9 sm:gap-2">
            {BINARY_SEARCH_CARD.array.map((value, idx) => {
              const isLow = idx === activeStep.low;
              const isHigh = idx === activeStep.high;
              const isMid = idx === activeStep.mid;
              const isEliminated = idx < activeStep.low || idx > activeStep.high;
              const isFoundNow = activeStep.found && isMid;

              let boxStyle =
                'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';

              if (isEliminated) {
                boxStyle =
                  'border-slate-200/70 bg-slate-100/80 text-slate-400 opacity-45 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-600';
              } else if (isFoundNow) {
                boxStyle =
                  'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/30 dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-100';
              } else if (isMid) {
                boxStyle =
                  'border-amber-500 bg-amber-50 text-amber-950 ring-2 ring-amber-500/25 dark:border-amber-400 dark:bg-amber-950/50 dark:text-amber-100';
              } else if (isLow && isHigh) {
                boxStyle =
                  'border-blue-600 bg-blue-50/70 text-slate-900 ring-1 ring-violet-500/40 dark:border-blue-400 dark:bg-blue-950/40 dark:text-white';
              } else if (isLow) {
                boxStyle =
                  'border-blue-500 bg-blue-50/50 text-slate-900 dark:border-blue-400 dark:bg-blue-950/35 dark:text-white';
              } else if (isHigh) {
                boxStyle =
                  'border-violet-500 bg-violet-50/50 text-slate-900 dark:border-violet-400 dark:bg-violet-950/35 dark:text-white';
              }

              return (
                <motion.div
                  key={idx}
                  layout
                  animate={{
                    scale: isMid ? 1.04 : 1,
                    opacity: isEliminated ? 0.45 : 1,
                  }}
                  transition={{ duration: 0.25 }}
                  className={`relative flex min-h-[96px] flex-col items-center justify-between rounded-xl border px-2 py-3 text-center shadow-2xs transition-colors ${boxStyle}`}
                >
                  <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    idx {idx}
                  </span>

                  <span className="my-1.5 font-mono text-lg font-bold tracking-tight">
                    {value}
                  </span>

                  <div className="flex min-h-[18px] flex-wrap items-center justify-center gap-1">
                    {isLow && (
                      <span className="rounded bg-blue-600 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                        L
                      </span>
                    )}
                    {isMid && (
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white ${
                          isFoundNow ? 'bg-emerald-600' : 'bg-amber-600'
                        }`}
                      >
                        M
                      </span>
                    )}
                    {isHigh && (
                      <span className="rounded bg-violet-600 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                        H
                      </span>
                    )}
                    {!isLow && !isMid && !isHigh && isEliminated && (
                      <span className="text-[9px] font-medium text-slate-400">out</span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Search Range & Dynamic Explanation */}
          <div
            aria-live="polite"
            className="mt-6 rounded-xl border border-slate-200/90 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                Current Search Range: indices [{activeStep.low} .. {activeStep.high}]
              </span>
              <span className="rounded-md bg-blue-50 px-2 py-0.5 font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                {activeStep.nextActionText}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {activeStep.explanation}
            </p>
          </div>

          {/* Success Summary Banner at Final Step */}
          {activeStep.found && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50/90 p-4 dark:border-emerald-800 dark:bg-emerald-950/50"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                Target 31 found at index 5!
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                <div className="rounded-lg border border-emerald-200/80 bg-white/80 px-3 py-2 dark:border-emerald-800/70 dark:bg-slate-900/70">
                  <span className="block text-slate-500 dark:text-slate-400">Total iterations</span>
                  <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                    3
                  </span>
                </div>
                <div className="rounded-lg border border-emerald-200/80 bg-white/80 px-3 py-2 dark:border-emerald-800/70 dark:bg-slate-900/70">
                  <span className="block text-slate-500 dark:text-slate-400">
                    Middle elements inspected
                  </span>
                  <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                    3
                  </span>
                </div>
                <div className="rounded-lg border border-emerald-200/80 bg-white/80 px-3 py-2 dark:border-emerald-800/70 dark:bg-slate-900/70">
                  <span className="block text-slate-500 dark:text-slate-400">Time complexity</span>
                  <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                    O(log n)
                  </span>
                </div>
                <div className="rounded-lg border border-emerald-200/80 bg-white/80 px-3 py-2 dark:border-emerald-800/70 dark:bg-slate-900/70">
                  <span className="block text-slate-500 dark:text-slate-400">Auxiliary space</span>
                  <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                    O(1)
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* Interactive Controls */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                disabled={stepIndex === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous Step
              </button>

              <button
                type="button"
                onClick={handleNext}
                disabled={stepIndex >= VISUALIZATION_STEPS.length - 1}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Next Step
                <ChevronRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleAutoPlay}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Auto Play
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {VISUALIZATION_STEPS.map((s, idx) => (
                <button
                  key={s.stepNumber}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex(idx);
                  }}
                  aria-current={idx === stepIndex ? 'step' : undefined}
                  aria-label={`Jump to ${s.label}`}
                  className={`h-2.5 rounded-full transition-all ${
                    idx === stepIndex
                      ? 'w-7 bg-blue-600 dark:bg-blue-400'
                      : 'w-2.5 bg-slate-300 hover:bg-slate-400 dark:bg-slate-700 dark:hover:bg-slate-600'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
