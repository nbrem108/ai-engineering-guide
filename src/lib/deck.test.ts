import { describe, expect, it } from 'vitest';
import { deckCards } from '../data/cards';
import { terms } from '../data/terms';
import { buildDeck, cardTermIds, decayedConcepts, gradeOf, outcomesFor, swipeCopy, type SwipeAction } from './deck';
import { createRecord, review, type ReviewRecord } from './srs';

const actions: SwipeAction[] = ['know', 'teach', 'apply', 'later'];

function known(termId: string): ReviewRecord {
  let record = createRecord(termId);
  for (let i = 0; i < 8; i += 1) record = review(record, 5);
  return record;
}

describe('what a swipe means', () => {
  // Skipping is navigation. If it wrote a record, a learner could build
  // mastery by flicking through the deck without reading anything.
  it('records nothing at all for a skip', () => {
    expect(gradeOf('later')).toBeNull();
  });

  it('records a pass for knowing it, and a miss for not', () => {
    expect(gradeOf('know')).toMatchObject({ correct: true });
    expect(gradeOf('apply')).toMatchObject({ correct: true });
    expect(gradeOf('teach')).toMatchObject({ correct: false });
  });

  // An asserted "I know this" is worth less than a demonstrated answer, and
  // must not be graded as certainty.
  it('never treats a self-reported pass as certain', () => {
    expect(gradeOf('know')!.confidence).not.toBe('high');
  });

  // Wrong-while-certain is the state the scheduler punishes hardest. Somebody
  // who says up front that they do not know it has not made that mistake.
  it('does not treat admitting ignorance as a confident miss', () => {
    expect(gradeOf('teach')).toEqual({ correct: false, confidence: 'low' });
  });

  it('brings a concept back sooner when practice is asked for than when it is known', () => {
    const knowGrade = gradeOf('know')!;
    const applyGrade = gradeOf('apply')!;
    const after = (grade: typeof knowGrade) =>
      review(createRecord('x'), grade.confidence === 'high' ? 5 : grade.confidence === 'medium' ? 4 : 3).ease;
    expect(after(applyGrade)).toBeLessThan(after(knowGrade));
  });

  it('has copy and a direction for every gesture', () => {
    for (const action of actions) {
      expect(swipeCopy[action].label.trim()).not.toBe('');
      expect(swipeCopy[action].hint.trim().length).toBeGreaterThan(10);
      expect(swipeCopy[action].direction.trim()).not.toBe('');
    }
    expect(new Set(actions.map((action) => swipeCopy[action].direction)).size).toBe(actions.length);
  });
});

