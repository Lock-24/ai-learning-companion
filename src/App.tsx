import { useEffect, useRef, useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { LearningWorkspace } from './components/LearningWorkspace';
import { VisualizeBinarySearchSection } from './components/VisualizeBinarySearchSection';
import { DoubtAssistantSection } from './components/DoubtAssistantSection';
import { InfoSections } from './components/InfoSections';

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
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Navbar
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((prev) => !prev)}
        onStartLearning={handleStartLearning}
      />
      <main>
        <HeroSection darkMode={darkMode} onStartLearning={handleStartLearning} />
        <LearningWorkspace inputRef={inputRef} />
        <VisualizeBinarySearchSection />
        <DoubtAssistantSection />
        <InfoSections />
      </main>
    </div>
  );
}

export default App;
