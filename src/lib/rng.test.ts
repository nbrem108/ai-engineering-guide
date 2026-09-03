import { describe, expect, it } from 'vitest';
import { createRng, hashSeed, pick, sample, shuffle, weightedSample } from './rng';

describe('rng', () => {
  it('is deterministic for a given seed', () => {
    const a = Array.from({ length: 5 }, createRng(42));
    const b = Array.from({ length: 5 }, createRng(42));
    expect(a).toEqual(b);
  });

  it('produces different streams for different seeds', () => {
    const a = Array.from({ length: 5 }, createRng(1));
    const b = Array.from({ length: 5 }, createRng(2));
    expect(a).not.toEqual(b);
  });

  it('stays in the unit interval', () => {
    const rng = createRng(7);
    for (let i = 0; i < 500; i += 1) {
      const value = rng();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('hashes distinct strings to distinct seeds', () => {
    expect(hashSeed('2026-09-03')).not.toBe(hashSeed('2026-09-04'));
    expect(hashSeed('abc')).toBe(hashSeed('abc'));
  });

  it('shuffles without mutating or losing items', () => {
    const input = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);
    const out = shuffle(input, createRng(3));
    expect([...out].sort((a, b) => a - b)).toEqual([...input]);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('actually reorders across seeds', () => {
    const input = Array.from({ length: 30 }, (_, i) => i);
    const a = shuffle(input, createRng(1));
    const b = shuffle(input, createRng(2));
    expect(a).not.toEqual(b);
    expect(a).not.toEqual(input);
  });

  it('samples distinct items and caps at pool size', () => {
    const input = [1, 2, 3, 4, 5];
    const out = sample(input, 3, createRng(9));
    expect(out).toHaveLength(3);
    expect(new Set(out).size).toBe(3);
    expect(sample(input, 99, createRng(9))).toHaveLength(5);
  });

  it('picks a member of the array', () => {
    const input = ['a', 'b', 'c'];
    expect(input).toContain(pick(input, createRng(5)));
  });

  it('weights sampling toward heavier items without excluding light ones', () => {
    const items = ['heavy', 'light'];
    const rng = createRng(11);
    let heavyFirst = 0;
    for (let i = 0; i < 200; i += 1) {
      const [first] = weightedSample(items, 1, (item) => (item === 'heavy' ? 20 : 1), rng);
      if (first === 'heavy') heavyFirst += 1;
    }
    expect(heavyFirst).toBeGreaterThan(150);
    expect(heavyFirst).toBeLessThan(200);
  });

  it('returns distinct items when sampling several', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    const out = weightedSample(items, 4, () => 1, createRng(4));
    expect(new Set(out).size).toBe(4);
  });
});
