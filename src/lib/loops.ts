import { causalLoops, kindOf, loopKindTermId, type CausalLoop, type LoopEffect, type LoopKind } from '../data/loops';
import { termById } from '../data/terms';
import type { Term } from '../data/types';
import { createRng, hashSeed } from './rng';
import { masteryOf, type ReviewRecord } from './srs';

/**
 * Loop tracing, which is its own section rather than a drill mode.
 *
 * A drill question grades exactly one concept. Tracing a circle grades one per
 * link plus the loop concept itself, so it lives beside the Screens section and
 * follows the same contract: pure logic here, the interaction in `LoopsView`,
 * and every answer feeding the ordinary review records rather than a score of
 * its own.
 */

export type LoopStep = {
  /** Index into `loop.links`, which is also the index of the link's source node. */
  link: number;
  from: string;
  to: string;
};

export type LoopPuzzle = {
  loop: CausalLoop;
  /** Links in the order they are shown, starting from a seeded point on the circle. */
  steps: LoopStep[];
  kind: LoopKind;
};

/**
 * Build the puzzle for one loop.
 *
 * A circle has no first node, so where tracing starts is chosen by the seed.
 * That keeps a second attempt from being a memorised sequence of answers while
 * leaving every link meaning exactly what it did.
 */
export function buildLoopPuzzle(loop: CausalLoop, seed: string | number = loop.id): LoopPuzzle | null {
  const size = loop.nodes.length;
  if (size < 2 || loop.links.length !== size) return null;
  const rng = createRng(typeof seed === 'number' ? seed : hashSeed(String(seed)));
  const start = Math.floor(rng() * size);

  const steps: LoopStep[] = [];
  for (let offset = 0; offset < size; offset += 1) {
    const link = (start + offset) % size;
    steps.push({ link, from: loop.nodes[link].label, to: loop.nodes[(link + 1) % size].label });
  }
  return { loop, steps, kind: kindOf(loop) };
}

export type LoopAnswer = {
  /** By link index, as in `loop.links`. */
  effects: (LoopEffect | undefined)[];
  kind: LoopKind | undefined;
};

/**
 * One result per concept, so a concept moves exactly one record per attempt.
 *
 * A concept exercised by two links is right only if both are: it is the same
 * idea tested twice, and getting it half right is not knowing it. The kind
 * answer grades the loop concept the circle actually is.
 */
export function gradeLoop(puzzle: LoopPuzzle, answer: LoopAnswer): { termId: string; correct: boolean }[] {
  const byTerm = new Map<string, boolean>();
  puzzle.loop.links.forEach((link, index) => {
    const right = answer.effects[index] === link.effect;
    byTerm.set(link.termId, (byTerm.get(link.termId) ?? true) && right);
  });
  const kindTerm = loopKindTermId[puzzle.kind];
  byTerm.set(kindTerm, (byTerm.get(kindTerm) ?? true) && answer.kind === puzzle.kind);
  return [...byTerm].map(([termId, correct]) => ({ termId, correct }));
}

/** Terms a loop grades: one per distinct link concept, plus its kind. */
export function gradedTerms(loop: CausalLoop): Term[] {
  const ids = new Set([...loop.links.map((link) => link.termId), loopKindTermId[kindOf(loop)]]);
  return [...ids].map((id) => termById.get(id)).filter((term): term is Term => Boolean(term));
}

export type LoopStanding = {
  loop: CausalLoop;
  terms: Term[];
  known: number;
  total: number;
};

const KNOWN = 0.6;

/**
 * How each loop stands, read back out of the same review records as everything
 * else, so it says whether you could trace it today rather than whether you
 * once did.
 */
export function loopStandings(records: Record<string, ReviewRecord>, now = Date.now()): LoopStanding[] {
  return causalLoops.map((loop) => {
    const terms = gradedTerms(loop);
    return {
      loop,
      terms,
      total: terms.length,
      known: terms.filter((term) => masteryOf(records[term.id], now) >= KNOWN).length,
    };
  });
}

/** The loop worth opening next: least known first, ties broken stably. */
export function suggestLoop(records: Record<string, ReviewRecord>, now = Date.now()): CausalLoop | null {
  const ranked = [...loopStandings(records, now)].sort(
    (a, b) => a.known / a.total - b.known / b.total || a.loop.id.localeCompare(b.loop.id),
  );
  return ranked[0]?.loop ?? null;
}
