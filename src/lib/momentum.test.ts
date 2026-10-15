import { describe, expect, it } from 'vitest';
import { answerVerdict, currentRun } from './quiz';

describe('the run of right answers', () => {
  it('counts back from the latest answer', () => {
    expect(currentRun([])).toBe(0);
    expect(currentRun([true, true, true])).toBe(3);
    expect(currentRun([true, false, true, true])).toBe(2);
  });

  it('is broken by the latest miss', () => {
    expect(currentRun([true, true, false])).toBe(0);
  });
});

describe('the verdict after answering', () => {
  // Confidence is part of the grade: only wrong-while-certain earns the
  // confident-miss colour.
  it('reserves the attention tone for a confident miss', () => {
    expect(answerVerdict(false, 'high').tone).toBe('attention');
    expect(answerVerdict(false, 'medium').tone).toBe('bad');
    expect(answerVerdict(false, 'low').tone).toBe('bad');
    expect(answerVerdict(true, 'high').tone).toBe('good');
  });

  it('says something different for every combination that grades differently', () => {
    const texts = (['low', 'medium', 'high'] as const).flatMap((level) => [answerVerdict(true, level).text, answerVerdict(false, level).text]);
    expect(new Set(texts).size).toBeGreaterThanOrEqual(5);
  });
});
