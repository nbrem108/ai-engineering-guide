import type { Term } from '../data/types';
import { neighboursOf, type ConceptGraph } from './graph';
import { masteryOf, type ReviewRecord } from './srs';

/**
 * Routes built from the learner's own record rather than an author's plan.
 *
 * The curated paths in `data/paths.ts` answer "where should someone start".
 * This answers a different question: given what *you* already hold and the one
 * concept you keep missing, what is the shortest way from here to there?
 *
 * The route is walked over the concept graph, so every step is a real authored
 * link — a prerequisite chain the catalog already claims, not a generated
 * curriculum. Where a curated path is a road, this is the footpath from where
 * you happen to be standing.
 */

/** At or above this, a concept is treated as ground the learner can stand on. */
export const KNOWN = 0.6;

export type GapStep = { term: Term; mastery: number; known: boolean };

export type GapRoute = {
  target: Term;
  /** From a concept already held through to the target, inclusive of both. */
  steps: GapStep[];
  /** The known concept the route starts from, absent when nothing nearby is known. */
  anchor: Term | null;
  reason: 'misconception' | 'weak' | 'unseen';
};

/** How far to walk looking for solid ground before giving up on an anchor. */
const MAX_HOPS = 4;

function reasonFor(record: ReviewRecord | undefined): GapRoute['reason'] {
  if (!record || record.seen === 0) return 'unseen';
  return record.misconception ? 'misconception' : 'weak';
}

/**
 * Walk outward from the target until solid ground is reached.
 *
 * Breadth-first from the *target*, not from what is known: there are hundreds
 * of known concepts and only one target, so searching from the target finds
 * the nearest anchor in one pass rather than hundreds.
 */
function routeTo(
  target: Term,
  graph: ConceptGraph,
  byId: Map<string, Term>,
  records: Record<string, ReviewRecord>,
  now: number,
): { path: Term[]; anchor: Term | null } {
  const previous = new Map<string, string>();
  const seen = new Set([target.id]);
  let frontier = [target.id];

  for (let hop = 1; hop <= MAX_HOPS; hop += 1) {
    const next: string[] = [];
    for (const current of frontier) {
      for (const neighbour of neighboursOf(graph, current)) {
        if (seen.has(neighbour)) continue;
        seen.add(neighbour);
        previous.set(neighbour, current);
        const term = byId.get(neighbour);
        if (term && masteryOf(records[neighbour], now) >= KNOWN) {
          // `previous` points each node at the one nearer the target, so
          // unwinding from the anchor already yields anchor-first, target-last.
          const path: Term[] = [];
          let step: string | undefined = neighbour;
          while (step) {
            const stepTerm = byId.get(step);
            if (stepTerm) path.push(stepTerm);
            step = previous.get(step);
          }
          return { path, anchor: term };
        }
        next.push(neighbour);
      }
    }
    frontier = next;
    if (frontier.length === 0) break;
  }

  return { path: [target], anchor: null };
}

export type GapOptions = {
  /** How many routes to return. */
  limit?: number;
  now?: number;
};

/**
 * The routes worth walking today, worst problem first.
 *
 * Confident misses come before ordinary weak spots because a belief that is
 * wrong costs more than a gap that is admitted. Targets are spread across
 * categories so three routes do not all lead into the same corner.
 */
export function gapRoutes(
  terms: Term[],
  graph: ConceptGraph,
  records: Record<string, ReviewRecord>,
  options: GapOptions = {},
): GapRoute[] {
  const { limit = 3, now = Date.now() } = options;
  const byId = new Map(terms.map((term) => [term.id, term]));

  // Only concepts the learner has actually met can be a *gap*; something never
  // seen is not a gap, it is the rest of the catalog.
  const candidates = terms
    .filter((term) => {
      const record = records[term.id];
      return Boolean(record) && record.seen > 0 && masteryOf(record, now) < KNOWN;
    })
    .sort((a, b) => {
      const aMiss = records[a.id]?.misconception ? 1 : 0;
      const bMiss = records[b.id]?.misconception ? 1 : 0;
      return bMiss - aMiss || masteryOf(records[a.id], now) - masteryOf(records[b.id], now);
    });

  const routes: GapRoute[] = [];
  const usedCategories = new Set<string>();

  // Two passes: the first keeps routes in distinct categories, the second
  // fills any remaining slots rather than returning fewer than asked for.
  for (const spread of [true, false]) {
    for (const target of candidates) {
      if (routes.length >= limit) break;
      if (routes.some((route) => route.target.id === target.id)) continue;
      if (spread && usedCategories.has(target.category)) continue;

      const { path, anchor } = routeTo(target, graph, byId, records, now);
      routes.push({
        target,
        anchor,
        reason: reasonFor(records[target.id]),
        steps: path.map((term) => ({
          term,
          mastery: masteryOf(records[term.id], now),
          known: masteryOf(records[term.id], now) >= KNOWN,
        })),
      });
      usedCategories.add(target.category);
    }
  }

  return routes;
}
