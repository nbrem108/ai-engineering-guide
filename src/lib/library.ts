import type { Category, Difficulty, FdeTrack, Term } from '../data/types';

/**
 * The Library's list logic, kept pure so it is tested against the real catalog.
 *
 * Search reads every piece of prose a concept carries, not just its title,
 * because people look things up by the situation they are in ("everyone
 * retried at once") as often as by the name they do not know yet.
 */
export type LibraryFilters = {
  query: string;
  category: Category | null;
  difficulty: Difficulty | null;
  track: FdeTrack | null;
  savedOnly: boolean;
};

export const noFilters: LibraryFilters = { query: '', category: null, difficulty: null, track: null, savedOnly: false };

export function filterTerms(terms: Term[], filters: LibraryFilters, bookmarks: string[] = []): Term[] {
  const needle = filters.query.trim().toLowerCase();
  return terms
    .filter((term) => {
      if (filters.category && term.category !== filters.category) return false;
      if (filters.difficulty && term.difficulty !== filters.difficulty) return false;
      if (filters.track && term.fdeTrack !== filters.track) return false;
      if (filters.savedOnly && !bookmarks.includes(term.id)) return false;
      if (!needle) return true;
      const haystack = [term.title, term.definition, term.example, term.whyItMatters, term.pitfall, term.scenario ?? '', ...term.tags]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    })
    .sort((a, b) => {
      // A title match outranks a match buried in the prose.
      if (needle) {
        const aTitle = a.title.toLowerCase().includes(needle) ? 0 : 1;
        const bTitle = b.title.toLowerCase().includes(needle) ? 0 : 1;
        if (aTitle !== bTitle) return aTitle - bTitle;
      }
      return a.title.localeCompare(b.title, 'en', { sensitivity: 'base' });
    });
}

export type Position = { index: number; total: number; previous: Term | null; next: Term | null };

/**
 * Where a concept sits in the list it was opened from, so the reading page can
 * step to its neighbours. A concept opened from elsewhere that the list does
 * not contain is placed in `fallback` instead (normally the whole catalog).
 */
export function positionIn(list: Term[], id: string, fallback: Term[]): Position {
  const source = list.some((term) => term.id === id) ? list : fallback;
  const index = source.findIndex((term) => term.id === id);
  if (index === -1) return { index: -1, total: source.length, previous: null, next: null };
  return {
    index,
    total: source.length,
    previous: index > 0 ? source[index - 1] : null,
    next: index < source.length - 1 ? source[index + 1] : null,
  };
}
