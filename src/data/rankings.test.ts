import { describe, expect, it } from 'vitest';
import { rankingSets, rankingsFor } from './rankings';
import { termById } from './terms';

describe('ranking sets', () => {
  it('anchors every set to a real concept', () => {
    for (const set of rankingSets) expect(termById.has(set.termId), set.id).toBe(true);
  });

  it('keeps set ids unique', () => {
    const ids = rankingSets.map((set) => set.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every set enough items to be worth ordering', () => {
    for (const set of rankingSets) {
      expect(set.items.length, set.id).toBeGreaterThanOrEqual(4);
      expect(new Set(set.items.map((item) => item.label)).size, set.id).toBe(set.items.length);
    }
  });

  // Ordering is only gradeable if the prompt says which end comes first.
  it('states the direction in the prompt', () => {
    for (const set of rankingSets) {
      expect(set.prompt.trim(), set.id).not.toBe('');
      expect(set.prompt.toLowerCase(), set.id).toMatch(/first|order|rank/);
    }
  });

  it('explains every position, since the note is the whole payoff', () => {
    for (const set of rankingSets) {
      for (const item of set.items) {
        expect(item.label.trim(), set.id).not.toBe('');
        expect(item.note.trim().length, `${set.id}: ${item.label}`).toBeGreaterThan(15);
      }
    }
  });

  it('spans more than one kind of scale', () => {
    expect(rankingSets.length).toBeGreaterThanOrEqual(45);
    const anchors = new Set(rankingSets.map((set) => termById.get(set.termId)?.category));
    expect(anchors.size).toBeGreaterThanOrEqual(16);
  });

  it('indexes by term', () => {
    const [first] = rankingSets;
    expect(rankingsFor(first.termId)).toContain(first);
    expect(rankingsFor('not-a-term')).toEqual([]);
  });
});
