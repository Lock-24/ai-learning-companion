import {
  Award,
  Brain,
  CheckCircle2,
  Compass,
  Lightbulb,
  Lock,
  MessageSquareDashed,
  ShieldCheck,
} from 'lucide-react';

export function InfoSections() {
  return (
    <>
      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-t border-slate-200/80 bg-white py-16 dark:border-slate-800/80 dark:bg-slate-950 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              How It Works
            </span>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Structured Socratic guidance in up to three turns
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              Every tutoring run follows strict, application-enforced pedagogical boundaries so the
              AI guides discovery rather than handing out spoilers.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="flex h-full flex-col rounded-2xl border border-slate-200/90 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                <MessageSquareDashed className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                Turn 1: Diagnose &amp; Clarify
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Submit your reasoning. If it is complete and accurate, you move straight to your
                summary. If essential details are missing, the tutor asks up to one neutral
                clarifying question or delivers Hint 1.
              </p>
            </div>

            <div className="flex h-full flex-col rounded-2xl border border-slate-200/90 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                <Lightbulb className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                Turn 2: Progressive Hinting
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                The tutor identifies specific misconceptions—like linear scanning or skipping{' '}
                <code className="rounded bg-slate-200/70 px-1 py-0.5 text-xs dark:bg-slate-800">
                  low / high
                </code>{' '}
                updates—and targets the missing step without spoiling the answer.
              </p>
            </div>

            <div className="flex h-full flex-col rounded-2xl border border-slate-200/90 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                <Award className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                Turn 3: Mastery or Worked Trace
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                On your final attempt, either confirm your understanding or inspect the complete
                worked Binary Search table, unlocked visualizer, and personalized next step.
              </p>
            </div>
          </div>

          {/* Understanding Assessment Levels */}
          <div className="mt-10 rounded-2xl border border-slate-200/90 bg-slate-50/50 p-6 dark:border-slate-800 dark:bg-slate-900/60">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Understanding Assessment Rubric
            </h3>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div className="flex h-full flex-col rounded-xl border border-emerald-200 bg-white p-4 dark:border-emerald-900/60 dark:bg-slate-900">
                <span className="inline-block w-fit rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  DEMONSTRATED UNDERSTANDING
                </span>
                <p className="mt-2.5 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Earned when you provide complete, valid reasoning before receiving any hint
                  (neutral clarification does not lower this level).
                </p>
              </div>
              <div className="flex h-full flex-col rounded-xl border border-blue-200 bg-white p-4 dark:border-blue-900/60 dark:bg-slate-900">
                <span className="inline-block w-fit rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                  DEVELOPING
                </span>
                <p className="mt-2.5 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Earned when you reach the full correct reasoning after using one or two
                  progressive hints during the session.
                </p>
              </div>
              <div className="flex h-full flex-col rounded-xl border border-amber-200 bg-white p-4 dark:border-amber-900/60 dark:bg-slate-900">
                <span className="inline-block w-fit rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  GETTING STARTED
                </span>
                <p className="mt-2.5 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Assigned when the worked solution is revealed—either via Turn 3 or by clicking Show
                  Solution—along with a focused next step.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About */}
      <section
        id="about"
        className="border-t border-slate-200/80 bg-slate-50 py-16 dark:border-slate-800/80 dark:bg-slate-900/50 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <span className="text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                About the Platform
              </span>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Built to teach reasoning, not generate shortcuts
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                The AI Learning Companion pairs Google Gemini&apos;s natural-language reasoning with
                server-enforced pedagogical rules. All Concept Card facts, turn limits, hint
                budgets, and prompt-injection defenses live on the backend so learners get a safe,
                consistent, spoiler-free environment.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
              <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                <Brain className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  Concept-Grounded AI
                </h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Evaluates answers strictly against the Binary Search Concept Card without
                  inventing unrelated material.
                </p>
              </div>

              <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                <ShieldCheck className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  Prompt-Injection Defense
                </h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Treats learner submissions as untrusted input and protects tutoring rules, turn
                  limits, and system prompts.
                </p>
              </div>

              <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                <Lock className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  Server-Side Key Security
                </h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  API credentials stay strictly in server environment variables behind Vercel
                  serverless endpoints—never in browser code.
                </p>
              </div>

              <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                <CheckCircle2 className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  Privacy-First Access
                </h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Publicly accessible without mandatory login, and never collects or stores
                  personal student information.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-center text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
            <Compass className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
            The AI Learning Companion — Teach, Don&apos;t Tell
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <a href="#workspace" className="transition-colors hover:text-slate-900 dark:hover:text-white">
              Learn with AI
            </a>
            <a href="#visualize-binary-search" className="transition-colors hover:text-slate-900 dark:hover:text-white">
              Visualize
            </a>
            <a href="#ask-ai-tutor" className="transition-colors hover:text-slate-900 dark:hover:text-white">
              Ask AI Tutor
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-slate-900 dark:hover:text-white">
              How It Works
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
