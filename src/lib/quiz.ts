import type { Term } from '../data/types';
import { createRng, hashSeed, sample, shuffle, weightedSample, type Rng } from './rng';
import type { ReviewRecord } from './srs';
import { urgencyOf } from './srs';

/**
 * Drill construction.
 *
 * Three rules the previous generation broke, encoded here deliberately:
 *
 *  1. Every question is drawn with a seeded RNG, so the same catalog produces a
 *     different drill every session and the answer never sits in a fixed slot.
 *  2. A generator that cannot honestly build a question returns nothing. It
 *     never falls back to a different term set while keeping its own prompt
 *     template, which is how "Field scenario: undefined" used to reach the UI.
 *  3. Selection is weighted by how weak the learner is on each term, so the
 *     whole catalog is reachable instead of the alphabetical first eight.
 */

export type QuizMode =
  | 'definition'
  | 'reverse'
  | 'example'
  | 'pitfall'
  | 'scenario'
  | 'odd-one-out'
  | 'sequence'
  | 'recall';

export type ChoiceQuestion = {
  kind: 'choice';
  id: string;
  mode: QuizMode;
  term: Term;
  prompt: string;
  /** Shown above the prompt when the prompt alone lacks framing. */
  lead: string;
  options: string[];
  answer: string;
};

export type SequenceQuestion = {
  kind: 'sequence';
  id: string;
  mode: 'sequence';
  term: Term;
  prompt: string;
  lead: string;
  /** Presented out of order; the learner clicks them back into sequence. */
  shuffled: string[];
  answer: string[];
};

export type RecallQuestion = {
  kind: 'recall';
  id: string;
  mode: 'recall';
  term: Term;
  prompt: string;
  lead: string;
  /** Revealed after the learner has committed to an attempt. */
  reveal: { definition: string; example: string; pitfall: string };
};

export type Question = ChoiceQuestion | SequenceQuestion | RecallQuestion;

export const quizModes: QuizMode[] = [
  'definition',
  'reverse',
  'example',
  'pitfall',
  'scenario',
  'odd-one-out',
  'sequence',
  'recall',
];

export const quizModeCopy: Record<QuizMode, { label: string; title: string; description: string }> = {
  definition: {
    label: 'Definition',
    title: 'Name the concept',
    description: 'Read a definition, name the term. Straight vocabulary recall.',
  },
  reverse: {
    label: 'Reverse',
    title: 'Define the term',
    description: 'Given the term, pick the definition that actually matches it.',
  },
  example: {
    label: 'In the wild',
    title: 'Read the situation',
    description: 'A concrete snippet of real usage. Name what you are looking at.',
  },
  pitfall: {
    label: 'Failure mode',
    title: 'Predict the failure',
    description: 'Given a concept, identify how teams most often get it wrong.',
  },
  scenario: {
    label: 'Field call',
    title: 'Diagnose the situation',
    description: 'A customer-language situation. Translate it into the engineering concept.',
  },
  'odd-one-out': {
    label: 'Odd one out',
    title: 'Spot the outlier',
    description: 'Three concepts belong together. Find the one that does not.',
  },
  sequence: {
    label: 'Sequence',
    title: 'Order the flow',
    description: 'Put the steps of a real pipeline back into the right order.',
  },
  recall: {
    label: 'Free recall',
    title: 'Explain it yourself',
    description: 'No options. Explain it in your own words, then grade yourself honestly.',
  },
};

export type BuildOptions = {
  terms: Term[];
  count?: number;
  modes?: QuizMode[];
  seed?: string | number;
  /** Existing review history, used to weight selection toward weak spots. */
  records?: Record<string, ReviewRecord>;
  now?: number;
};

/**
 * Build a mixed drill.
 * Terms are chosen by weakness; each is then given the best-fitting mode from
 * the requested set that the term can actually support.
 */
