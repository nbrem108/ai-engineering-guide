import { describe, expect, it } from 'vitest';
import { categories, terms } from '../data/terms';
import { buildChallengeDrill, decodeChallenge, encodeChallenge, newChallenge, type Challenge } from './challenge';
import { buildDrill, quizModes, quizModeToken } from './quiz';
import { createRecord, review } from './srs';

const sample: Challenge = { seed: 123456, modes: ['definition', 'ranking'], category: 'Version Control', length: 10 };

describe('mode tokens', () => {
  it('gives every mode its own character', () => {
    const tokens = quizModes.map((mode) => quizModeToken[mode]);
    expect(new Set(tokens).size).toBe(quizModes.length);
    for (const token of tokens) expect(token).toHaveLength(1);
  });
});

describe('encoding', () => {
  it('round-trips a challenge', () => {
    expect(decodeChallenge(encodeChallenge(sample), categories)).toEqual(sample);
  });

  it('round-trips the whole catalog', () => {
    const all: Challenge = { ...sample, category: null, modes: [...quizModes] };
    expect(decodeChallenge(encodeChallenge(all), categories)).toEqual(all);
  });

  it('produces something a person can actually retype', () => {
    const code = encodeChallenge(sample);
    expect(code).toMatch(/^[0-9A-Z-]+$/);
    expect(code.length).toBeLessThan(40);
  });

  it('is case-insensitive and tolerates surrounding whitespace', () => {
    const code = encodeChallenge(sample);
    expect(decodeChallenge(`  ${code.toLowerCase()} `, categories)).toEqual(sample);
  });

  it('rejects anything that is not a code', () => {
    for (const junk of ['', 'hello', 'FG1-1-2', 'XX1-1-D-0-A', 'FG1-!!-D-0-A', 'FG1-1--0-A']) {
      expect(decodeChallenge(junk, categories), junk).toBeNull();
    }
  });

  it('rejects a length outside what the drill can build', () => {
    expect(decodeChallenge(encodeChallenge({ ...sample, length: 500 }), categories)).toBeNull();
    expect(decodeChallenge(encodeChallenge({ ...sample, length: 1 }), categories)).toBeNull();
  });

  // A code from a newer build may name a mode this one has never heard of.
  it('drops an unknown mode rather than refusing the code', () => {
    const decoded = decodeChallenge('FG1-1Z-DZ-0-A', categories);
    expect(decoded?.modes).toEqual(['definition']);
  });

  it('falls back to the whole catalog when a category no longer exists', () => {
    const decoded = decodeChallenge(encodeChallenge({ ...sample, category: 'Category That Was Renamed' }), categories);
    expect(decoded?.category).toBeNull();
  });

  it('mints a different challenge each time', () => {
    const a = newChallenge(['definition'], null, 10, 1000);
    const b = newChallenge(['definition'], null, 10, 1000);
    expect(a.seed).not.toBe(b.seed);
  });
});

describe('the drill a code produces', () => {
  it('is identical for two people with the same code', () => {
    const code = encodeChallenge(sample);
    const first = buildChallengeDrill(decodeChallenge(code, categories)!, terms);
    const second = buildChallengeDrill(decodeChallenge(code, categories)!, terms);
    expect(first.map((question) => question.id)).toEqual(second.map((question) => question.id));
    expect(first.length).toBe(sample.length);
  });

  // Selection is normally weighted by review history, which would hand two
  // people with the same code two different drills.
  it('ignores whose browser it is running in', () => {
    const records: Record<string, ReturnType<typeof createRecord>> = {};
    for (const term of terms.slice(0, 50)) {
      let record = createRecord(term.id);
      for (let i = 0; i < 6; i += 1) record = review(record, 5);
      records[term.id] = record;
    }
    const challenge = { ...sample, category: null };
    const mine = buildChallengeDrill(challenge, terms);
    const theirs = buildChallengeDrill(challenge, terms, records);
    expect(mine.map((question) => question.id)).toEqual(theirs.map((question) => question.id));
  });

  it('honours the category a code names', () => {
    const questions = buildChallengeDrill(sample, terms);
    for (const question of questions) expect(question.term.category).toBe('Version Control');
  });

  it('matches a plain drill built from the same seed and settings', () => {
    const challenge = { ...sample, category: null };
    const direct = buildDrill({ terms, count: challenge.length, modes: challenge.modes, seed: challenge.seed });
    expect(buildChallengeDrill(challenge, terms).map((q) => q.id)).toEqual(direct.map((q) => q.id));
  });
});
