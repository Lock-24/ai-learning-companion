import { memo, useState } from 'react';
import { BookOpenCheck, ChevronDown, ChevronUp, Target } from 'lucide-react';
import { BINARY_SEARCH_CARD } from '../../shared/conceptCard';
import { BinarySearchVisualizer } from './BinarySearchVisualizer';

interface ConceptCardPanelProps {
  visualizerUnlocked: boolean;
}

export const ConceptCardPanel = memo(function ConceptCardPanel({
  visualizerUnlocked,
}: ConceptCardPanelProps) {
  const [rulesExpanded, setRulesExpanded] = useState(true);

  return (
    <div className="space-y-5 lg:col-span-5 lg:sticky lg:top-20">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <BookOpenCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Concept Card
              </p>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {BINARY_SEARCH_CARD.topic}
              </h3>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1 font-mono text-xs font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
            <Target className="h-3.5 w-3.5" aria-hidden="true" />
            Target: {BINARY_SEARCH_CARD.target}
          </span>
        </div>

        <div className="mt-4">
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {BINARY_SEARCH_CARD.conceptExplanation}
          </p>
        </div>

        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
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

        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Practice Problem
            </h4>
            <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
              Initial: low = 0, high = 8
            </span>
          </div>

          <BinarySearchVisualizer unlocked={visualizerUnlocked} />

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

        <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            aria-expanded={rulesExpanded}
            aria-controls="concept-rules-panel"
            onClick={() => setRulesExpanded((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-lg py-0.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            <span>Binary Search Rules &amp; Important Facts</span>
            {rulesExpanded ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {rulesExpanded && (
            <div id="concept-rules-panel" className="mt-3 space-y-3">
              <ol className="space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {BINARY_SEARCH_CARD.rules.map((rule, i) => (
                  <li key={rule} className="flex items-start gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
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
  );
});
