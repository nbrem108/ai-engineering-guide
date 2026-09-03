import type { Term } from '../data/types';
import { hashSeed } from './rng';
import { buildDrill, quizModeByToken, quizModeToken, quizModes, type Question, type QuizMode } from './quiz';

/**
 * A drill, written down as a short code somebody else can type in.
 *
 * This costs almost nothing because the builder is already seeded and
 * deterministic: a seed *is* the drill. The only thing standing in the way is
 * that selection is normally weighted by the learner's own review history, so a
 * challenge is built with that weighting switched off. Two people with the same
 * code then answer exactly the same twelve questions, with no account, no
 * server, and nothing to sync.
 *
 * Format: `FG1-<seed>-<mode tokens>-<category>-<length>`, all base36.
 *
 * Every field is encoded so that adding to the catalog cannot silently change
 * what an old code means. Modes use their own stable per-mode character rather
 * than a bitmask over an array whose order is free to change, and the category
 * is stored as a hash of its name rather than an index into a derived list.
 */

export const CHALLENGE_PREFIX = 'FG1';

export type Challenge = {
  seed: number;
  modes: QuizMode[];
  /** Category name, or null for the whole catalog. */
  category: string | null;
  length: number;
};

export const MIN_LENGTH = 5;
export const MAX_LENGTH = 25;

export function encodeChallenge(challenge: Challenge): string {
  const modeTokens = quizModes
    .filter((mode) => challenge.modes.includes(mode))
    .map((mode) => quizModeToken[mode])
    .join('');
  const category = challenge.category ? hashSeed(challenge.category).toString(36) : '0';
  return [
    CHALLENGE_PREFIX,
    (challenge.seed >>> 0).toString(36),
    modeTokens,
    category,
    challenge.length.toString(36),
  ]
    .join('-')
    .toUpperCase();
}

/**
 * Parse a pasted code, rejecting anything that is not one.
 *
 * `categories` is passed in so the decoder can resolve a category hash against
 * the catalog actually loaded. A hash that matches nothing falls back to the
 * whole catalog rather than failing: a renamed category should widen the drill,
 * not make a friend's code unopenable.
 */
export function decodeChallenge(code: string, categories: readonly string[]): Challenge | null {
  const parts = code.trim().toUpperCase().split('-');
  if (parts.length !== 5) return null;
  const [prefix, seedPart, modePart, categoryPart, lengthPart] = parts;
  if (prefix !== CHALLENGE_PREFIX) return null;

  const seed = parseBase36(seedPart);
  const length = parseBase36(lengthPart);
  if (seed === null || length === null) return null;
  if (length < MIN_LENGTH || length > MAX_LENGTH) return null;

  const modes: QuizMode[] = [];
  for (const token of modePart.toLowerCase()) {
    const mode = quizModeByToken.get(token);
    // An unknown token means the code was made by a newer build. Drop it and
    // run what we do have rather than refusing the whole code.
    if (mode && !modes.includes(mode)) modes.push(mode);
  }
  if (modes.length === 0) return null;

  const category =
    categoryPart === '0'
      ? null
      : categories.find((name) => hashSeed(name).toString(36).toUpperCase() === categoryPart) ?? null;

  return { seed, modes, category, length };
}

function parseBase36(value: string): number | null {
  if (!/^[0-9A-Z]+$/.test(value)) return null;
  const parsed = Number.parseInt(value, 36);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/** A fresh challenge from the current drill settings. */
export function newChallenge(modes: QuizMode[], category: string | null, length: number, at = Date.now()): Challenge {
  return { seed: hashSeed(`${at}-${Math.random()}`), modes, category, length };
}

/**
 * Build the drill a code names.
 *
 * `records` is accepted only so callers do not have to remember to withhold it,
 * and is then deliberately not passed on: weighting the selection by one
 * person's review history is exactly what would stop the code meaning the same
 * thing in somebody else's browser.
 */
export function buildChallengeDrill(
  challenge: Challenge,
  terms: Term[],
  _records?: Record<string, unknown>,
): Question[] {
  const pool = challenge.category ? terms.filter((term) => term.category === challenge.category) : terms;
  return buildDrill({ terms: pool, count: challenge.length, modes: challenge.modes, seed: challenge.seed });
}
