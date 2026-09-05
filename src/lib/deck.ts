import { deckCards, type DeckCard } from '../data/cards';
import { termById, terms } from '../data/terms';
import type { Term } from '../data/types';
import { createRng, hashSeed, shuffle, weightedSample, type Rng } from './rng';
import { masteryOf, urgencyOf, type ReviewRecord } from './srs';
import type { Confidence } from './types';

/**
 * The swipe deck.
 *
 * Two kinds of card, because they are answered with different honesty:
 *
 *  - A **judgement card** (myth, tradeoff, debug, ship) has a right answer.
 *    Picking one is graded exactly like a drill answer.
 *  - A **concept card** has no options. The learner reports whether they know
 *    it, which is the same contract free recall already runs on — except a
 *    swipe is faster, so the definition is revealed the moment they commit and
 *    they can correct themselves. An unverified claim to know something is
 *    worth less than a checked answer, and `gradeOf` prices it accordingly.
 *
 * Both feed the same review records. A swipe is not a separate score, and this
 * module owns the mapping from gesture to outcome so that stays true.
 */

export type SwipeAction = 'know' | 'teach' | 'apply' | 'later';

export const swipeCopy: Record<SwipeAction, { label: string; hint: string; direction: string }> = {
  know: { label: 'I know this', hint: 'Recorded as a pass you can take back once you see the answer', direction: 'right' },
  teach: { label: 'Teach me', hint: 'Recorded as a miss, and scheduled to come back soon', direction: 'left' },
  apply: { label: 'Needs practice', hint: 'You have the idea but not the hands-on. Comes back sooner than a pass', direction: 'up' },
  later: { label: 'Later', hint: 'Skipped. Nothing recorded, nothing scheduled', direction: 'down' },
};

export type ConceptCard = { kind: 'concept'; id: string; term: Term };
export type JudgementCard = { kind: 'judgement'; id: string; card: DeckCard; options: string[]; terms: Term[] };
export type DeckEntry = ConceptCard | JudgementCard;

/**
 * What a swipe does to the schedule.
 *
 * `later` returns nothing at all: skipping is navigation, and writing a record
 * for it would let somebody build mastery by flicking through a deck. The
 * others map onto the existing confidence grades rather than inventing a
 * second scale — `know` is deliberately medium rather than high, because the
 * learner asserted it instead of demonstrating it.
 */
export function gradeOf(action: SwipeAction): { correct: boolean; confidence: Confidence } | null {
  switch (action) {
    case 'know':
      return { correct: true, confidence: 'medium' };
    case 'apply':
      return { correct: true, confidence: 'low' };
    case 'teach':
      // Not a confident miss: they said in advance that they did not know it,
      // which is the honest state and should not be punished like certainty.
      return { correct: false, confidence: 'low' };
    case 'later':
      return null;
  }
}

export type DeckOptions = {
  records: Record<string, ReviewRecord>;
  count?: number;
  seed?: string | number;
  /** Only cards touching these concepts. Used by the review deck. */
  termIds?: Set<string>;
  /** Leave out concept cards, for a deck that should only ask for decisions. */
  judgementOnly?: boolean;
  now?: number;
};

const DEFAULT_COUNT = 12;

/**
 * Build a deck, weighted toward what the learner is weakest on.
 *
 * Judgement cards come first in the mix because they are the point — a deck of
 * definitions is the shallow flashcard app the brief rules out — but there are
 * only so many of them, so concept cards drawn by urgency make up the rest and
 * give the deck the whole catalog to reach into.
 */
