import { rankingsFor } from '../data/rankings';
import { screensFor, type MockScreen, type ScreenRegion } from '../data/screens';
import { relationKinds, relationsFor, type RelationKind, type TypedEdge } from '../data/relations';
import type { Term } from '../data/types';
import { createRng, hashSeed, pick, sample, shuffle, weightedSample, type Rng } from './rng';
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
  | 'recall'
  | 'false-claim'
  | 'translate'
  | 'relationship'
  | 'ranking'
  | 'annotate';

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

/**
 * Anything the learner puts back into an order: a pipeline's steps, or four
 * things ranked by scale. One shape because the interaction is identical; two
 * modes because what is being tested is not.
 */
export type SequenceQuestion = {
  kind: 'sequence';
  id: string;
  mode: 'sequence' | 'ranking';
  term: Term;
  prompt: string;
  lead: string;
  /** Presented out of order; the learner clicks them back into sequence. */
  shuffled: string[];
  answer: string[];
  /** Per-position explanation, revealed only after committing. */
  notes?: string[];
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

/**
 * Two concepts and the verb between them.
 *
 * Options are relationship kinds rather than authored prose, so this is its own
 * question kind instead of a `ChoiceQuestion` — the UI renders each kind as a
 * full sentence about this particular pair.
 */
export type RelationQuestion = {
  kind: 'relation';
  id: string;
  mode: 'relationship';
  term: Term;
  prompt: string;
  lead: string;
  edge: TypedEdge;
  /** Titles, resolved once so the renderer never has to look terms up. */
  fromTitle: string;
  toTitle: string;
  options: RelationKind[];
  answer: RelationKind;
};

/**
 * A mock screen with its parts numbered, and a bank of concept names to place.
 *
 * The only question kind that grades several concepts at once, because that is
 * what it honestly tests: recognising a popover matters mostly in that you did
 * not call it a dropdown. `gradedOutcomes` reports one result per marker so
 * both records move, rather than collapsing the screen onto a single term.
 */
export type AnnotateQuestion = {
  kind: 'annotate';
  id: string;
  mode: 'annotate';
  /** The anchor, for the single-term plumbing every other kind uses. */
  term: Term;
  prompt: string;
  lead: string;
  screen: MockScreen;
  /** Numbered in the order the markers are drawn. */
  targets: { region: ScreenRegion; termId: string; title: string }[];
  /** Titles offered, shuffled, including decoys that are not on the screen. */
  options: string[];
  /** `answer[i]` is the title belonging to marker i + 1. */
  answer: string[];
};

export type Question = ChoiceQuestion | SequenceQuestion | RecallQuestion | RelationQuestion | AnnotateQuestion;

export const quizModes: QuizMode[] = [
  'definition',
  'reverse',
  'example',
  'pitfall',
  'scenario',
  'odd-one-out',
  'sequence',
  'recall',
  'false-claim',
  'translate',
  'relationship',
  'ranking',
  'annotate',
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
  'false-claim': {
    label: 'Spot the false claim',
    title: 'Find the statement that is not true',
    description: 'Four confident statements about one concept. Three are true. Find the one that is not.',
  },
  translate: {
    label: 'Translate',
    title: 'Say it in customer language',
    description: 'Given the engineering definition, pick the way a customer would actually describe it.',
  },
  relationship: {
    label: 'Relationship',
    title: 'Name the connection',
    description: 'Two concepts and the link between them. Say what one actually does to the other.',
  },
  ranking: {
    label: 'Order of magnitude',
    title: 'Put them in order',
    description: 'Rank four things by latency, cost or blast radius. No definition to recall, only a sense of scale.',
  },
  annotate: {
    label: 'Label the screen',
    title: 'Name the parts',
    description: 'A mock interface with its parts numbered. Put the right name on each one.',
  },
};

/**
 * A stable one-character token per mode, for encoding a drill into a short
 * code. Deliberately explicit rather than an index into `quizModes`: adding a
 * mode must never change what an existing code means.
 */
export const quizModeToken: Record<QuizMode, string> = {
  definition: 'd',
  reverse: 'r',
  example: 'x',
  pitfall: 'p',
  scenario: 's',
  'odd-one-out': 'o',
  sequence: 'q',
  recall: 'c',
  'false-claim': 'f',
  translate: 't',
  relationship: 'l',
  ranking: 'k',
  annotate: 'a',
};

export const quizModeByToken = new Map(
  (Object.entries(quizModeToken) as [QuizMode, string][]).map(([mode, token]) => [token, mode]),
);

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

  // Full rounds first, then the remainder handed out at random. Taking the
  // remainder off the front of the list (`index % enabled.length`) meant that
  // whenever the question count was not a multiple of the mode count, the same
  // leading modes got the extra slots every single drill and the tail of the
  // list was permanently under-represented.
  const slots: QuizMode[] = [];
  for (let round = 0; round < Math.floor(count / enabled.length); round += 1) slots.push(...enabled);
  const remainder = count - slots.length;
  if (remainder > 0) slots.push(...sample(enabled, remainder, rng));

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

    // `canBuild` gates on the term alone, but some modes also need something
    // from the rest of the pool (a distant term to draw a false claim from).
    // Walk candidates until one actually builds instead of losing the slot.
    let built: Question | null = null;
    for (const candidate of ranked) {
      if (used.has(candidate.id) || !canBuild(mode, candidate)) continue;
      built = buildForMode(mode, candidate, terms, rng);
      if (built) break;
    }
    if (!built) continue;
    questions.push(built);
    used.add(built.term.id);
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
    case 'false-claim':
      return trueStatements(term).length >= 3;
    case 'translate':
      // The customer-language option has to stand on its own: if it names the
      // concept it is describing, matching it to the definition is a word hunt.
      return typeof term.scenario === 'string' && plainProse(term.scenario, term) !== null;
    case 'relationship':
      return relationsFor(term.id).length > 0;
    case 'ranking':
      return rankingsFor(term.id).length > 0;
    case 'annotate':
      return screensFor(term.id).length > 0;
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
    case 'false-claim':
      return buildFalseClaim(term, pool, rng);
    case 'translate':
      return buildTranslate(term, pool, rng);
    case 'relationship':
      return buildRelationship(term, pool, rng);
    case 'ranking':
      return buildRanking(term, rng);
    case 'annotate':
      return buildAnnotate(term, pool, rng);
    default:
      return null;
  }
}

