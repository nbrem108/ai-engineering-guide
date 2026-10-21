import { describe, expect, it } from 'vitest';
import {
  brierScore,
  calibrationRows,
  calibrationVerdict,
  claimedAccuracy,
  emptyCalibration,
  MIN_SAMPLE,
  normaliseCalibration,
  tallyAnswer,
  totalAnswered,
} from './calibration';
import type { Confidence } from './types';

const feed = (level: Confidence, answered: number, correct: number) => {
  let tally = emptyCalibration();
  for (let i = 0; i < answered; i += 1) tally = tallyAnswer(tally, level, i < correct);
  return tally;
};

describe('tallying', () => {
  it('counts answers and hits per level without touching the others', () => {
    const tally = feed('high', 10, 6);
    expect(tally.high).toEqual({ answered: 10, correct: 6 });
    expect(tally.low).toEqual({ answered: 0, correct: 0 });
    expect(totalAnswered(tally)).toBe(10);
  });

  it('is a running total, so relearning a term never erases the history', () => {
    let tally = feed('medium', 5, 5);
    tally = tallyAnswer(tally, 'medium', false);
    expect(tally.medium).toEqual({ answered: 6, correct: 5 });
  });
});

describe('rows', () => {
  it('withholds an accuracy until the sample is big enough to mean anything', () => {
    const thin = calibrationRows(feed('high', MIN_SAMPLE - 1, 0));
    expect(thin.find((row) => row.level === 'high')?.accuracy).toBeNull();
    expect(thin.find((row) => row.level === 'high')?.enough).toBe(false);

    const thick = calibrationRows(feed('high', MIN_SAMPLE, 4));
    expect(thick.find((row) => row.level === 'high')?.accuracy).toBe(0.5);
  });

  it('signs the gap so overconfidence is positive', () => {
    const over = calibrationRows(feed('high', 20, 10)).find((row) => row.level === 'high');
    expect(over?.gap).toBeCloseTo(claimedAccuracy.high - 0.5, 5);
    expect(over?.gap as number).toBeGreaterThan(0);

    const under = calibrationRows(feed('low', 20, 20)).find((row) => row.level === 'low');
    expect(under?.gap as number).toBeLessThan(0);
  });
});

describe('brier score', () => {
  it('is null before anything has been answered', () => {
    expect(brierScore(emptyCalibration())).toBeNull();
  });

  it('rewards a claim that matches the outcome', () => {
    // Always certain and always right is close to perfect.
    const sharp = brierScore(feed('high', 20, 20)) as number;
    // Always certain and half wrong is much worse.
    const blunt = brierScore(feed('high', 20, 10)) as number;
    expect(sharp).toBeLessThan(blunt);
    expect(sharp).toBeCloseTo((1 - claimedAccuracy.high) ** 2, 5);
  });

  it('does not punish an honest guess that lands at chance', () => {
    const honest = brierScore(feed('low', 100, 25)) as number;
    const overclaimed = brierScore(feed('high', 100, 25)) as number;
    expect(honest).toBeLessThan(overclaimed);
  });
});

describe('verdict', () => {
  it('says so plainly when there is not enough data', () => {
    expect(calibrationVerdict(emptyCalibration()).tone).toBe('unknown');
  });

  it('calls out overconfidence ahead of anything else', () => {
    const verdict = calibrationVerdict(feed('high', 40, 20));
    expect(verdict.tone).toBe('over');
    expect(verdict.headline).toContain('50%');
  });

  it('calls out underclaiming', () => {
    expect(calibrationVerdict(feed('low', 40, 36)).tone).toBe('under');
  });

  it('confirms a learner whose claims track reality', () => {
    expect(calibrationVerdict(feed('high', 40, 38)).tone).toBe('good');
  });
});

describe('normalizing untrusted input', () => {
  it('survives junk from a hand-edited export', () => {
    expect(normaliseCalibration(undefined)).toEqual(emptyCalibration());
    expect(normaliseCalibration('nope')).toEqual(emptyCalibration());
    expect(normaliseCalibration({ high: { answered: 'x', correct: 2 } })).toEqual(emptyCalibration());
  });

  it('never lets correct exceed answered, or either go negative', () => {
    const repaired = normaliseCalibration({ high: { answered: 5, correct: 900 }, low: { answered: -3, correct: -3 } });
    expect(repaired.high).toEqual({ answered: 5, correct: 5 });
    expect(repaired.low).toEqual({ answered: 0, correct: 0 });
  });
});
