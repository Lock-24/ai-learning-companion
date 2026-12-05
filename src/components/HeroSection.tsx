import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Lightbulb,
  MessageSquareText,
  ShieldCheck,
} from 'lucide-react';

interface HeroSectionProps {
  onStartLearning: () => void;
}

const DEMO_STEPS = [
  {
    id: 'attempt',
    label: '1. Student Attempt',
    badge: 'Misconception Check',
    studentText:
      '"I think it starts at 2 and checks 5, 9, 14 one by one until it hits 14."',
    tutorTitle: 'Socratic Diagnosis',
    tutorText:
      'Notices linear-scan thinking—does not spoil the answer. Guides the learner to the sorted middle element instead.',
    highlightIdx: 2,
    range: [0, 4],
  },
  {
    id: 'hint',
    label: '2. Progressive Hint',
    badge: 'Hint 1 of 2',
    studentText:
      '"Oh! Mid is index 2 (value 9). Since 14 > 9, I move low to mid + 1 = 3."',
    tutorTitle: 'Targeted Follow-up',
    tutorText:
      'Confirms the boundary shift and prompts the learner to finish narrowing the upper half.',
    highlightIdx: 3,
    range: [3, 4],
  },
  {
    id: 'mastery',
    label: '3. Assessed Insight',
    badge: 'Developing',
    studentText:
      '"With low=3, high=4, mid=3 gives 14. Found at index 3 in 2 middle checks!"',
    tutorTitle: 'Evidence-Based Summary',
    tutorText:
      'Assigns a clear understanding label with strengths, gaps, and one personalized next-step extension.',
    highlightIdx: 3,
    range: [3, 3],
  },
] as const;

const ILLUSTRATION_ARRAY = [2, 5, 9, 14, 21];

export function HeroSection({ onStartLearning }: HeroSectionProps) {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const currentStep = DEMO_STEPS[activeStepIndex];

  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-slate-50/70 to-slate-50 py-14 dark:border-slate-800/80 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900/60 sm:py-20"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-72 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-100/50 via-violet-50/30 to-transparent dark:from-blue-950/30 dark:via-violet-950/10" />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/80 px-3.5 py-1 text-xs font-medium text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/50 dark:text-blue-300">
            <BrainCircuit className="h-3.5 w-3.5" />
            Socratic AI Tutoring • Teach, Don&apos;t Tell
          </div>

          <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl sm:leading-[1.12]">
            Don&apos;t Just Find Answers.{' '}
            <span className="bg-gradient-to-r from-blue-700 via-blue-600 to-violet-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-violet-400">
              Understand Them.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
            Your personal AI learning companion that helps you think, discover mistakes, and
            master concepts through guided problem-solving.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={onStartLearning}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Start Learning
              <ArrowRight className="h-4 w-4" />
            </button>

            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Explore How It Works
            </a>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-200/80 pt-6 dark:border-slate-800">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Run Limits</p>
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                3 Turns • 2 Hints
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pedagogy</p>
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                Socratic Reasoning
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Guardrails</p>
              <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-slate-900 dark:text-white">
                <ShieldCheck className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                Zero Spoilers
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Socratic AI Illustration Card */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-lg shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <Lightbulb className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    Interactive Method Preview
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Illustrative example • Practice problem awaits below
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                {currentStep.badge}
              </span>
            </div>

            {/* Step Selector Pills */}
            <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
              {DEMO_STEPS.map((step, idx) => {
                const active = idx === activeStepIndex;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setActiveStepIndex(idx)}
                    className={`rounded-lg px-2 py-2 text-xs font-medium transition-all ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {step.label}
                  </button>
                );
              })}
            </div>

            {/* Sample Array Visual */}
            <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="mb-2.5 flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <span>Example Sorted Array (Target: 14)</span>
                <span className="font-mono">
                  range [{currentStep.range[0]}..{currentStep.range[1]}]
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {ILLUSTRATION_ARRAY.map((val, idx) => {
                  const inRange =
                    idx >= currentStep.range[0] && idx <= currentStep.range[1];
                  const isMid = idx === currentStep.highlightIdx;
                  return (
                    <motion.div
                      key={val}
                      layout
                      transition={{ duration: 0.25 }}
                      className={`flex flex-col items-center rounded-lg border py-2 font-mono text-xs transition-colors ${
                        isMid
                          ? 'border-blue-500 bg-blue-50 text-blue-800 ring-2 ring-blue-500/20 dark:border-blue-400 dark:bg-blue-950/60 dark:text-blue-200'
                          : inRange
                          ? 'border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                          : 'border-slate-200/60 bg-slate-100/70 text-slate-400 opacity-50 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-600'
                      }`}
                    >
                      <span className="text-[10px] text-slate-400">idx {idx}</span>
                      <span className="mt-0.5 text-sm font-semibold">{val}</span>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Dialogue Snippet */}
            <motion.div
              key={currentStep.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="mt-4 space-y-3"
            >
              <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <MessageSquareText className="h-3.5 w-3.5" />
                  Learner
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {currentStep.studentText}
                </p>
              </div>

              <div className="rounded-xl border border-blue-200/70 bg-blue-50/50 p-3 dark:border-blue-900/60 dark:bg-blue-950/30">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {currentStep.tutorTitle}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {currentStep.tutorText}
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
