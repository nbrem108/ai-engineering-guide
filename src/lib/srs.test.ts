import { describe, expect, it } from 'vitest';
import { DAY_MS, DEFAULT_EASE, MIN_EASE, bandOf, createRecord, gradeFor, isDue, masteryOf, review, urgencyOf } from './srs';

const NOW = 1_756_000_000_000;

describe('gradeFor', () => {
  it('separates lucky guesses from confident knowledge', () => {
    expect(gradeFor(true, 'high')).toBe(5);
    expect(gradeFor(true, 'medium')).toBe(4);
    expect(gradeFor(true, 'low')).toBe(3);
  });

  it('grades a confident miss worst of all', () => {
    expect(gradeFor(false, 'high')).toBe(0);
    expect(gradeFor(false, 'medium')).toBe(1);
    expect(gradeFor(false, 'low')).toBe(2);
    expect(gradeFor(false, 'high')).toBeLessThan(gradeFor(false, 'low'));
  });
});

describe('review scheduling', () => {
  it('starts a new term due immediately', () => {
    const record = createRecord('api', NOW);
    expect(isDue(record, NOW)).toBe(true);
    expect(record.ease).toBe(DEFAULT_EASE);
  });

  it('expands the interval over successive confident passes', () => {
    let record = createRecord('api', NOW);
    const intervals: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      record = review(record, 5, NOW);
      intervals.push(record.intervalDays);
    }
    expect(intervals[0]).toBe(1);
    expect(intervals[1]).toBe(3);
    for (let i = 2; i < intervals.length; i += 1) {
      expect(intervals[i]).toBeGreaterThan(intervals[i - 1]);
    }
  });

  it('caps the interval at a year', () => {
    let record = createRecord('api', NOW);
    for (let i = 0; i < 40; i += 1) record = review(record, 5, NOW);
    expect(record.intervalDays).toBeLessThanOrEqual(365);
  });

  it('resets a confident miss to immediate review and flags a misconception', () => {
    let record = createRecord('api', NOW);
    record = review(record, 5, NOW);
    record = review(record, 5, NOW);
    expect(record.reps).toBe(2);

    record = review(record, 0, NOW);
    expect(record.reps).toBe(0);
    expect(record.intervalDays).toBe(0);
    expect(record.misconception).toBe(true);
    expect(isDue(record, NOW)).toBe(true);
    expect(record.lapses).toBe(1);
  });

  it('treats an unsure miss more gently than a confident one', () => {
    const base = review(createRecord('api', NOW), 5, NOW);
    const confidentMiss = review(base, 0, NOW);
    const unsureMiss = review(base, 2, NOW);
    expect(unsureMiss.intervalDays).toBeGreaterThan(confidentMiss.intervalDays);
    expect(unsureMiss.misconception).toBe(false);
  });

  it('never drops ease below the floor', () => {
    let record = createRecord('api', NOW);
    for (let i = 0; i < 30; i += 1) record = review(record, 0, NOW);
    expect(record.ease).toBeGreaterThanOrEqual(MIN_EASE);
  });

  it('clears the misconception flag once answered correctly again', () => {
    let record = review(createRecord('api', NOW), 0, NOW);
    expect(record.misconception).toBe(true);
    record = review(record, 4, NOW);
    expect(record.misconception).toBe(false);
  });

  it('tracks seen and correct counts', () => {
    let record = createRecord('api', NOW);
    record = review(record, 5, NOW);
    record = review(record, 1, NOW);
    record = review(record, 4, NOW);
    expect(record.seen).toBe(3);
    expect(record.correct).toBe(2);
  });
});

describe('mastery', () => {
  it('reports zero for an unseen term', () => {
    expect(masteryOf(undefined)).toBe(0);
    expect(masteryOf(createRecord('api', NOW))).toBe(0);
    expect(bandOf(undefined)).toBe('unseen');
  });

  it('climbs with repeated confident success', () => {
    let record = createRecord('api', NOW);
    const first = review(record, 5, NOW);
    record = first;
    for (let i = 0; i < 6; i += 1) record = review(record, 5, NOW);
    expect(masteryOf(record, NOW)).toBeGreaterThan(masteryOf(first, NOW));
    expect(bandOf(record, NOW)).toBe('mastered');
  });

  it('halves mastery for a confident misconception', () => {
    let record = createRecord('api', NOW);
    for (let i = 0; i < 6; i += 1) record = review(record, 5, NOW);
    const strong = masteryOf(record, NOW);
    const broken = review(record, 0, NOW);
    expect(masteryOf(broken, NOW)).toBeLessThan(strong);
    expect(bandOf(broken, NOW)).toBe('shaky');
  });

  it('fades once a term is long overdue instead of staying mastered forever', () => {
    let record = createRecord('api', NOW);
    for (let i = 0; i < 6; i += 1) record = review(record, 5, NOW);
    const fresh = masteryOf(record, NOW);
    const late = masteryOf(record, record.dueAt + record.intervalDays * 3 * DAY_MS);
    expect(late).toBeLessThan(fresh);
    expect(masteryOf(record, record.dueAt)).toBe(fresh);
  });
});

describe('urgency', () => {
  it('ranks unseen terms above well-known ones', () => {
    let known = createRecord('api', NOW);
    for (let i = 0; i < 6; i += 1) known = review(known, 5, NOW);
    expect(urgencyOf(undefined, NOW)).toBeGreaterThan(urgencyOf(known, NOW));
  });

  it('ranks a misconception above an unseen term', () => {
    const broken = review(createRecord('api', NOW), 0, NOW);
    expect(urgencyOf(broken, NOW)).toBeGreaterThan(urgencyOf(undefined, NOW));
  });

  it('grows as a term becomes more overdue', () => {
    let record = createRecord('api', NOW);
    for (let i = 0; i < 3; i += 1) record = review(record, 5, NOW);
    const onTime = urgencyOf(record, record.dueAt);
    const late = urgencyOf(record, record.dueAt + 10 * DAY_MS);
    expect(late).toBeGreaterThan(onTime);
  });

  it('always stays positive so no term is unreachable', () => {
    let record = createRecord('api', NOW);
    for (let i = 0; i < 20; i += 1) record = review(record, 5, NOW);
    expect(urgencyOf(record, NOW)).toBeGreaterThan(0);
  });
});
