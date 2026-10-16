import { useState } from 'react';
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

/**
 * Four sections, each a place rather than a menu. Ten flat items wrapped to two
 * rows on a phone; grouped, the names also carry meaning the flat list did not.
 *
 * The Library comes first and the app opens on it, because looking something
 * up and reading it properly is what this is for. Today is the daily review,
 * which is why the swipe deck lives there rather than among the tests. Practice
 * is the deeper self-testing; Progress is where you stand.
 *
 * A section with one view shows no second row. Switching sections returns you
 * to whichever of its views you had open.
 */
type SectionId = 'library' | 'today' | 'practice' | 'progress';

const sections: { id: SectionId; label: string; hint: string; views: { id: View; label: string; hint: string }[] }[] = [
  {
    id: 'library',
    label: 'Library',
    hint: 'Look up and read every concept',
    views: [
      { id: 'browse', label: 'Concepts', hint: 'Search and read the full catalog' },
      { id: 'paths', label: 'Paths', hint: 'Curated routes to follow' },
      { id: 'map', label: 'Map', hint: 'Explore concepts by connection' },
      { id: 'scan', label: 'Scan', hint: 'Find these concepts in your own material' },
    ],
  },
  {
    id: 'today',
    label: 'Today',
    hint: 'Your daily review',
    views: [
      { id: 'today', label: 'Overview', hint: 'What is due and where you are' },
      { id: 'deck', label: 'Daily deck', hint: 'Swipe through today\'s review' },
    ],
  },
  {
    id: 'practice',
    label: 'Practice',
    hint: 'Test yourself properly',
    views: [
      { id: 'drill', label: 'Drill', hint: 'Twelve ways to test yourself' },
      { id: 'screens', label: 'Screens', hint: 'Name the parts of a mock interface' },
      { id: 'loops', label: 'Loops', hint: 'Trace cause and effect round a circle' },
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
  const [view, setView] = useState<View>('browse');
  // Where you were in each section, so coming back is coming back.
  const [lastInSection, setLastInSection] = useState<Record<SectionId, View>>({
    library: 'browse',
    today: 'today',
    practice: 'drill',
    progress: 'progress',
  });
  const [selectedId, setSelectedId] = useState(terms[0]?.id ?? '');
  // The concept open as a full page in the Library, or null for the list.
  const [readingId, setReadingId] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ terms: Term[]; label: string } | null>(null);

  const go = (next: View) => {
    // Asking for the Library while already in it means "back to the list".
    if (next === 'browse' && view === 'browse') setReadingId(null);
    setView(next);
    const section = sectionOf.get(next);
    if (section) setLastInSection((current) => ({ ...current, [section]: next }));
  };

  /** Open a concept as a full page in the Library, from anywhere in the app. */
  const openTerm = (id: string) => {
    setSelectedId(id);
    setReadingId(id);
    go('browse');
  };

  const startDrill = (focusTerms: Term[] | null, label: string | null) => {
    setFocus(focusTerms && label ? { terms: focusTerms, label } : null);
    go('drill');
  };

  const activeSection = sectionOf.get(view) ?? 'library';
  const openSection = sections.find((section) => section.id === activeSection) ?? sections[0];

  return (
    <div className="shell">
      <header className="topBar">
        <div className="brand">
          <h1>Field Guide</h1>
        </div>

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
              <SectionIcon id={section.id} />
              <span>{section.label}</span>
            </button>
          ))}
        </nav>

        <div className="topMeta">
          <span className="streakChip" title="Consecutive days with at least one review">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 2 3 4" />
            </svg>
            <strong>{study.streak}</strong> day streak
          </span>
          <span className="todayChip">
            <strong>{study.todayCount}</strong> today
          </span>
        </div>
      </header>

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
            todayCount={study.todayCount}
            persistent={study.persistent}
            onStartDrill={startDrill}
            onSelectTerm={openTerm}
            onSetGoal={study.setDailyGoal}
            onOpen={go}
          />
        )}

        {view === 'browse' && (
          <BrowseView
            graph={study.graph}
            records={study.records}
            bookmarks={study.state.bookmarks}
            readingId={readingId}
            onRead={(id) => {
              setSelectedId(id);
              setReadingId(id);
            }}
            onCloseReading={() => setReadingId(null)}
            onToggleBookmark={study.toggleBookmark}
            onStartDrill={(focusTerms, label) => startDrill(focusTerms, label)}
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

/** One glyph per section, for the phone tab bar where a word alone is cramped. */
function SectionIcon({ id }: { id: SectionId }) {
  const paths: Record<SectionId, string> = {
    today: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
    practice: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM8 10h8M8 14h5',
    library: 'M4 5h7v14H4zM13 5h7v14h-7z',
    progress: 'M5 19v-8M12 19V5M19 19v-6',
  };
  return (
    <svg className="sectionIcon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[id]} />
    </svg>
  );
}