export function buildDeck(options: DeckOptions): DeckEntry[] {
  const { records, count = DEFAULT_COUNT, termIds, judgementOnly = false, now = Date.now() } = options;
  const rng = createRng(typeof options.seed === 'number' ? options.seed : hashSeed(String(options.seed ?? Date.now())));

  const usable = deckCards.filter((card) => {
    if (!card.termIds.every((id) => termById.has(id))) return false;
    return !termIds || card.termIds.some((id) => termIds.has(id));
  });

  // Weighted by the weakest concept the card touches: a card is worth drawing
  // if any part of it is shaky, not only if its average is.
  const judgement = weightedSample(
    usable,
    usable.length,
    (card) => Math.max(...card.termIds.map((id) => urgencyOf(records[id], now))),
    rng,
  );

  const wanted = judgementOnly ? count : Math.min(Math.ceil(count / 2), judgement.length);
  const entries: DeckEntry[] = judgement.slice(0, wanted).map((card) => toJudgement(card, rng));

  if (!judgementOnly) {
    const used = new Set(entries.flatMap((entry) => (entry.kind === 'judgement' ? entry.card.termIds : [])));
    const pool = terms.filter(
      (term) => !used.has(term.id) && (!termIds || termIds.has(term.id)) && term.definition.trim().length > 0,
    );
    const drawn = weightedSample(pool, Math.max(0, count - entries.length), (term) => urgencyOf(records[term.id], now), rng);
    for (const term of drawn) entries.push({ kind: 'concept', id: `concept:${term.id}`, term });
  }

  return shuffle(entries, rng).slice(0, count);
}

function toJudgement(card: DeckCard, rng: Rng): JudgementCard {
  return {
    kind: 'judgement',
    id: `card:${card.id}`,
    card,
    // Ship cards keep their fixed order — the decisions are a checklist people
    // should learn the shape of, and shuffling them every time fights that.
    options: card.kind === 'ship' ? [...card.options] : shuffle(card.options, rng),
    terms: card.termIds.map((id) => termById.get(id)).filter((term): term is Term => Boolean(term)),
  };
}

/** Which review records an answer moves, and in which direction. */
export function outcomesFor(entry: DeckEntry, correct: boolean): { termId: string; correct: boolean }[] {
  if (entry.kind === 'concept') return [{ termId: entry.term.id, correct }];
  return entry.card.termIds.map((termId) => ({ termId, correct }));
}

/** Every concept the deck cards can reach, for the review deck to intersect. */
export const cardTermIds = new Set(deckCards.flatMap((card) => card.termIds));

export type DecayedConcept = {
  term: Term;
  mastery: number;
  overdueDays: number;
  /** How far past due, as a multiple of this concept's own interval. */
  staleness: number;
};

const DAY_MS = 86_400_000;

/**
 * Concepts the learner knew and is losing.
 *
 * Measured by the schedule rather than by a mastery threshold, which cannot
 * detect this: `masteryOf` gives half its weight to accuracy, and accuracy
 * never decays — so somebody with a perfect record on a concept they have not
 * seen in a year still scores above 0.75, and no threshold catches them
 * without also catching everything healthy.
 *
 * Overdue-ness is the honest signal, and the scheduler already computes it. A
 * concept qualifies when it has been answered correctly at least once and its
 * review is now due — you knew it, and the interval that proved it has run
 * out. Ranked by how far past due it is relative to its own interval, so a
 * weekly concept two months late outranks a yearly one two months late.
 *
 * Deliberately not "everything you are bad at": something never opened is a
 * gap, not decay, and belongs in an ordinary deck.
 */
export function decayedConcepts(
  records: Record<string, ReviewRecord>,
  limit = 20,
  now = Date.now(),
): DecayedConcept[] {
  const out: DecayedConcept[] = [];
  for (const term of terms) {
    const record = records[term.id];
    if (!record || record.correct === 0) continue;
    if (record.dueAt > now) continue;
    const overdueDays = (now - record.dueAt) / DAY_MS;
    out.push({
      term,
      mastery: masteryOf(record, now),
      overdueDays,
      staleness: record.intervalDays > 0 ? overdueDays / record.intervalDays : 1,
    });
  }
  return out
    .sort((a, b) => b.staleness - a.staleness || a.mastery - b.mastery || a.term.id.localeCompare(b.term.id))
    .slice(0, limit);
}
