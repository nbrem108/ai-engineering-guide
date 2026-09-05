import { useEffect, useState } from 'react';
import { terms } from './data/terms';
import type { Term } from './data/types';
import { useStudy } from './hooks/useStudy';
import { BrowseView } from './components/BrowseView';
import { DeckView } from './components/DeckView';
import { DrillView } from './components/DrillView';
import { MapView } from './components/MapView';
import { PathsView } from './components/PathsView';
import { ProgressView } from './components/ProgressView';
import { ReadinessView } from './components/ReadinessView';
import { ScanView } from './components/ScanView';
import { ScreensView } from './components/ScreensView';
import { TodayView } from './components/TodayView';

type View = 'today' | 'browse' | 'deck' | 'drill' | 'screens' | 'scan' | 'map' | 'paths' | 'readiness' | 'progress';

const themes = ['brutalist', 'paper', 'manual', 'terminal'] as const;
type Theme = (typeof themes)[number];
const THEME_KEY = 'fg.theme';
function loadTheme(): Theme {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return themes.includes(t as Theme) ? (t as Theme) : 'brutalist';
  } catch {
    return 'brutalist';
  }
}

const views: { id: View; label: string; hint: string }[] = [
  { id: 'today', label: 'Today', hint: 'What to review right now' },
  { id: 'browse', label: 'Browse', hint: 'The full concept catalog' },
  { id: 'deck', label: 'Deck', hint: 'Swipe through decisions and concepts' },
  { id: 'drill', label: 'Drill', hint: 'Twelve ways to test yourself' },
  { id: 'screens', label: 'Screens', hint: 'Name the parts of a mock interface' },
  { id: 'scan', label: 'Scan', hint: 'Find these concepts in your own material' },
  { id: 'map', label: 'Map', hint: 'Explore concepts by connection' },
  { id: 'paths', label: 'Paths', hint: 'Curated routes to follow' },
  { id: 'readiness', label: 'Readiness', hint: 'How ready are you for a given role?' },
  { id: 'progress', label: 'Progress', hint: 'Mastery, streaks, weak spots' },
];

export default function App() {
  const study = useStudy();
  const [view, setView] = useState<View>('today');
  const [selectedId, setSelectedId] = useState(terms[0]?.id ?? '');
  const [focus, setFocus] = useState<{ terms: Term[]; label: string } | null>(null);
  const [theme, setTheme] = useState<Theme>(loadTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* private mode */ }
  }, [theme]);

  const openTerm = (id: string) => {
    setSelectedId(id);
    setView('browse');
  };

  const startDrill = (focusTerms: Term[] | null, label: string | null) => {
    setFocus(focusTerms && label ? { terms: focusTerms, label } : null);
    setView('drill');
  };

  return (
    <div className="shell">
      <header className="topBar">
        <div className="brand">
          <h1>Field Guide</h1>
        </div>
        <div className="topMeta">
          <span title="Consecutive days with at least one review">{study.streak} day streak</span>
          <span>{study.todayCount} reviewed today</span>
          <select aria-label="Theme" value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
            {themes.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </header>

      <nav className="viewNav" aria-label="Views">
        {views.map((item) => (
          <button
            key={item.id}
            type="button"
            className={view === item.id ? 'active' : ''}
            onClick={() => setView(item.id)}
            title={item.hint}
            aria-current={view === item.id ? 'page' : undefined}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <main>
        {view === 'today' && (
          <TodayView
            state={study.state}
            records={study.records}
            streak={study.streak}
            todayCount={study.todayCount}
            persistent={study.persistent}
            onStartDrill={startDrill}
            onSelectTerm={openTerm}
            onSetGoal={study.setDailyGoal}
          />
        )}

        {view === 'browse' && (
          <BrowseView
            graph={study.graph}
            records={study.records}
            bookmarks={study.state.bookmarks}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onToggleBookmark={study.toggleBookmark}
          />
        )}

        {view === 'deck' && (
          <DeckView records={study.records} onSelectTerm={openTerm} onAnswer={study.recordAnswer} />
        )}

        {view === 'drill' && (
          <DrillView
            records={study.records}
            focusTerms={focus?.terms ?? null}
            focusLabel={focus?.label ?? null}
            onAnswer={study.recordAnswer}
            onClearFocus={() => setFocus(null)}
          />
        )}

        {view === 'screens' && (
          <ScreensView
            records={study.records}
            onSelectTerm={openTerm}
            onAnswer={study.recordAnswer}
            onStartDrill={(focusTerms, label) => startDrill(focusTerms, label)}
          />
        )}

        {view === 'scan' && (
          <ScanView records={study.records} onSelectTerm={openTerm} onStartDrill={startDrill} />
        )}

        {view === 'map' && (
          <MapView
            graph={study.graph}
            records={study.records}
            centreId={selectedId}
            onSelect={setSelectedId}
            onOpenTerm={openTerm}
            onStartDrill={(focusTerms, label) => startDrill(focusTerms, label)}
          />
        )}

        {view === 'paths' && (
          <PathsView
            graph={study.graph}
            records={study.records}
            onSelectTerm={openTerm}
            onStartDrill={(focusTerms, label) => startDrill(focusTerms, label)}
          />
        )}

        {view === 'readiness' && (
          <ReadinessView
            records={study.records}
            onSelectTerm={openTerm}
            onStartDrill={(focusTerms, label) => startDrill(focusTerms, label)}
          />
        )}

        {view === 'progress' && (
          <ProgressView
            state={study.state}
            records={study.records}
            onSelectTerm={openTerm}
            onStartDrill={(focusTerms, label) => startDrill(focusTerms, label)}
            onExport={study.exportProgress}
            onImport={study.importProgress}
            onReset={study.resetProgress}
          />
        )}
      </main>
    </div>
  );
}