export function buildDrill(options: BuildOptions): Question[] {
  const { terms, count = 10, modes = quizModes, records = {}, now = Date.now() } = options;
  if (terms.length === 0) return [];

  const rng = createRng(typeof options.seed === 'number' ? options.seed : hashSeed(String(options.seed ?? Date.now())));
  const enabled = modes.filter((mode) => quizModes.includes(mode));
  if (enabled.length === 0) return [];

  // Modes are assigned round-robin rather than picked per term. Free recall can
  // be built from any term while sequence needs a visual, so picking a mode per
  // term would over-represent the permissive modes and starve the strict ones.
  const questions: Question[] = [];
  const used = new Set<string>();

  const slots: QuizMode[] = [];
  for (let index = 0; index < count; index += 1) slots.push(enabled[index % enabled.length]);

  // Terms ranked once by how much practice they need, then consumed in order.
  const ranked = weightedSample(terms, terms.length, (term) => urgencyOf(records[term.id], now), rng);

  for (const mode of shuffle(slots, rng)) {
    if (questions.length >= count) break;

    if (mode === 'odd-one-out') {
      const question = buildOddOneOut(terms, rng, used);
      if (question) {
        questions.push(question);
        used.add(question.term.id);
      }
      continue;
    }

    const term = ranked.find((candidate) => !used.has(candidate.id) && canBuild(mode, candidate));
    if (!term) continue;
    const question = buildForMode(mode, term, terms, rng);
    if (!question) continue;
    questions.push(question);
    used.add(term.id);
  }

  // A narrow filter or a strict mode can leave slots unfilled; top up with
  // whatever the remaining terms can honestly support.
  if (questions.length < count) {
    for (const term of ranked) {
      if (questions.length >= count) break;
      if (used.has(term.id)) continue;
      const supported = shuffle(enabled.filter((mode) => mode !== 'odd-one-out' && canBuild(mode, term)), rng);
      if (supported.length === 0) continue;
      const question = buildForMode(supported[0], term, terms, rng);
      if (!question) continue;
      questions.push(question);
      used.add(term.id);
    }
  }

  return shuffle(questions, rng).slice(0, count);
}

/**
 * Blank out the words of a term's own title inside its prose. "Box Model" must
 * not be guessable because its definition is the only option containing "box".
 * Words shorter than four letters are left alone; acronyms in parentheses are
 * hidden too.
 */
