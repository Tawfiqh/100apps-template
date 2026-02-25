import { Routes, Route, Link } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import './App.css';

const MarkdownNotes = lazy(() => import('./apps/markdown-notes/MarkdownNotes'));
const PomodoroTimer = lazy(() => import('./apps/pomodoro/PomodoroTimer'));
const BudgetTracker = lazy(() => import('./apps/budget/BudgetTracker'));
const HabitTracker = lazy(() => import('./apps/habits/HabitTracker'));
const ColorPalette = lazy(() => import('./apps/color-palette/ColorPalette'));
const UnitConverter = lazy(() => import('./apps/unit-converter/UnitConverter'));
const Flashcards = lazy(() => import('./apps/flashcards/Flashcards'));
const DrawingCanvas = lazy(() => import('./apps/drawing/DrawingCanvas'));
const JsonFormatter = lazy(() => import('./apps/json-formatter/JsonFormatter'));
const CountdownTimers = lazy(() => import('./apps/countdown/CountdownTimers'));

const appNames: Record<number, string> = {
  1: 'Markdown Notes',
  2: 'Pomodoro Timer',
  3: 'Budget Tracker',
  4: 'Habit Tracker',
  5: 'Color Palette',
  6: 'Unit Converter',
  7: 'Flashcards',
  8: 'Drawing Canvas',
  9: 'JSON Formatter',
  10: 'Countdown Timers',
};

const appComponents: Record<number, React.LazyExoticComponent<React.ComponentType>> = {
  1: MarkdownNotes,
  2: PomodoroTimer,
  3: BudgetTracker,
  4: HabitTracker,
  5: ColorPalette,
  6: UnitConverter,
  7: Flashcards,
  8: DrawingCanvas,
  9: JsonFormatter,
  10: CountdownTimers,
};

const getRandomGradient = (index: number) => {
  const hues = [
    [348, 83, 58],
    [267, 73, 60],
    [200, 90, 50],
    [160, 65, 50],
    [35, 90, 55],
    [320, 80, 55],
    [230, 80, 65],
  ];
  const baseHue = hues[index % hues.length];
  const h1 = (baseHue[0] + (index * 17) % 30) % 360;
  const h2 = (h1 + 45 + (index * 11) % 40) % 360;
  return {
    '--gradient-start': `hsl(${h1}, ${baseHue[1]}%, ${baseHue[2]}%)`,
    '--gradient-end': `hsl(${h2}, ${baseHue[1]}%, ${baseHue[2] - 15}%)`,
  } as React.CSSProperties;
};

function AppShell() {
  const path = window.location.pathname;
  const match = path.match(/^\/app-(\d+)/);
  const appId = match ? parseInt(match[1], 10) : null;
  const AppComponent = appId && appComponents[appId] ? appComponents[appId] : null;

  return (
    <div className="app-shell">
      <Link to="/" className="back-link">&larr; Back</Link>
      <Suspense fallback={<div className="app-loading">Loading...</div>}>
        {AppComponent ? <AppComponent /> : <div style={{ color: 'white', padding: '2rem' }}>App Placeholder</div>}
      </Suspense>
    </div>
  );
}

function Gallery() {
  const apps = Array.from({ length: 100 }, (_, i) => ({
    id: i + 1,
    name: appNames[i + 1] || `App ${i + 1}`,
  }));

  return (
    <div className="gallery-container">
      <h1 className="gallery-header">[AUTHOR]'s entries - 100-App Challenge</h1>
      <div className="gallery-grid">
        {apps.map((app, i) => (
          <Link to={`/app-${app.id}`} key={app.id} className="app-card" style={getRandomGradient(i)}>
            <span className="app-number">{app.id}</span>
            <span className="app-title">{app.name}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Gallery />} />
      <Route path="/:appId" element={<AppShell />} />
    </Routes>
  );
}

export default App;
