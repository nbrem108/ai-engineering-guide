/**
 * Seeded pseudo-randomness.
 *
 * The drill builder must be varied for the learner but reproducible for tests
 * and for resuming a session, so every random choice flows through a seeded
 * generator rather than Math.random.
 */
export type Rng = () => number;

/** Mulberry32: small, fast, and good enough for shuffling question sets. */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable 32-bit hash so a string (a session date, a term id) can seed a run. */
export function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Fisher-Yates. Returns a new array; never mutates the input. */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

/** Take up to `count` distinct items at random. */
export function sample<T>(items: readonly T[], count: number, rng: Rng): T[] {
  if (count >= items.length) return shuffle(items, rng);
  return shuffle(items, rng).slice(0, count);
}

export function pick<T>(items: readonly T[], rng: Rng): T {
  return items[Math.floor(rng() * items.length)];
}

/**
 * Weighted sampling without replacement.
 * Used to bias drills toward terms the learner is weakest on while still
 * leaving every term reachable.
 */
export function weightedSample<T>(
  items: readonly T[],
  count: number,
  weightOf: (item: T) => number,
  rng: Rng,
): T[] {
  const pool = items.map((item) => ({ item, weight: Math.max(weightOf(item), 0.0001) }));
  const chosen: T[] = [];
  const limit = Math.min(count, pool.length);

  while (chosen.length < limit && pool.length > 0) {
    const total = pool.reduce((sum, entry) => sum + entry.weight, 0);
    let target = rng() * total;
    let index = 0;
    while (index < pool.length - 1) {
      target -= pool[index].weight;
      if (target <= 0) break;
      index += 1;
    }
    chosen.push(pool[index].item);
    pool.splice(index, 1);
  }

  return chosen;
}