export function hideTitle(text: string, term: Term): string {
  const words = term.title
    .split(/[^A-Za-z0-9]+/)
    .filter((word) => word.length >= 4 || /^[A-Z0-9]{2,}$/.test(word));
  if (words.length === 0) return text;
  const pattern = new RegExp(`\\b(${words.map(escapeRegExp).join('|')})(es|s|'s)?\\b`, 'gi');
  return text.replace(pattern, '____');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Whether a term carries the content a given mode requires. Honest gate, no fallbacks. */
export function canBuild(mode: QuizMode, term: Term): boolean {
  switch (mode) {
    case 'scenario':
      return typeof term.scenario === 'string' && term.scenario.trim().length > 0;
    case 'sequence':
      return Boolean(term.visual && term.visual.steps.length >= 3);
    case 'pitfall':
      return term.pitfall.trim().length > 0;
    case 'example':
      return term.example.trim().length > 0;
    case 'reverse':
    case 'definition':
      return term.definition.trim().length > 0;
    case 'recall':
      return true;
    case 'odd-one-out':
      return true;
    default:
      return false;
  }
}

function buildForMode(mode: QuizMode, term: Term, pool: Term[], rng: Rng): Question | null {
  switch (mode) {
    case 'definition':
      return titleChoice(term, pool, rng, 'definition', 'Which concept is this?', term.definition);
    case 'example':
      return titleChoice(term, pool, rng, 'example', 'You run into this in the field:', term.example);
    case 'scenario':
      return term.scenario
        ? titleChoice(term, pool, rng, 'scenario', 'A customer describes this:', term.scenario)
        : null;
    case 'reverse':
      return proseChoice(term, pool, rng, 'reverse', `Which definition matches "${term.title}"?`, (t) => t.definition);
    case 'pitfall':
      return proseChoice(term, pool, rng, 'pitfall', `How do teams most often get "${term.title}" wrong?`, (t) => t.pitfall);
    case 'sequence':
      return buildSequence(term, rng);
    case 'recall':
      return buildRecall(term);
    default:
      return null;
  }
}

/** Options are term titles; the prompt is prose about the answer term. */
function titleChoice(term: Term, pool: Term[], rng: Rng, mode: QuizMode, lead: string, prompt: string): ChoiceQuestion | null {
  const distractors = pickDistractors(term, pool, rng, 3).map((candidate) => candidate.title);
  if (distractors.length < 3) return null;
  return {
    kind: 'choice',
    id: `${mode}:${term.id}`,
    mode,
    term,
    lead,
    prompt: hideTitle(prompt, term),
    options: shuffle([term.title, ...distractors], rng),
    answer: term.title,
  };
}

/** Options are prose drawn from other terms; the prompt names the answer term. */
function proseChoice(
  term: Term,
  pool: Term[],
  rng: Rng,
  mode: QuizMode,
  lead: string,
  textOf: (term: Term) => string,
): ChoiceQuestion | null {
  const answer = hideTitle(textOf(term), term);
  const distractors = pickDistractors(term, pool, rng, 6)
    .map((candidate) => hideTitle(textOf(candidate), candidate))
    .filter((text) => text.trim().length > 0 && text !== answer);
  const unique = [...new Set(distractors)].slice(0, 3);
  if (unique.length < 3) return null;
  return {
    kind: 'choice',
    id: `${mode}:${term.id}`,
    mode,
    term,
    lead,
    prompt: term.title,
    options: shuffle([answer, ...unique], rng),
    answer,
  };
}

function buildSequence(term: Term, rng: Rng): SequenceQuestion | null {
  const steps = term.visual?.steps;
  if (!steps || steps.length < 3) return null;
  let shuffled = shuffle(steps, rng);
  // Guarantee the puzzle is not handed over already solved.
  let guard = 0;
  while (shuffled.every((step, index) => step === steps[index]) && guard < 8) {
    shuffled = shuffle(steps, rng);
    guard += 1;
  }
  return {
    kind: 'sequence',
    id: `sequence:${term.id}`,
    mode: 'sequence',
    term,
    lead: term.visual?.title ?? 'Order the flow',
    prompt: `Put these steps of "${term.title}" back in order.`,
    shuffled,
    answer: [...steps],
  };
}

function buildRecall(term: Term): RecallQuestion {
  return {
    kind: 'recall',
    id: `recall:${term.id}`,
    mode: 'recall',
    term,
    lead: 'Explain it out loud, then reveal.',
    prompt: term.title,
    reveal: { definition: term.definition, example: term.example, pitfall: term.pitfall },
  };
}

function buildOddOneOut(pool: Term[], rng: Rng, used: Set<string>): ChoiceQuestion | null {
  const byCategory = new Map<string, Term[]>();
  for (const term of pool) {
    const list = byCategory.get(term.category) ?? [];
    list.push(term);
    byCategory.set(term.category, list);
  }
  const usable = [...byCategory.entries()].filter(([, list]) => list.length >= 3);
  if (usable.length < 2) return null;

  const shuffledCategories = shuffle(usable, rng);
  const [homeCategory, homeTerms] = shuffledCategories[0];
  const outsiders = pool.filter((term) => term.category !== homeCategory && !used.has(term.id));
  if (outsiders.length === 0) return null;

  const trio = sample(homeTerms, 3, rng);
  if (trio.length < 3) return null;
  const outlier = sample(outsiders, 1, rng)[0];

  return {
    kind: 'choice',
    id: `odd-one-out:${outlier.id}:${trio.map((t) => t.id).join('-')}`,
    mode: 'odd-one-out',
    term: outlier,
    lead: 'Three of these share a category. One does not.',
    prompt: 'Which concept is the outlier?',
    options: shuffle([...trio.map((t) => t.title), outlier.title], rng),
    answer: outlier.title,
  };
}

/** Prefer same-category, then same-track, then anything: plausible but fair. */
function pickDistractors(term: Term, pool: Term[], rng: Rng, count: number): Term[] {
  const others = pool.filter((candidate) => candidate.id !== term.id);
  const sameCategory = others.filter((candidate) => candidate.category === term.category);
  const sameTrack = others.filter(
    (candidate) => candidate.category !== term.category && term.fdeTrack && candidate.fdeTrack === term.fdeTrack,
  );
  const rest = others.filter((candidate) => !sameCategory.includes(candidate) && !sameTrack.includes(candidate));

  const chosen: Term[] = [];
  for (const tier of [sameCategory, sameTrack, rest]) {
    if (chosen.length >= count) break;
    chosen.push(...sample(tier, count - chosen.length, rng));
  }
  return chosen.slice(0, count);
}

export function isCorrect(question: Question, response: unknown): boolean {
  if (question.kind === 'choice') return response === question.answer;
  if (question.kind === 'sequence') {
    return Array.isArray(response) && response.length === question.answer.length && response.every((step, index) => step === question.answer[index]);
  }
  // Free recall is self-graded; the UI supplies the verdict.
  return response === true;
}

export function scoreDrill(questions: Question[], responses: Record<string, unknown>) {
  const answered = questions.filter((question) => responses[question.id] !== undefined);
  const correct = questions.filter((question) => isCorrect(question, responses[question.id])).length;
  return {
    correct,
    answered: answered.length,
    total: questions.length,
    percent: questions.length === 0 ? 0 : Math.round((correct / questions.length) * 100),
  };
}
