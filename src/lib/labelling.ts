import { mockScreens, screenTermIds, screensFor, type MockScreen, type ScreenRegion } from '../data/screens';
import { termById } from '../data/terms';
import type { Term } from '../data/types';
import { createRng, hashSeed, sample, shuffle } from './rng';
import { masteryOf, type ReviewRecord } from './srs';

/**
 * Screen labelling, which is its own thing rather than a drill mode.
 *
 * It started life as a thirteenth question type and did not fit: a wireframe
 * wants the width of the page, the parts want naming one at a time, and
 * grading six concepts at once does not belong inside a card built to grade
 * one. So it lives here, and the Screens view owns the interaction.
 *
 * The logic is still pure and still feeds the same review records — a screen
 * is not a separate score to chase. Every part you name right or wrong updates
 * that concept's schedule exactly as a drill answer would, which is the whole
 * reason to keep it in the same system rather than building a game beside it.
 */

export type LabelTarget = {
  region: ScreenRegion;
  termId: string;
  title: string;
};

export type LabelPuzzle = {
  screen: MockScreen;
  /** Numbered in the order the markers are drawn. */
  targets: LabelTarget[];
  /** Titles offered, shuffled, including names that are not on this screen. */
  options: string[];
  /** `answer[i]` belongs to marker i + 1. */
  answer: string[];
};

/** How many names, beyond the correct ones, the bank offers. */
const DECOYS = 3;

/**
 * Build the puzzle for one screen.
 *
 * The decoys carry as much weight as the answers: with only the right names on
 * offer, the last marker is free once the others are placed and the exercise
 * grades elimination rather than recognition. Which names are offered is what
 * decides whether they work — see the note on choosing them below.
 */
export function buildPuzzle(screen: MockScreen, seed: string | number = screen.id): LabelPuzzle | null {
  const rng = createRng(typeof seed === 'number' ? seed : hashSeed(String(seed)));

  const targets: LabelTarget[] = [];
  for (const region of screen.regions) {
    const term = termById.get(region.termId);
    if (!term) return null;
    targets.push({ region, termId: term.id, title: term.title });
  }
  if (targets.length < 4) return null;

  const onScreen = new Set(targets.map((target) => target.termId));
  const category = termById.get(targets[0].termId)?.category;
  const neighbours = [...termById.values()].filter(
    (term) => term.category === category && !onScreen.has(term.id),
  );

  // Decoys are preferred from concepts that appear on *some* screen, because
  // those are things you could actually point at. Drawing purely from the
  // category offers names like "Colour Theme" against a dialog — same subject,
  // but nothing on any screen is one, so the option eliminates itself and the
  // puzzle gets easier rather than harder. The category is the fallback for a
  // screen that has used up the drawable ones.
  const drawable = neighbours.filter((term) => screenTermIds.has(term.id));
  const rest = neighbours.filter((term) => !screenTermIds.has(term.id));
  const chosen = [...sample(drawable, DECOYS, rng), ...sample(rest, DECOYS, rng)].slice(0, DECOYS);
  const decoys = chosen.map((term) => term.title);
  if (decoys.length < 2) return null;

  const answer = targets.map((target) => target.title);
  return { screen, targets, options: shuffle([...answer, ...decoys], rng), answer };
}

/** One result per marker, so every concept on the screen moves its own record. */
export function gradePuzzle(puzzle: LabelPuzzle, placed: (string | undefined)[]): { termId: string; correct: boolean }[] {
  return puzzle.targets.map((target, index) => ({
    termId: target.termId,
    correct: placed[index] === target.title,
  }));
}

export type ScreenStanding = {
  screen: MockScreen;
  terms: Term[];
  /** Concepts on this screen the learner can already name reliably. */
  known: number;
  total: number;
  /** Never reviewed at all. */
  untouched: number;
};

const KNOWN = 0.6;

/**
 * How each screen stands, derived from the same review records as everything
 * else rather than from a separate "solved" flag.
 *
 * That is deliberate. A flag would say you once got it right; this says
 * whether you could still name the parts today, which is the question the
 * schedule exists to answer.
 */
export function screenStandings(records: Record<string, ReviewRecord>, now = Date.now()): ScreenStanding[] {
  return mockScreens.map((screen) => {
    const terms = screen.regions
      .map((region) => termById.get(region.termId))
      .filter((term): term is Term => Boolean(term));
    return {
      screen,
      terms,
      total: terms.length,
      known: terms.filter((term) => masteryOf(records[term.id], now) >= KNOWN).length,
      untouched: terms.filter((term) => !records[term.id] || records[term.id].seen === 0).length,
    };
  });
}

/** The screen worth opening next: least known first, ties broken stably. */
export function suggestScreen(records: Record<string, ReviewRecord>, now = Date.now()): MockScreen | null {
  const ranked = [...screenStandings(records, now)].sort(
    (a, b) => a.known / a.total - b.known / b.total || a.screen.id.localeCompare(b.screen.id),
  );
  return ranked[0]?.screen ?? null;
}

export { screensFor };
