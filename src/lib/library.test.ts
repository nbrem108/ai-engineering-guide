import { describe, expect, it } from 'vitest';
import { terms } from '../data/terms';
import { filterTerms, noFilters, positionIn } from './library';

describe('filtering the library', () => {
  it('returns the whole catalog, alphabetised, with no filters', () => {
    const all = filterTerms(terms, noFilters);
    expect(all).toHaveLength(terms.length);
    const titles = all.map((term) => term.title);
    expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })));
  });

  // People search by the situation as often as by the name.
  it('finds a concept by words in its prose, not only its title', () => {
    const hits = filterTerms(terms, { ...noFilters, query: 'every client to re-send' });
    expect(hits.map((term) => term.id)).toContain('retry-storm');
  });

  it('puts title matches ahead of prose matches', () => {
    const hits = filterTerms(terms, { ...noFilters, query: 'retry' });
    const firstProseOnly = hits.findIndex((term) => !term.title.toLowerCase().includes('retry'));
    const lastTitle = hits.map((term) => term.title.toLowerCase().includes('retry')).lastIndexOf(true);
    expect(lastTitle).toBeLessThan(firstProseOnly === -1 ? Infinity : firstProseOnly);
  });

  it('combines category, level and saved filters', () => {
    const saved = ['saga', 'api'];
    const hits = filterTerms(terms, { ...noFilters, category: 'Microservice Infrastructure', savedOnly: true }, saved);
    expect(hits.map((term) => term.id)).toEqual(['saga']);
  });
});

describe('stepping through the list', () => {
  const list = filterTerms(terms, { ...noFilters, category: 'Systems Thinking' });

  it('knows the neighbours of a concept in the list', () => {
    const position = positionIn(list, list[1].id, terms);
    expect(position.index).toBe(1);
    expect(position.previous?.id).toBe(list[0].id);
    expect(position.next?.id).toBe(list[2].id);
    expect(position.total).toBe(list.length);
  });

  it('has no previous at the start and no next at the end', () => {
    expect(positionIn(list, list[0].id, terms).previous).toBeNull();
    expect(positionIn(list, list[list.length - 1].id, terms).next).toBeNull();
  });

  // Opened from a drill or the map, a concept may sit outside the filtered list.
  it('falls back to the whole catalog for a concept the list does not hold', () => {
    const position = positionIn(list, 'api', terms);
    expect(position.index).toBeGreaterThanOrEqual(0);
    expect(position.total).toBe(terms.length);
  });
});
