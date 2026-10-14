import { useEffect, useState } from 'react';
import { terms } from './data/terms';
import type { Term } from './data/types';
import { useStudy } from './hooks/useStudy';
import { BrowseView } from './components/BrowseView';
import { DeckView } from './components/DeckView';
import { DrillView } from './components/DrillView';
import { LoopsView } from './components/LoopsView';
import { MapView } from './components/MapView';
import { PathsView } from './components/PathsView';
import { ProgressView } from './components/ProgressView';
import { ReadinessView } from './components/ReadinessView';
import { ScanView } from './components/ScanView';
import { ScreensView } from './components/ScreensView';
import { TodayView } from './components/TodayView';

type View = 'today' | 'browse' | 'deck' | 'drill' | 'screens' | 'loops' | 'scan' | 'map' | 'paths' | 'readiness' | 'progress';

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

/**
 * Ten views is more than a nav bar can hold — it wrapped to two rows on a
 * phone, which spent a tenth of the screen saying where you could go rather
 * than showing you anything. They group into four things the app is actually
 * for, and the group names carry meaning the flat list did not: practising,
 * looking something up, and seeing where you stand are different intentions.
 *
 * A section with one view shows no second row. Switching sections returns you
 * to whichever of its views you had open, because a section is a place rather
 * than a menu.
 */
type SectionId = 'today' | 'practice' | 'learn' | 'progress';

const sections: { id: SectionId; label: string; hint: string; views: { id: View; label: string; hint: string }[] }[] = [
  {
    id: 'today',
    label: 'Today',
    hint: 'What to review right now',
    views: [{ id: 'today', label: 'Today', hint: 'What to review right now' }],
  },
  {
    id: 'practice',
    label: 'Practice',
    hint: 'Test yourself',
    views: [
      { id: 'deck', label: 'Deck', hint: 'Swipe through decisions and concepts' },
      { id: 'drill', label: 'Drill', hint: 'Twelve ways to test yourself' },
      { id: 'screens', label: 'Screens', hint: 'Name the parts of a mock interface' },
      { id: 'loops', label: 'Loops', hint: 'Trace cause and effect round a circle' },
    ],
  },
  {
    id: 'learn',
    label: 'Learn',
    hint: 'Look things up and find your way around',
    views: [
      { id: 'browse', label: 'Browse', hint: 'The full concept catalog' },
      { id: 'paths', label: 'Paths', hint: 'Curated routes to follow' },
      { id: 'map', label: 'Map', hint: 'Explore concepts by connection' },
      { id: 'scan', label: 'Scan', hint: 'Find these concepts in your own material' },
    ],
  },
  {
    id: 'progress',
    label: 'Progress',
    hint: 'Where you stand',
    views: [
      { id: 'progress', label: 'Mastery', hint: 'Mastery, streaks, weak spots' },
      { id: 'readiness', label: 'Role readiness', hint: 'How ready are you for a given role?' },
    ],
  },
];

const sectionOf = new Map<View, SectionId>(
  sections.flatMap((section) => section.views.map((item) => [item.id, section.id] as const)),
);

export default function App() {
  const study = useStudy();
  const [view, setView] = useState<View>('today');
  // Where you were in each section, so coming back is coming back.
  const [lastInSection, setLastInSection] = useState<Record<SectionId, View>>({
    today: 'today',
    practice: 'deck',
    learn: 'browse',
    progress: 'progress',
  });
  const [selectedId, setSelectedId] = useState(terms[0]?.id ?? '');
  const [focus, setFocus] = useState<{ terms: Term[]; label: string } | null>(null);
  const [theme, setTheme] = useState<Theme>(loadTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* private mode */ }
  }, [theme]);

  const go = (next: View) => {
    setView(next);
    const section = sectionOf.get(next);
    if (section) setLastInSection((current) => ({ ...current, [section]: next }));
  };

  const openTerm = (id: string) => {
    setSelectedId(id);
    go('browse');
  };

  const startDrill = (focusTerms: Term[] | null, label: string | null) => {
    setFocus(focusTerms && label ? { terms: focusTerms, label } : null);
    go('drill');
  };

  const activeSection = sectionOf.get(view) ?? 'today';
  const openSection = sections.find((section) => section.id === activeSection) ?? sections[0];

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

      <nav className="viewNav" aria-label="Sections">
        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            className={activeSection === section.id ? 'active' : ''}
            onClick={() => go(lastInSection[section.id])}
            title={section.hint}
            aria-current={activeSection === section.id ? 'page' : undefined}
          >
            {section.label}
          </button>
        ))}
      </nav>

      {openSection.views.length > 1 && (
        <nav className="sectionNav" aria-label={openSection.label}>
          {openSection.views.map((item) => (
            <button
              key={item.id}
              type="button"
              className={view === item.id ? 'active' : ''}
              onClick={() => go(item.id)}
              title={item.hint}
              aria-current={view === item.id ? 'page' : undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}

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

        {view === 'loops' && (
          <LoopsView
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
