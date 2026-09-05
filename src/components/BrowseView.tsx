import { useMemo, useState } from 'react';
import { categories, difficulties, fdeTracks, terms, type Category, type Difficulty, type FdeTrack } from '../data/terms';
import type { ConceptGraph } from '../lib/graph';
import { bandOf, type ReviewRecord } from '../lib/srs';
import { TermDetail } from './TermDetail';
import { Empty } from './primitives';

const ALL_CATEGORIES = 'All categories';
const ALL_LEVELS = 'All levels';
const ALL_TRACKS = 'All tracks';

export function BrowseView({
  graph,
  records,
  bookmarks,
  selectedId,
  onSelect,
  onToggleBookmark,
}: {
  graph: ConceptGraph;
  records: Record<string, ReviewRecord>;
  bookmarks: string[];
  selectedId: string;
  onSelect: (id: string) => void;
  onToggleBookmark: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | typeof ALL_CATEGORIES>(ALL_CATEGORIES);
  const [difficulty, setDifficulty] = useState<Difficulty | typeof ALL_LEVELS>(ALL_LEVELS);
  const [track, setTrack] = useState<FdeTrack | typeof ALL_TRACKS>(ALL_TRACKS);
  const [savedOnly, setSavedOnly] = useState(false);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return terms.filter((term) => {
      const haystack = [term.title, term.definition, term.example, term.whyItMatters, term.pitfall, term.scenario ?? '', ...term.tags]
        .join(' ')
        .toLowerCase();
      if (needle && !haystack.includes(needle)) return false;
      if (category !== ALL_CATEGORIES && term.category !== category) return false;
      if (difficulty !== ALL_LEVELS && term.difficulty !== difficulty) return false;
      if (track !== ALL_TRACKS && term.fdeTrack !== track) return false;
      if (savedOnly && !bookmarks.includes(term.id)) return false;
      return true;
    }).sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }));
  }, [query, category, difficulty, track, savedOnly, bookmarks]);

  const selected = filtered.find((term) => term.id === selectedId) ?? filtered[0];

  return (
    <div className="browseView">
      <section className="filterBar" aria-label="Filters">
        <label className="searchField">
          <span className="srOnly">Search</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Search ${terms.length} concepts: retrieval, cascade, dropdown, saga, N+1…`}
          />
        </label>
        <select value={category} onChange={(event) => setCategory(event.target.value as Category)} aria-label="Category">
          <option>{ALL_CATEGORIES}</option>
          {categories.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty)} aria-label="Level">
          <option>{ALL_LEVELS}</option>
          {difficulties.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select value={track} onChange={(event) => setTrack(event.target.value as FdeTrack)} aria-label="FDE track">
          <option>{ALL_TRACKS}</option>
          {fdeTracks.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <label className="toggleLabel">
          <input type="checkbox" checked={savedOnly} onChange={(event) => setSavedOnly(event.target.checked)} />
          Saved only
        </label>
      </section>

      {filtered.length === 0 || !selected ? (
        <Empty title="Nothing matches those filters" body="Clear a filter or try a different search term." />
      ) : (
        <div className="studyGrid">
          <aside className="termList" aria-label="Concept list">
            <div className="listHeader">
              <strong>{filtered.length}</strong>
              <span>concepts</span>
            </div>
            <div className="termScroll">
              {filtered.map((term) => (
                <button
                  key={term.id}
                  type="button"
                  className={`termButton ${term.id === selected.id ? 'selected' : ''} band-dot-${bandOf(records[term.id])}`}
                  onClick={() => onSelect(term.id)}
                >
                  <span>{term.title}</span>
                  <small>{term.fdeTrack ? `${term.fdeTrack} · ` : ''}{term.category}</small>
                </button>
              ))}
            </div>
          </aside>

          <TermDetail
            term={selected}
            graph={graph}
            records={records}
            bookmarked={bookmarks.includes(selected.id)}
            onNavigate={onSelect}
            onToggleBookmark={onToggleBookmark}
          />
        </div>
      )}
    </div>
  );
}
