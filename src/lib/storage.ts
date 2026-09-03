import { emptyCalibration, normaliseCalibration, tallyAnswer, type CalibrationTally } from './calibration';
import type { ReviewRecord } from './srs';
import type { Confidence } from './types';

/**
 * Versioned local persistence.
 *
 * Everything is kept in localStorage on purpose: no account, no server, no
 * sync. If storage is unavailable (private mode, blocked cookies, SSR) every
 * function degrades to an in-memory no-op rather than throwing.
 */

export const STORAGE_KEY = 'aefg.study.v1';

export type StudyState = {
  version: 1;
  records: Record<string, ReviewRecord>;
  /** ISO yyyy-mm-dd -> reviews completed that day. */
  history: Record<string, number>;
  streak: number;
  longestStreak: number;
  lastStudiedOn: string | null;
  dailyGoal: number;
  bookmarks: string[];
  /** How often each stated confidence level actually turned out to be right. */
  calibration: CalibrationTally;
};

export function emptyState(): StudyState {
  return {
    version: 1,
    records: {},
    history: {},
    streak: 0,
    longestStreak: 0,
    lastStudiedOn: null,
    dailyGoal: 15,
    bookmarks: [],
    calibration: emptyCalibration(),
  };
}

/** Fold one graded answer into the running calibration tally. */
export function registerConfidence(state: StudyState, confidence: Confidence, correct: boolean): StudyState {
  return { ...state, calibration: tallyAnswer(state.calibration, confidence, correct) };
}

export function isoDay(at: number = Date.now()): string {
  const date = new Date(at);
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function previousDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  const previous = new Date(year, month - 1, date - 1);
  return isoDay(previous.getTime());
}

/** Record a completed review and roll the streak forward. */
export function registerStudyDay(state: StudyState, at: number = Date.now()): StudyState {
  const today = isoDay(at);
  if (state.lastStudiedOn === today) {
    return { ...state, history: { ...state.history, [today]: (state.history[today] ?? 0) + 1 } };
  }
  const continued = state.lastStudiedOn === previousDay(today);
  const streak = continued ? state.streak + 1 : 1;
  return {
    ...state,
    history: { ...state.history, [today]: (state.history[today] ?? 0) + 1 },
    streak,
    longestStreak: Math.max(state.longestStreak, streak),
    lastStudiedOn: today,
  };
}

/** A streak is stale once a day has been skipped entirely. */
export function effectiveStreak(state: StudyState, at: number = Date.now()): number {
  const today = isoDay(at);
  if (!state.lastStudiedOn) return 0;
  if (state.lastStudiedOn === today || state.lastStudiedOn === previousDay(today)) return state.streak;
  return 0;
}

export function reviewsToday(state: StudyState, at: number = Date.now()): number {
  return state.history[isoDay(at)] ?? 0;
}

function safeStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const probe = '__aefg_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

export function loadState(): StudyState {
  const store = safeStorage();
  if (!store) return emptyState();
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<StudyState>;
    if (parsed?.version !== 1) return emptyState();
    return { ...emptyState(), ...parsed, calibration: normaliseCalibration(parsed.calibration) };
  } catch {
    return emptyState();
  }
}

export function saveState(state: StudyState): boolean {
  const store = safeStorage();
  if (!store) return false;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearState(): void {
  safeStorage()?.removeItem(STORAGE_KEY);
}

export function exportState(state: StudyState): string {
  return JSON.stringify(state, null, 2);
}

/** Import a previously exported blob, rejecting anything that is not our shape. */
export function importState(raw: string): StudyState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<StudyState>;
    if (parsed?.version !== 1 || typeof parsed.records !== 'object' || parsed.records === null) return null;
    return { ...emptyState(), ...parsed, calibration: normaliseCalibration(parsed.calibration) };
  } catch {
    return null;
  }
}
