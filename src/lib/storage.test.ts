import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  STORAGE_KEY,
  clearState,
  effectiveStreak,
  emptyState,
  exportState,
  importState,
  isoDay,
  loadState,
  registerStudyDay,
  reviewsToday,
  saveState,
} from './storage';

const DAY = 86_400_000;
const NOON = new Date(2026, 8, 3, 12, 0, 0).getTime();

beforeEach(() => {
  // Unstub first: a stubbed localStorage from a prior test would break clear().
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('persistence', () => {
  it('returns a blank state when nothing is stored', () => {
    expect(loadState()).toEqual(emptyState());
  });

  it('round-trips a saved state', () => {
    const state = { ...emptyState(), streak: 4, dailyGoal: 20, bookmarks: ['api'] };
    expect(saveState(state)).toBe(true);
    expect(loadState()).toEqual(state);
  });

  it('ignores corrupt stored data instead of throwing', () => {
    localStorage.setItem(STORAGE_KEY, 'not json at all');
    expect(loadState()).toEqual(emptyState());
  });

  it('ignores a state written by a future version', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 99, streak: 12 }));
    expect(loadState()).toEqual(emptyState());
  });

  it('backfills fields missing from an older payload', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, records: {}, streak: 2 }));
    const loaded = loadState();
    expect(loaded.streak).toBe(2);
    expect(loaded.dailyGoal).toBe(emptyState().dailyGoal);
    expect(loaded.bookmarks).toEqual([]);
  });

  it('degrades to a no-op when storage throws', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
      removeItem: () => { throw new Error('blocked'); },
    });
    expect(() => loadState()).not.toThrow();
    expect(loadState()).toEqual(emptyState());
    expect(saveState(emptyState())).toBe(false);
  });

  it('clears stored state', () => {
    saveState({ ...emptyState(), streak: 3 });
    clearState();
    expect(loadState()).toEqual(emptyState());
  });
});

describe('export and import', () => {
  it('round-trips through the export format', () => {
    const state = { ...emptyState(), streak: 7, bookmarks: ['api', 'rag'] };
    const imported = importState(exportState(state));
    expect(imported).toEqual(state);
  });

  it('rejects data that is not a study state', () => {
    expect(importState('{}')).toBeNull();
    expect(importState('garbage')).toBeNull();
    expect(importState(JSON.stringify({ version: 1 }))).toBeNull();
    expect(importState(JSON.stringify({ version: 2, records: {} }))).toBeNull();
  });
});

describe('streaks', () => {
  it('starts a streak on the first study day', () => {
    const state = registerStudyDay(emptyState(), NOON);
    expect(state.streak).toBe(1);
    expect(state.lastStudiedOn).toBe(isoDay(NOON));
    expect(reviewsToday(state, NOON)).toBe(1);
  });

  it('counts multiple reviews in one day without inflating the streak', () => {
    let state = registerStudyDay(emptyState(), NOON);
    state = registerStudyDay(state, NOON + 1000);
    state = registerStudyDay(state, NOON + 2000);
    expect(state.streak).toBe(1);
    expect(reviewsToday(state, NOON)).toBe(3);
  });

  it('extends across consecutive days', () => {
    let state = registerStudyDay(emptyState(), NOON);
    state = registerStudyDay(state, NOON + DAY);
    state = registerStudyDay(state, NOON + 2 * DAY);
    expect(state.streak).toBe(3);
    expect(state.longestStreak).toBe(3);
  });

  it('resets after a skipped day but remembers the best run', () => {
    let state = registerStudyDay(emptyState(), NOON);
    state = registerStudyDay(state, NOON + DAY);
    state = registerStudyDay(state, NOON + 3 * DAY);
    expect(state.streak).toBe(1);
    expect(state.longestStreak).toBe(2);
  });

  it('reports a stale streak as broken without rewriting stored state', () => {
    const state = registerStudyDay(emptyState(), NOON);
    expect(effectiveStreak(state, NOON)).toBe(1);
    expect(effectiveStreak(state, NOON + DAY)).toBe(1);
    expect(effectiveStreak(state, NOON + 3 * DAY)).toBe(0);
    expect(state.streak).toBe(1);
  });

  it('handles a month boundary', () => {
    const lastOfMonth = new Date(2026, 8, 30, 12).getTime();
    let state = registerStudyDay(emptyState(), lastOfMonth);
    state = registerStudyDay(state, new Date(2026, 9, 1, 12).getTime());
    expect(state.streak).toBe(2);
  });
});
