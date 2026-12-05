import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { LearningWorkspace } from './components/LearningWorkspace';

const VisualizeBinarySearchSection = lazy(() =>
  import('./components/VisualizeBinarySearchSection').then((m) => ({
    default: m.VisualizeBinarySearchSection,
  }))
);

const DoubtAssistantSection = lazy(() =>
  import('./components/DoubtAssistantSection').then((m) => ({
    default: m.DoubtAssistantSection,
  }))
);

const InfoSections = lazy(() =>
  import('./components/InfoSections').then((m) => ({
    default: m.InfoSections,
  }))
);

function SectionPlaceholder({ id, label }: { id: string; label: string }) {
  return (
    <section
      id={id}
      aria-label={label}
      className="border-t border-slate-200/80 py-16 dark:border-slate-800/80 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="h-48 animate-pulse rounded-2xl border border-slate-200/80 bg-white/70 dark:border-slate-800 dark:bg-slate-900/60" />
      </div>
    </section>
  );
}

export function App() {
  const [darkMode, setDarkMode] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  function handleStartLearning() {
    const el = document.getElementById('workspace');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 350);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
        <a
          href="#workspace"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg dark:focus:bg-blue-600"
        >
          Skip to learning workspace
        </a>

        <Navbar
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((prev) => !prev)}
          onStartLearning={handleStartLearning}
        />

        <main>
          <HeroSection darkMode={darkMode} onStartLearning={handleStartLearning} />
          <LearningWorkspace inputRef={inputRef} />

          <Suspense
            fallback={
              <SectionPlaceholder
                id="visualize-binary-search"
                label="Loading Binary Search Visualization"
              />
            }
          >
            <VisualizeBinarySearchSection />
          </Suspense>

          <Suspense
            fallback={<SectionPlaceholder id="ask-ai-tutor" label="Loading Ask AI Tutor" />}
          >
            <DoubtAssistantSection />
          </Suspense>

          <Suspense fallback={<SectionPlaceholder id="how-it-works" label="Loading Platform Info" />}>
            <InfoSections />
          </Suspense>
        </main>
      </div>
    </MotionConfig>
  );
}

export default App;
