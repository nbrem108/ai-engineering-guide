import { useEffect, useMemo, useRef, useState } from 'react';
import { categories, difficulties, fdeTracks, getTerm, terms, type Difficulty, type FdeTrack } from '../data/terms';
import type { Term } from '../data/types';
import type { ConceptGraph } from '../lib/graph';
import { filterTerms, noFilters, positionIn, type LibraryFilters } from '../lib/library';
import { bandOf, type ReviewRecord } from '../lib/srs';
import { TermDetail } from './TermDetail';
import { Empty } from './primitives';

/**
 * The Library: the catalog as something to look things up in and read.
 *
 * Two states, never both at once. The list is for finding: search first, then
 * subjects, with enough of each definition showing to tell concepts apart.
 * Opening one replaces the list with the whole concept on one page, and the
 * page steps through the same list, so reading a subject end to end is
 * previous / next rather than back-and-pick.
 */
export function BrowseView({
  graph,
  records,
  bookmarks,
  readingId,
  onRead,
  onCloseReading,
  onToggleBookmark,
  onStartDrill,
}: {
  graph: ConceptGraph;
  records: Record<string, ReviewRecord>;
  bookmarks: string[];
  readingId: string | null;
  onRead: (id: string) => void;
  onCloseReading: () => void;
  onToggleBookmark: (id: string) => void;
  onStartDrill: (focus: Term[], label: string) => void;
}) {
  const [filters, setFilters] = useState<LibraryFilters>(noFilters);
  const [moreFilters, setMoreFilters] = useState(false);
  const list = useMemo(() => filterTerms(terms, filters, bookmarks), [filters, bookmarks]);
  const everything = useMemo(() => filterTerms(terms, noFilters), []);

  const reading = readingId ? getTerm(readingId) : undefined;

  // Coming back from a concept returns you to where you were in the list.
  const listScroll = useRef(0);
  const wasReading = useRef(false);
  useEffect(() => {
    if (reading) {
      window.scrollTo(0, 0);
      wasReading.current = true;
    } else if (wasReading.current) {
      window.scrollTo(0, listScroll.current);
      wasReading.current = false;
    }
  }, [reading]);

  const open = (id: string) => {
    if (!reading) listScroll.current = window.scrollY;
    onRead(id);
  };

  const set = (patch: Partial<LibraryFilters>) => setFilters((current) => ({ ...current, ...patch }));
  const filtersOn = Boolean(filters.difficulty || filters.track || filters.savedOnly);

  if (reading) {
    const position = positionIn(list, reading.id, everything);
    return (
      <TermDetail
        term={reading}
        graph={graph}
        records={records}
        bookmarked={bookmarks.includes(reading.id)}
        position={position}
        listLabel={filters.category ?? (filters.query ? `Results for "${filters.query}"` : 'All concepts')}
        onNavigate={open}
        onBack={onCloseReading}
        onToggleBookmark={onToggleBookmark}
        onStartDrill={onStartDrill}
      />
    );
  }

  return (
    <div className="libraryView">
      <header className="libraryHeader">
        <h2>Library</h2>
        <p>Every concept, with an example, why it matters and how it goes wrong.</p>
      </header>

      <label className="librarySearch">
        <span className="srOnly">Search concepts</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        <input
          type="search"
          value={filters.query}
          onChange={(event) => set({ query: event.target.value })}
          placeholder={`Search ${terms.length} concepts`}
        />
      </label>

      <div className="subjectChips" role="group" aria-label="Subject">
        <button type="button" className={filters.category === null ? 'on' : ''} aria-pressed={filters.category === null} onClick={() => set({ category: null })}>
          All
        </button>
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            className={filters.category === item ? 'on' : ''}
            aria-pressed={filters.category === item}
            onClick={() => set({ category: filters.category === item ? null : item })}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="libraryToolbar">
        <span className="libraryCount">
          <strong>{list.length}</strong> {list.length === 1 ? 'concept' : 'concepts'}
        </span>
        <button
          type="button"
          className={`secondary small ${filtersOn ? 'on' : ''}`}
          aria-expanded={moreFilters}
          onClick={() => setMoreFilters(!moreFilters)}
        >
          {filtersOn ? 'Filters on' : 'More filters'}
        </button>
      </div>

      {moreFilters && (
        <div className="libraryFilters">
          <select value={filters.difficulty ?? ''} onChange={(event) => set({ difficulty: (event.target.value || null) as Difficulty | null })} aria-label="Level">
            <option value="">All levels</option>
            {difficulties.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
          <select value={filters.track ?? ''} onChange={(event) => set({ track: (event.target.value || null) as FdeTrack | null })} aria-label="Track">
            <option value="">All tracks</option>
            {fdeTracks.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
          <label className="toggleLabel">
            <input type="checkbox" checked={filters.savedOnly} onChange={(event) => set({ savedOnly: event.target.checked })} />
            Saved only
          </label>
          {filtersOn && (
            <button type="button" className="linkButton" onClick={() => set({ difficulty: null, track: null, savedOnly: false })}>
              Clear
            </button>
          )}
        </div>
      )}

      {list.length === 0 ? (
        <Empty title="Nothing matches" body="Try different words, or clear the subject and filters." />
      ) : (
        <ul className="conceptGrid">
          {list.map((term) => (
            <li key={term.id}>
              <button type="button" className={`conceptTile band-dot-${bandOf(records[term.id])}`} onClick={() => open(term.id)}>
                <span className="conceptTileTop">
                  <strong>{term.title}</strong>
                  {bookmarks.includes(term.id) && <span className="savedMark">Saved</span>}
                </span>
                <span className="conceptTileDef">{term.definition}</span>
                <span className="conceptTileMeta">{filters.category ? term.difficulty : term.category}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
