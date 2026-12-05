import { memo } from 'react';
import { motion } from 'framer-motion';
import { Award, CheckCircle2, Compass, Sparkles } from 'lucide-react';
import type {
  ReferenceSolution,
  UnderstandingLevel,
  UnderstandingSummary,
} from '../../shared/types';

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

export const ReferenceSolutionCard = memo(function ReferenceSolutionCard({
  referenceSolution,
}: {
  referenceSolution: ReferenceSolution;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 dark:border-blue-900/60 dark:bg-blue-950/20"
    >
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300">
        <Compass className="h-4 w-4" aria-hidden="true" />
        Reference Trace Solution
      </div>

      <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">
            Worked Binary Search trace for array [3, 8, 12, 17, 23, 31, 38, 42, 56] and target 31
          </caption>
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
            <tr>
              <th scope="col" className="px-3 py-2">
                Iter
              </th>
              <th scope="col" className="px-3 py-2">
                Low
              </th>
              <th scope="col" className="px-3 py-2">
                High
              </th>
              <th scope="col" className="px-3 py-2">
                Mid
              </th>
              <th scope="col" className="px-3 py-2">
                Array[Mid]
              </th>
              <th scope="col" className="px-3 py-2">
                Decision
              </th>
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
          <span className="block text-[10px] text-slate-500 dark:text-slate-400">Target</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-white">
            {referenceSolution.finalResult.target}
          </span>
        </div>
        <div className="rounded-lg bg-white px-2.5 py-2 dark:bg-slate-900">
          <span className="block text-[10px] text-slate-500 dark:text-slate-400">
            Found at Index
          </span>
          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
            {referenceSolution.finalResult.foundAtIndex}
          </span>
        </div>
        <div className="rounded-lg bg-white px-2.5 py-2 dark:bg-slate-900">
          <span className="block text-[10px] text-slate-500 dark:text-slate-400">Inspected</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-white">
            {referenceSolution.finalResult.middleElementsInspected} elements
          </span>
        </div>
        <div className="rounded-lg bg-white px-2.5 py-2 dark:bg-slate-900">
          <span className="block text-[10px] text-slate-500 dark:text-slate-400">Successful</span>
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
            {referenceSolution.finalResult.searchSuccessful ? 'Yes' : 'No'}
          </span>
        </div>
      </div>
    </motion.div>
  );
});

export const UnderstandingSummaryCard = memo(function UnderstandingSummaryCard({
  summary,
}: {
  summary: UnderstandingSummary;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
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
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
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
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Personalised Next Step
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          {summary.nextStepRecommendation}
        </p>
      </div>
    </motion.div>
  );
});