/**
 * Four things and an axis to sort them on.
 *
 * Unlike a sequence, the order is not a pipeline anyone wrote down — it is a
 * claim about how big things are, so each position carries a note explaining
 * the gap. The notes are withheld until the learner commits; handing them over
 * first would hand over the ordering.
 */
function buildRanking(term: Term, rng: Rng): SequenceQuestion | null {
  const sets = rankingsFor(term.id);
  if (sets.length === 0) return null;
  const set = pick(sets, rng);
  const answer = set.items.map((item) => item.label);
  if (answer.length < 3 || new Set(answer).size !== answer.length) return null;

  let shuffled = shuffle(answer, rng);
  let guard = 0;
  while (shuffled.every((label, index) => label === answer[index]) && guard < 8) {
    shuffled = shuffle(answer, rng);
    guard += 1;
  }

  return {
    kind: 'sequence',
    id: `ranking:${set.id}`,
    mode: 'ranking',
    term,
    lead: 'No definition to recall here — only a sense of scale.',
    prompt: set.prompt,
    shuffled,
    answer,
    notes: set.items.map((item) => item.note),
  };
}

/**
 * A screen, its parts numbered, and a bank of names to place on them.
 *
 * The decoys matter as much as the answers: without a couple of plausible
 * names that are *not* on this screen, the last marker is free once the others
 * are placed, and the puzzle grades elimination rather than recognition. They
 * are drawn from the same category, so every wrong option is a thing somebody
 * might genuinely mistake this part for.
 */
