import type { Confidence } from './types';
import { confidenceOrder } from './types';

/**
 * Calibration: how well a stated confidence predicts being right.
 *
 * The app already asks for confidence on every answer and feeds it to the
 * scheduler. This module is the other half — reading it back to the learner.
 * Knowing a concept and knowing whether you know it are different skills, and
 * the second one is the one that decides whether you speak up in a meeting.
 *
 * Nothing here is derived from `ReviewRecord`: a record keeps only the *latest*
 * state of a term, so it cannot answer "how often is 'certain' actually right".
 * That needs a running tally, which is what `CalibrationTally` is.
 */

/** Running per-confidence tally. Monotonic; never reset by a term being relearned. */
export type CalibrationTally = Record<Confidence, { answered: number; correct: number }>;

export function emptyCalibration(): CalibrationTally {
  return {
    low: { answered: 0, correct: 0 },
    medium: { answered: 0, correct: 0 },
    high: { answered: 0, correct: 0 },
  };
}

/**
 * What each confidence level claims, as a probability.
 *
 * "Guessing" is pinned at 0.25 rather than 0 because a four-option question
 * hands you that much for free — a learner who guesses and is right a quarter
 * of the time is perfectly calibrated, not lucky.
 */
export const claimedAccuracy: Record<Confidence, number> = {
  low: 0.25,
  medium: 0.6,
  high: 0.95,
};

/** Below this, a level's accuracy is noise and we say so rather than plotting it. */
export const MIN_SAMPLE = 8;

export function tallyAnswer(tally: CalibrationTally, confidence: Confidence, correct: boolean): CalibrationTally {
  const current = tally[confidence] ?? { answered: 0, correct: 0 };
  return {
    ...tally,
    [confidence]: { answered: current.answered + 1, correct: current.correct + (correct ? 1 : 0) },
  };
}

/** Repair a tally read back from storage, so a hand-edited export cannot throw. */
export function normaliseCalibration(value: unknown): CalibrationTally {
  const base = emptyCalibration();
  if (!value || typeof value !== 'object') return base;
  for (const level of confidenceOrder) {
    const row = (value as Record<string, unknown>)[level];
    if (!row || typeof row !== 'object') continue;
    const answered = Number((row as Record<string, unknown>).answered);
    const correct = Number((row as Record<string, unknown>).correct);
    if (!Number.isFinite(answered) || !Number.isFinite(correct)) continue;
    const safeAnswered = Math.max(0, Math.floor(answered));
    base[level] = { answered: safeAnswered, correct: Math.max(0, Math.min(safeAnswered, Math.floor(correct))) };
  }
  return base;
}

export type CalibrationRow = {
  level: Confidence;
  answered: number;
  correct: number;
  /** How often this level was actually right, or null below the sample floor. */
  accuracy: number | null;
  claimed: number;
  /** Positive = overconfident at this level, negative = underconfident. */
  gap: number | null;
  enough: boolean;
};

export function calibrationRows(tally: CalibrationTally): CalibrationRow[] {
  return confidenceOrder.map((level) => {
    const { answered, correct } = tally[level] ?? { answered: 0, correct: 0 };
    const enough = answered >= MIN_SAMPLE;
    const accuracy = answered === 0 ? null : correct / answered;
    return {
      level,
      answered,
      correct,
      accuracy: enough ? accuracy : null,
      claimed: claimedAccuracy[level],
      gap: enough && accuracy !== null ? claimedAccuracy[level] - accuracy : null,
      enough,
    };
  });
}

export function totalAnswered(tally: CalibrationTally): number {
  return confidenceOrder.reduce((sum, level) => sum + (tally[level]?.answered ?? 0), 0);
}

/**
 * Brier score over the stated confidences: mean squared error between what the
 * learner claimed and what happened. 0 is perfect, 0.25 is a coin flip, and
 * anything above that means the confidence signal is worse than useless.
 * Computed from the tallies rather than an answer log, which is why it needs
 * no per-answer history.
 */
export function brierScore(tally: CalibrationTally): number | null {
  const total = totalAnswered(tally);
  if (total === 0) return null;
  let sum = 0;
  for (const level of confidenceOrder) {
    const { answered, correct } = tally[level] ?? { answered: 0, correct: 0 };
    const claimed = claimedAccuracy[level];
    sum += correct * (1 - claimed) ** 2 + (answered - correct) * claimed ** 2;
  }
  return sum / total;
}

export type CalibrationVerdict = {
  headline: string;
  detail: string;
  tone: 'good' | 'over' | 'under' | 'unknown';
};

/**
 * The one sentence worth reading. Overconfidence is called out ahead of
 * underconfidence because it is the failure that costs you in the field.
 */
export function calibrationVerdict(tally: CalibrationTally): CalibrationVerdict {
  const rows = calibrationRows(tally).filter((row) => row.enough && row.gap !== null);
  if (rows.length === 0) {
    return {
      headline: 'Not enough answers yet',
      detail: `Answer at least ${MIN_SAMPLE} questions at a confidence level and this starts reporting how often that level is actually right.`,
      tone: 'unknown',
    };
  }

  const certain = rows.find((row) => row.level === 'high');
  const worst = rows.reduce((a, b) => (Math.abs(b.gap as number) > Math.abs(a.gap as number) ? b : a));

  if (certain && (certain.gap as number) > 0.1) {
    return {
      headline: `When you say "Certain" you are right ${percent(certain.accuracy)} of the time`,
      detail:
        'You claim more than you know. That gap is exactly where a confident wrong answer in a real conversation comes from — slow down before locking in "Certain".',
      tone: 'over',
    };
  }

  if ((worst.gap as number) < -0.15) {
    return {
      headline: `You are right ${percent(worst.accuracy)} of the time when you say "${worst.level === 'low' ? 'Guessing' : 'Fairly sure'}"`,
      detail:
        'You know more than you are claiming. Underclaiming keeps concepts churning in the review queue long after you have them, and it keeps you quiet when you could be right.',
      tone: 'under',
    };
  }

  return {
    headline: 'Your confidence tracks your accuracy',
    detail:
      'What you claim and what you deliver line up. That is the harder half of knowing something, and it means your own sense of "I am not sure" can be trusted.',
    tone: 'good',
  };
}

function percent(value: number | null): string {
  return value === null ? '—' : `${Math.round(value * 100)}%`;
}
