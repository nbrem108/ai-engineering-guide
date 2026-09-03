import type { Confidence } from './types';

/**
 * Spaced repetition, SM-2 with a confidence twist.
 *
 * The standard algorithm grades on correctness alone. Here the learner also
 * states how sure they were, which lets us separate two very different
 * outcomes that look identical on a score sheet:
 *
 *   correct + unsure   -> a lucky guess, review soon
 *   wrong   + certain  -> a confident misconception, the most dangerous state,
 *                         so the interval resets hardest
 */

export type Grade = 0 | 1 | 2 | 3 | 4 | 5;

export type ReviewRecord = {
  termId: string;
  /** Consecutive successful reviews. Reset to 0 on a lapse. */
  reps: number;
  /** SM-2 ease factor. Lower means the term keeps being hard for this learner. */
  ease: number;
  intervalDays: number;
  /** Epoch ms when this term is next due. */
  dueAt: number;
  lastReviewedAt: number;
  lapses: number;
  seen: number;
  correct: number;
  /** True when the last miss was made with high confidence. */
  misconception: boolean;
};

export const MIN_EASE = 1.3;
export const DEFAULT_EASE = 2.5;
export const DAY_MS = 86_400_000;

export function createRecord(termId: string, now = Date.now()): ReviewRecord {
  return {
    termId,
    reps: 0,
    ease: DEFAULT_EASE,
    intervalDays: 0,
    dueAt: now,
    lastReviewedAt: 0,
    lapses: 0,
    seen: 0,
    correct: 0,
    misconception: false,
  };
}

/** Map an answer plus a stated confidence onto an SM-2 grade. */
export function gradeFor(correct: boolean, confidence: Confidence): Grade {
  if (correct) {
    if (confidence === 'high') return 5;
    if (confidence === 'medium') return 4;
    return 3;
  }
  if (confidence === 'high') return 0;
  if (confidence === 'medium') return 1;
  return 2;
}

/**
 * Advance a record after one review.
 * Grades below 3 are lapses: reps reset and the term returns almost immediately.
 */
export function review(record: ReviewRecord, grade: Grade, now = Date.now()): ReviewRecord {
  const passed = grade >= 3;
  const ease = clampEase(record.ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));

  let reps: number;
  let intervalDays: number;

  if (!passed) {
    reps = 0;
    // A confident miss comes back this session; an unsure miss gets a day.
    intervalDays = grade === 0 ? 0 : grade === 1 ? 0.02 : 1;
  } else {
    reps = record.reps + 1;
    if (reps === 1) intervalDays = 1;
    else if (reps === 2) intervalDays = 3;
    else intervalDays = Math.round(record.intervalDays * ease * 10) / 10;
    intervalDays = Math.min(intervalDays, 365);
  }

  return {
    ...record,
    reps,
    ease,
    intervalDays,
    dueAt: now + intervalDays * DAY_MS,
    lastReviewedAt: now,
    lapses: record.lapses + (passed ? 0 : 1),
    seen: record.seen + 1,
    correct: record.correct + (grade >= 3 ? 1 : 0),
    misconception: !passed && grade === 0,
  };
}

export function isDue(record: ReviewRecord, now = Date.now()): boolean {
  return record.dueAt <= now;
}

/**
 * 0 = never studied or freshly lapsed, 1 = durably known.
 * Durability credit fades once a term is overdue: two intervals late halves
 * it, so a term "mastered" a year ago and never revisited stops reading as
 * mastered.
 */
export function masteryOf(record: ReviewRecord | undefined, now = Date.now()): number {
  if (!record || record.seen === 0) return 0;
  const accuracy = record.correct / record.seen;
  const overdueDays = Math.max(0, (now - record.dueAt) / DAY_MS);
  const staleness = record.intervalDays > 0 ? Math.min(1, overdueDays / (record.intervalDays * 2)) : 0;
  const durability = Math.min(record.intervalDays / 21, 1) * (1 - 0.5 * staleness);
  const penalty = record.misconception ? 0.5 : 1;
  return Math.max(0, Math.min(1, accuracy * 0.5 + durability * 0.5)) * penalty;
}

export type MasteryBand = 'unseen' | 'shaky' | 'learning' | 'solid' | 'mastered';

export function bandOf(record: ReviewRecord | undefined, now = Date.now()): MasteryBand {
  if (!record || record.seen === 0) return 'unseen';
  if (record.misconception) return 'shaky';
  const mastery = masteryOf(record, now);
  if (mastery < 0.35) return 'shaky';
  if (mastery < 0.6) return 'learning';
  if (mastery < 0.85) return 'solid';
  return 'mastered';
}

/**
 * How badly a term needs practice. Drives weighted drill selection so weak and
 * unseen terms surface first without ever locking strong terms out.
 */
export function urgencyOf(record: ReviewRecord | undefined, now = Date.now()): number {
  if (!record || record.seen === 0) return 3;
  const overdueDays = Math.max(0, (now - record.dueAt) / DAY_MS);
  const weakness = 1 - masteryOf(record, now);
  const misconceptionBoost = record.misconception ? 4 : 0;
  return 0.25 + weakness * 4 + Math.min(overdueDays, 30) * 0.3 + misconceptionBoost;
}

function clampEase(ease: number): number {
  return Math.max(MIN_EASE, Math.min(3.2, Math.round(ease * 100) / 100));
}