function buildAnnotate(term: Term, pool: Term[], rng: Rng): AnnotateQuestion | null {
  const screens = screensFor(term.id);
  if (screens.length === 0) return null;
  const screen = pick(screens, rng);

  const targets: AnnotateQuestion['targets'] = [];
  for (const region of screen.regions) {
    const regionTerm = pool.find((candidate) => candidate.id === region.termId);
    // A filtered drill must not ask for a concept it has filtered out.
    if (!regionTerm) return null;
    targets.push({ region, termId: regionTerm.id, title: regionTerm.title });
  }
  if (targets.length < 4) return null;

  const onScreen = new Set(targets.map((target) => target.termId));
  const decoys: string[] = [];
  for (const candidate of pickDistractors(term, pool, rng, 10)) {
    if (onScreen.has(candidate.id) || decoys.includes(candidate.title)) continue;
    decoys.push(candidate.title);
    if (decoys.length === 2) break;
  }
  if (decoys.length < 2) return null;

  const answer = targets.map((target) => target.title);
  return {
    kind: 'annotate',
    id: `annotate:${screen.id}`,
    mode: 'annotate',
    term,
    lead: screen.caption,
    prompt: `Name each numbered part of "${screen.title}".`,
    screen,
    targets,
    options: shuffle([...answer, ...decoys], rng),
    answer,
  };
}

/**
 * Which verb connects two concepts.
 *
 * The pair is drawn from the authored typed edges, and both ends must be inside
 * the current pool — a focused drill on one category should not quiz you on a
 * link to something it has filtered out. Distractor verbs are the other
 * relationship kinds, so every wrong answer is a coherent claim about the same
 * pair rather than a nonsense string.
 */
function buildRelationship(term: Term, pool: Term[], rng: Rng): RelationQuestion | null {
  const inPool = new Map(pool.map((candidate) => [candidate.id, candidate]));
  const usable = relationsFor(term.id).filter((item) => inPool.has(item.from) && inPool.has(item.to));
  if (usable.length === 0) return null;

  const edge = pick(usable, rng);
  const fromTitle = inPool.get(edge.from)?.title;
  const toTitle = inPool.get(edge.to)?.title;
  if (!fromTitle || !toTitle) return null;

  const distractors = sample(relationKinds.filter((kind) => kind !== edge.rel), 3, rng);
  if (distractors.length < 3) return null;

  return {
    kind: 'relation',
    id: `relationship:${edge.from}:${edge.to}`,
    mode: 'relationship',
    term,
    lead: 'These two concepts are connected. Say how.',
    prompt: `${fromTitle} \u2192 ${toTitle}`,
    edge,
    fromTitle,
    toTitle,
    options: shuffle([edge.rel, ...distractors], rng),
    answer: edge.rel,
  };
}

/**
 * Prose that can be shown next to a concept without giving the game away.
 *
 * `hideTitle` blanks a term's own name out of its prose, which is right for a
 * single prompt but wrong for a list of statements: if the true ones carry
 * `____` and the false one does not, the blank *is* the answer. So statements
 * used in a set are the ones that never needed blanking in the first place.
 */
function plainProse(text: string, ...against: Term[]): string | null {
  const trimmed = text.trim();
  if (trimmed.length === 0) return null;
  for (const term of against) {
    if (hideTitle(trimmed, term) !== trimmed) return null;
  }
  return trimmed;
}

/** Statements that are true of a term and never name it. Order is stable. */
export function trueStatements(term: Term): string[] {
  const candidates = [term.definition, term.whyItMatters, term.example, term.pitfall];
  const out: string[] = [];
  for (const candidate of candidates) {
    const plain = plainProse(candidate, term);
    if (plain && !out.includes(plain)) out.push(plain);
  }
  return out;
}