describe('building a deck', () => {
  it('returns the number of cards asked for', () => {
    expect(buildDeck({ records: {}, count: 12, seed: 'a' })).toHaveLength(12);
  });

  it('is reproducible for a seed and different across seeds', () => {
    const a = buildDeck({ records: {}, count: 10, seed: 'monday' }).map((entry) => entry.id);
    const b = buildDeck({ records: {}, count: 10, seed: 'monday' }).map((entry) => entry.id);
    const c = buildDeck({ records: {}, count: 10, seed: 'tuesday' }).map((entry) => entry.id);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('never repeats a card inside one deck', () => {
    const ids = buildDeck({ records: {}, count: 16, seed: 'dupes' }).map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // A deck of definitions is the shallow flashcard app the brief rules out.
  it('always mixes in cards that ask for a decision', () => {
    for (let i = 0; i < 10; i += 1) {
      const deck = buildDeck({ records: {}, count: 12, seed: `mix-${i}` });
      expect(deck.some((entry) => entry.kind === 'judgement')).toBe(true);
      expect(deck.some((entry) => entry.kind === 'concept')).toBe(true);
    }
  });

  it('can be asked for decisions only', () => {
    const deck = buildDeck({ records: {}, count: 8, seed: 'judge', judgementOnly: true });
    expect(deck.length).toBeGreaterThan(0);
    expect(deck.every((entry) => entry.kind === 'judgement')).toBe(true);
  });

  it('keeps the ship decisions in a fixed order, so the checklist is learnable', () => {
    for (let i = 0; i < 6; i += 1) {
      for (const entry of buildDeck({ records: {}, count: 16, seed: `ship-${i}`, judgementOnly: true })) {
        if (entry.kind !== 'judgement' || entry.card.kind !== 'ship') continue;
        expect(entry.options).toEqual(entry.card.options);
      }
    }
  });

  it('shuffles the options on cards where order carries no meaning', () => {
    const orders = new Set<string>();
    for (let i = 0; i < 12; i += 1) {
      for (const entry of buildDeck({ records: {}, count: 20, seed: `opt-${i}`, judgementOnly: true })) {
        if (entry.kind !== 'judgement' || entry.card.kind !== 'debug') continue;
        orders.add(`${entry.card.id}:${entry.options.join('|')}`);
      }
    }
    const perCard = new Map<string, number>();
    for (const key of orders) {
      const id = key.split(':')[0];
      perCard.set(id, (perCard.get(id) ?? 0) + 1);
    }
    expect(Math.max(...perCard.values())).toBeGreaterThan(1);
  });

  it('weights the deck toward concepts the learner is weak on', () => {
    const weakIds = terms.slice(0, 15).map((term) => term.id);
    const records: Record<string, ReviewRecord> = {};
    for (const term of terms) {
      records[term.id] = weakIds.includes(term.id) ? review(createRecord(term.id), 0) : known(term.id);
    }
    let weakHits = 0;
    let total = 0;
    for (let i = 0; i < 25; i += 1) {
      for (const entry of buildDeck({ records, count: 10, seed: `weak-${i}` })) {
        if (entry.kind !== 'concept') continue;
        total += 1;
        if (weakIds.includes(entry.term.id)) weakHits += 1;
      }
    }
    expect(total).toBeGreaterThan(0);
    expect(weakHits / total).toBeGreaterThan(0.25);
  });

  it('can be narrowed to a set of concepts', () => {
    const wanted = new Set(['rag', 'eval', 'hallucination', 'provenance']);
    for (const entry of buildDeck({ records: {}, count: 10, seed: 'narrow', termIds: wanted })) {
      const ids = entry.kind === 'concept' ? [entry.term.id] : entry.card.termIds;
      expect(ids.some((id) => wanted.has(id)), entry.id).toBe(true);
    }
  });

  it('resolves every judgement card to real concepts and a real answer', () => {
    for (const entry of buildDeck({ records: {}, count: 20, seed: 'resolve', judgementOnly: true })) {
      if (entry.kind !== 'judgement') continue;
      expect(entry.terms.length).toBe(entry.card.termIds.length);
      expect(entry.options).toContain(entry.card.answer);
    }
  });
});

describe('outcomes', () => {
  it('moves the concept behind a concept card', () => {
    const [entry] = buildDeck({ records: {}, count: 1, seed: 'c' });
    expect(outcomesFor(entry, true)).toEqual(
      entry.kind === 'concept'
        ? [{ termId: entry.term.id, correct: true }]
        : entry.card.termIds.map((termId) => ({ termId, correct: true })),
    );
  });

  // A ship card is wrong precisely because you missed one of several things,
  // so every concept it names has to move.
  it('moves every concept a judgement card names', () => {
    const card = deckCards.find((item) => item.termIds.length > 2)!;
    const entry = buildDeck({ records: {}, count: 20, seed: 'multi', judgementOnly: true }).find(
      (item) => item.kind === 'judgement' && item.card.id === card.id,
    );
    expect(entry).toBeDefined();
    const outcomes = outcomesFor(entry!, false);
    expect(outcomes).toHaveLength(card.termIds.length);
    expect(outcomes.every((outcome) => !outcome.correct)).toBe(true);
  });

  it('reaches a meaningful slice of the catalog', () => {
    expect(cardTermIds.size).toBeGreaterThanOrEqual(40);
  });
});

describe('knowledge decay', () => {
  it('finds nothing to rescue on an empty record', () => {
    expect(decayedConcepts({})).toEqual([]);
  });

  // The review deck rescues what you knew and are losing. Something you have
  // never opened is not decay, it is a gap, and it belongs in a normal deck.
  it('ignores concepts that were never answered correctly', () => {
    const records: Record<string, ReviewRecord> = {
      rag: createRecord('rag'),
      // Seen and missed, never once right: that is a gap, not decay.
      eval: review(createRecord('eval'), 0),
    };
    expect(decayedConcepts(records)).toEqual([]);
  });

  it('ignores a concept that is still holding', () => {
    expect(decayedConcepts({ rag: known('rag') })).toEqual([]);
  });

  it('surfaces overdue concepts, furthest past due first', () => {
    const now = Date.now();
    const records: Record<string, ReviewRecord> = {
      rag: { ...known('rag'), dueAt: now - 400 * 86_400_000 },
      eval: { ...known('eval'), dueAt: now - 90 * 86_400_000 },
      agent: known('agent'),
    };
    const decayed = decayedConcepts(records, 20, now);
    const ids = decayed.map((item) => item.term.id);
    expect(ids).toEqual(['rag', 'eval']);
    for (let i = 1; i < decayed.length; i += 1) {
      expect(decayed[i].staleness).toBeLessThanOrEqual(decayed[i - 1].staleness);
    }
  });

  // A weekly concept two months late has decayed further than a yearly one two
  // months late, even though both are sixty days overdue.
  it('ranks by how far past due relative to the concept\'s own interval', () => {
    const now = Date.now();
    const records: Record<string, ReviewRecord> = {
      rag: { ...known('rag'), intervalDays: 7, dueAt: now - 60 * 86_400_000 },
      eval: { ...known('eval'), intervalDays: 365, dueAt: now - 60 * 86_400_000 },
    };
    expect(decayedConcepts(records, 20, now).map((item) => item.term.id)).toEqual(['rag', 'eval']);
  });

  it('honours the limit', () => {
    const now = Date.now();
    const records: Record<string, ReviewRecord> = {};
    for (const term of terms.slice(0, 60)) records[term.id] = { ...known(term.id), dueAt: now - 400 * 86_400_000 };
    expect(decayedConcepts(records, 5, now)).toHaveLength(5);
  });
});