/**
 * Three true statements about a concept and one that is not.
 *
 * The false claim is genuine prose about a *different* concept, drawn from
 * another category and never from a term this one links to. That is what makes
 * it honestly false rather than merely reworded: it describes something else.
 * Related terms are excluded because a neighbour's claim is too often true of
 * both, which would make the question unanswerable rather than hard.
 */
function buildFalseClaim(term: Term, pool: Term[], rng: Rng): ChoiceQuestion | null {
  const truths = sample(trueStatements(term), 3, rng);
  if (truths.length < 3) return null;

  const linked = new Set(term.related);
  const distant = pool.filter(
    (candidate) => candidate.id !== term.id && candidate.category !== term.category && !linked.has(candidate.id),
  );

  for (const source of shuffle(distant, rng)) {
    const claims = shuffle([source.definition, source.whyItMatters, source.example], rng);
    for (const claim of claims) {
      // Blank-free against both ends: its own name would identify the source,
      // the subject's name would make a false claim read as a true one.
      const plain = plainProse(claim, source, term);
      if (!plain || truths.includes(plain)) continue;
      return {
        kind: 'choice',
        id: `false-claim:${term.id}:${source.id}`,
        mode: 'false-claim',
        term,
        lead: 'Three of these are true of this concept. One is not.',
        prompt: term.title,
        options: shuffle([plain, ...truths], rng),
        answer: plain,
      };
    }
  }
  return null;
}

/**
 * Engineering register in, customer register out.
 *
 * The inverse of `scenario`: instead of decoding what a customer said, you have
 * to produce the sentence they would have said. Options are other terms'
 * authored scenarios, so every wrong answer is a real thing a customer might
 * say about something else — which is exactly the mistake worth catching.
 */
function buildTranslate(term: Term, pool: Term[], rng: Rng): ChoiceQuestion | null {
  const answer = term.scenario ? plainProse(term.scenario, term) : null;
  const definition = plainProse(term.definition, term) ?? hideTitle(term.definition, term);
  if (!answer) return null;

  const distractors: string[] = [];
  for (const candidate of pickDistractors(term, pool, rng, 8)) {
    const scenario = candidate.scenario ? plainProse(candidate.scenario, candidate, term) : null;
    if (!scenario || scenario === answer || distractors.includes(scenario)) continue;
    distractors.push(scenario);
    if (distractors.length === 3) break;
  }
  if (distractors.length < 3) return null;

  return {
    kind: 'choice',
    id: `translate:${term.id}`,
    mode: 'translate',
    term,
    lead: 'You would say this to an engineer. Which version says it to a customer?',
    prompt: definition,
    options: shuffle([answer, ...distractors], rng),
    answer,
  };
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
  if (question.kind === 'choice' || question.kind === 'relation') return response === question.answer;
  if (question.kind === 'sequence' || question.kind === 'annotate') {
    return Array.isArray(response) && response.length === question.answer.length && response.every((step, index) => step === question.answer[index]);
  }
  // Free recall is self-graded; the UI supplies the verdict.
  return response === true;
}

/**
 * Which review records one answer should move, and in which direction.
 *
 * Every kind but one tests a single concept, so this is the identity: one
 * outcome against `question.term`. A labelled screen is the exception — it
 * tests five or six concepts in one answer, and collapsing that onto the
 * anchor would throw away exactly the signal worth keeping. Calling a popover
 * a dropdown should move both records, and it does.
 *
 * `isCorrect` stays whole-question, so the drill score and the visible verdict
 * are unchanged: you can be marked Missed on a screen and still have five of
 * six concepts recorded correct, which is the truth about what happened.
 */
export function gradedOutcomes(question: Question, response: unknown): { termId: string; correct: boolean }[] {
  if (question.kind !== 'annotate') {
    return [{ termId: question.term.id, correct: isCorrect(question, response) }];
  }
  const placed = Array.isArray(response) ? (response as (string | undefined)[]) : [];
  return question.targets.map((target, index) => ({
    termId: target.termId,
    correct: placed[index] === target.title,
  }));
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
