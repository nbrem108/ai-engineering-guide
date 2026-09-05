import { describe, expect, it } from 'vitest';
import { screensFor } from '../data/screens';
import { categories, termById, terms } from '../data/terms';
import { rankingSets, rankingsFor } from '../data/rankings';
import { relationKinds, relationsFor, typedEdges } from '../data/relations';
import {
  buildDrill,
  hideTitle,
  canBuild,
  gradedOutcomes,
  isCorrect,
  quizModes,
  scoreDrill,
  trueStatements,
  type ChoiceQuestion,
  type Question,
  type QuizMode,
  type SequenceQuestion,
} from './quiz';
import { createRecord, review } from './srs';

const choices = (questions: Question[]) => questions.filter((q): q is ChoiceQuestion => q.kind === 'choice');

/**
 * Modes that cannot be built inside a single-category drill for a structural
 * reason, not for want of content. Adding to this list is a claim that needs
 * an argument, and a positive test elsewhere proving the mode still works.
 */
const structurallyExempt: QuizMode[] = ['odd-one-out', 'false-claim', 'annotate'];

describe('buildDrill', () => {
  it('returns the requested number of questions', () => {
    expect(buildDrill({ terms, count: 10, seed: 'a' })).toHaveLength(10);
  });

  it('produces a different drill for a different seed', () => {
    const a = buildDrill({ terms, count: 10, seed: 'monday' }).map((q) => q.id);
    const b = buildDrill({ terms, count: 10, seed: 'tuesday' }).map((q) => q.id);
    expect(a).not.toEqual(b);
  });

  it('is reproducible for the same seed', () => {
    const a = buildDrill({ terms, count: 10, seed: 'same' }).map((q) => q.id);
    const b = buildDrill({ terms, count: 10, seed: 'same' }).map((q) => q.id);
    expect(a).toEqual(b);
  });

  // Regression: the previous builder sorted alphabetically and sliced, so only
  // the first eight terms of the catalog were ever reachable.
  it('reaches deep into the catalog across sessions, not just the alphabetical head', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 60; i += 1) {
      for (const question of buildDrill({ terms, count: 10, seed: `session-${i}` })) seen.add(question.term.id);
    }
    expect(seen.size).toBeGreaterThan(150);
  });

  // Regression: the answer used to sit at a fixed position per question index.
  it('spreads the correct answer across every option slot', () => {
    const positions = new Map<number, number>();
    for (let i = 0; i < 40; i += 1) {
      for (const question of choices(buildDrill({ terms, count: 10, seed: `pos-${i}`, modes: ['definition'] }))) {
        const at = question.options.indexOf(question.answer);
        positions.set(at, (positions.get(at) ?? 0) + 1);
      }
    }
    expect([...positions.keys()].sort()).toEqual([0, 1, 2, 3]);
    const counts = [...positions.values()];
    expect(Math.min(...counts) / Math.max(...counts)).toBeGreaterThan(0.5);
  });

  // Regression: scenario mode used to fall back to all terms while keeping its
  // own prompt template, rendering the literal string "undefined" to the user.
  it('never leaks an uninterpolated value into a prompt, lead, or option', () => {
    // Every string the drill shows must be text somebody actually authored,
    // not a template that swallowed an undefined field.
    const authored = new Set<string>();
    for (const term of terms) {
      authored.add(term.title);
      authored.add(term.definition);
      authored.add(term.example);
      authored.add(term.pitfall);
      authored.add(term.whyItMatters);
      // Prose options may carry the term's own name blanked out; nothing else.
      authored.add(hideTitle(term.definition, term));
      authored.add(hideTitle(term.pitfall, term));
      // Statement-set modes use prose verbatim, trimmed, and never blanked.
      for (const prose of [term.definition, term.example, term.pitfall, term.whyItMatters, term.scenario]) {
        if (prose) authored.add(prose.trim());
      }
      if (term.scenario) authored.add(term.scenario);
      for (const step of term.visual?.steps ?? []) authored.add(step);
    }
    const interpolationLeak = /(^|[:\s])(undefined|null)\s*$/;

    for (let i = 0; i < 30; i += 1) {
      for (const question of buildDrill({ terms, count: 12, seed: `undef-${i}` })) {
        expect(question.prompt.trim().length).toBeGreaterThan(0);
        expect(question.lead.trim().length).toBeGreaterThan(0);
        expect(question.prompt).not.toMatch(interpolationLeak);
        expect(question.lead).not.toMatch(interpolationLeak);
        if (question.kind === 'choice') {
          for (const option of question.options) {
            expect(option.trim().length).toBeGreaterThan(0);
            expect(authored.has(option), `option not authored: ${option}`).toBe(true);
          }
        }
      }
    }
  });

  it('never shows the answer term\'s own name inside a prompt or prose option', () => {
    const wordsOf = (title: string) =>
      title.split(/[^A-Za-z0-9]+/).filter((word) => word.length >= 4 || /^[A-Z0-9]{2,}$/.test(word));
    for (let i = 0; i < 20; i += 1) {
      for (const question of choices(buildDrill({ terms, count: 12, seed: `leak-${i}`, modes: ['definition', 'reverse', 'example', 'pitfall'] }))) {
        const words = wordsOf(question.term.title);
        // Prompt modes: the prose about the term. Prose modes: the term's own option. Distractors may say anything.
        const haystack = question.mode === 'definition' || question.mode === 'example' ? question.prompt : question.answer;
        for (const word of words) {
          expect(haystack.toLowerCase(), `${question.mode}:${question.term.id} leaks "${word}"`).not.toMatch(new RegExp(`\\b${word.toLowerCase()}(es|s)?\\b`));
        }
      }
    }
  });

  it('only builds scenario questions from terms that actually have one', () => {
    for (let i = 0; i < 20; i += 1) {
      const questions = buildDrill({ terms, count: 8, seed: `sc-${i}`, modes: ['scenario'] });
      expect(questions.length).toBeGreaterThan(0);
      for (const question of questions) {
        expect(question.term.scenario).toBeTruthy();
        expect(question.prompt).toBe(hideTitle(question.term.scenario as string, question.term));
      }
    }
  });

  it('only builds sequence questions from terms that have enough steps', () => {
    const questions = buildDrill({ terms, count: 6, seed: 'seq', modes: ['sequence'] });
    expect(questions.length).toBeGreaterThan(0);
    for (const question of questions) {
      expect(question.kind).toBe('sequence');
      expect(question.mode).toBe('sequence');
      const sequence = question as SequenceQuestion;
      expect(sequence.answer.length).toBeGreaterThanOrEqual(3);
      expect([...sequence.shuffled].sort()).toEqual([...sequence.answer].sort());
      expect(sequence.shuffled).not.toEqual(sequence.answer);
    }
  });

  describe('labelling a screen', () => {
    const annotate = (seed: string) =>
      buildDrill({ terms, count: 4, seed, modes: ['annotate'] }).filter(
        (q): q is Extract<Question, { kind: 'annotate' }> => q.kind === 'annotate',
      );

    it('only builds from concepts that actually appear on a screen', () => {
      const built = annotate('ann-1');
      expect(built.length).toBeGreaterThan(0);
      for (const question of built) {
        expect(screensFor(question.term.id).length).toBeGreaterThan(0);
        expect(question.screen.regions.map((r) => r.termId)).toContain(question.term.id);
      }
    });

    it('asks for every region on the screen, in marker order', () => {
      for (const question of annotate('ann-2')) {
        expect(question.targets).toHaveLength(question.screen.regions.length);
        expect(question.answer).toEqual(question.targets.map((t) => t.title));
        for (const [index, target] of question.targets.entries()) {
          expect(target.region).toBe(question.screen.regions[index]);
          expect(termById.get(target.termId)?.title).toBe(target.title);
        }
      }
    });

    // Without names that are not on the screen, placing the last marker is
    // free once the others are done, and the puzzle grades elimination.
    it('offers decoys that are not on the screen', () => {
      for (const question of annotate('ann-3')) {
        const onScreen = new Set(question.answer);
        const decoys = question.options.filter((option) => !onScreen.has(option));
        expect(decoys.length).toBeGreaterThanOrEqual(2);
        expect(new Set(question.options).size).toBe(question.options.length);
        for (const title of question.answer) expect(question.options).toContain(title);
      }
    });

    // A drill filtered to one category must never ask for a concept that
    // filter has excluded — the learner would have no way to answer it.
    it('refuses a screen whose parts are not all in the pool', () => {
      const withoutPopovers = terms.filter((term) => term.id !== 'popover');
      for (let i = 0; i < 10; i += 1) {
        for (const question of buildDrill({ terms: withoutPopovers, count: 6, seed: `narrow-${i}`, modes: ['annotate'] })) {
          if (question.kind !== 'annotate') continue;
          expect(question.targets.map((t) => t.termId)).not.toContain('popover');
        }
      }
    });

    it('is only correct when every marker is right', () => {
      const [question] = annotate('ann-4');
      expect(isCorrect(question, question.answer)).toBe(true);
      const oneWrong = [...question.answer];
      oneWrong[0] = 'Not a real title';
      expect(isCorrect(question, oneWrong)).toBe(false);
      expect(isCorrect(question, [])).toBe(false);
    });
  });

  describe('gradedOutcomes', () => {
    it('reports one outcome against the term for every ordinary mode', () => {
      for (const question of buildDrill({ terms, count: 10, seed: 'graded', modes: quizModes.filter((m) => m !== 'annotate') })) {
        const outcomes = gradedOutcomes(question, question.kind === 'choice' ? question.answer : undefined);
        expect(outcomes).toHaveLength(1);
        expect(outcomes[0].termId).toBe(question.term.id);
      }
    });

    // The point of the mode: calling a popover a dropdown has to move both
    // records, not just the one the screen happens to be anchored to.
    it('reports every concept on a screen separately', () => {
      const [question] = buildDrill({ terms, count: 1, seed: 'graded-screen', modes: ['annotate'] }) as Extract<Question, { kind: 'annotate' }>[];
      expect(question.kind).toBe('annotate');

      const allRight = gradedOutcomes(question, question.answer);
      expect(allRight).toHaveLength(question.targets.length);
      expect(allRight.every((outcome) => outcome.correct)).toBe(true);
      expect(allRight.map((o) => o.termId)).toEqual(question.targets.map((t) => t.termId));

      const oneWrong = [...question.answer];
      oneWrong[1] = question.answer[0];
      const mixed = gradedOutcomes(question, oneWrong);
      expect(mixed[0].correct).toBe(true);
      expect(mixed[1].correct).toBe(false);
      expect(mixed.filter((o) => o.correct)).toHaveLength(question.targets.length - 1);
    });

    it('counts an unplaced marker as wrong rather than skipping it', () => {
      const [question] = buildDrill({ terms, count: 1, seed: 'graded-partial', modes: ['annotate'] }) as Extract<Question, { kind: 'annotate' }>[];
      const outcomes = gradedOutcomes(question, [question.answer[0]]);
      expect(outcomes).toHaveLength(question.targets.length);
      expect(outcomes[0].correct).toBe(true);
      expect(outcomes.slice(1).every((o) => o.correct)).toBe(false);
    });
  });

  it('gives every question four distinct options', () => {
    for (const question of choices(buildDrill({ terms, count: 20, seed: 'opts' }))) {
      expect(question.options).toHaveLength(4);
      expect(new Set(question.options).size).toBe(4);
      expect(question.options).toContain(question.answer);
    }
  });

  it('never repeats a term inside one drill', () => {
    const ids = buildDrill({ terms, count: 20, seed: 'dupes' }).map((q) => q.term.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('supports every declared mode against the real catalog', () => {
    for (const mode of quizModes) {
      const questions = buildDrill({ terms, count: 4, seed: `mode-${mode}`, modes: [mode] });
      expect(questions.length, `mode ${mode} produced nothing`).toBeGreaterThan(0);
      for (const question of questions) expect(question.mode).toBe(mode);
    }
  });

  // Free recall can be built from any term while sequence needs a visual, so a
  // per-term mode pick used to skew heavily toward the permissive modes.
  it('spreads question types evenly rather than favouring permissive modes', () => {
    const counts = new Map<string, number>();
    for (let i = 0; i < 25; i += 1) {
      for (const question of buildDrill({ terms, count: 16, seed: `mix-${i}` })) {
        counts.set(question.mode, (counts.get(question.mode) ?? 0) + 1);
      }
    }
    expect(counts.size).toBe(quizModes.length);
    const values = [...counts.values()];
    expect(Math.min(...values) / Math.max(...values)).toBeGreaterThan(0.6);
  });

  // Regression: a drill filtered to one category used to collapse into
  // recognition. "LLMs & Prompting" carried nine terms, no visual, no ranking
  // set and few typed edges, so four of the twelve modes could not be built
  // from it at all and the learner saw the same definition question every
  // session.
  //
  // Three modes are excluded, each for a structural reason rather than a
  // content gap. `odd-one-out` needs a second category to draw an outlier
  // from, and a `false-claim` is only honestly false when it comes from one —
  // neither can ever be built inside a single-category filter. `annotate`
  // needs an authored mock screen, and a screen is an interface artifact:
  // there is no wireframe that teaches Saga. It is asserted separately below
  // against the category it does belong to.
  it('lets every category support every mode that does not need a second one', () => {
    const withinCategory = quizModes.filter((mode) => !structurallyExempt.includes(mode));
    const thin: string[] = [];
    for (const category of categories) {
      const pool = terms.filter((term) => term.category === category);
      expect(pool.length, category).toBeGreaterThanOrEqual(6);
      for (const mode of withinCategory) {
        if (!pool.some((term) => canBuild(mode, term))) thin.push(`${category} cannot build ${mode}`);
      }
    }
    expect(thin).toEqual([]);
  });

  // The gate above only asks whether one term could support a mode. This asks
  // whether a real drill over that category actually produces it.
  it('actually produces those modes when a category is drilled on its own', () => {
    const withinCategory = quizModes.filter((mode) => !structurallyExempt.includes(mode));
    const missing: string[] = [];
    for (const category of categories) {
      const pool = terms.filter((term) => term.category === category);
      const seen = new Set<QuizMode>();
      for (let i = 0; i < 8; i += 1) {
        for (const question of buildDrill({ terms: pool, count: 12, seed: `${category}-${i}` })) seen.add(question.mode);
      }
      for (const mode of withinCategory) if (!seen.has(mode)) missing.push(`${category} never drew ${mode}`);
    }
    expect(missing).toEqual([]);
  });

  // The exemption above is only honest if the mode is drillable somewhere. A
  // screen is an interface artifact, so this is the category that owes it.
  it('draws the screen-labelling mode when the interface category is drilled', () => {
    const pool = terms.filter((term) => term.category === 'UI Patterns & Design');
    const seen = new Set<QuizMode>();
    for (let i = 0; i < 8; i += 1) {
      for (const question of buildDrill({ terms: pool, count: 12, seed: `ui-${i}` })) seen.add(question.mode);
    }
    expect(seen.has('annotate')).toBe(true);
  });

  it('builds an odd-one-out whose answer really is from another category', () => {
    for (const question of choices(buildDrill({ terms, count: 6, seed: 'odd', modes: ['odd-one-out'] }))) {
      const named = question.options.map((title) => terms.find((t) => t.title === title));
      const outlier = terms.find((t) => t.title === question.answer);
      const others = named.filter((t) => t && t.title !== question.answer);
      expect(new Set(others.map((t) => t?.category)).size).toBe(1);
      expect(others[0]?.category).not.toBe(outlier?.category);
    }
  });

  it('weights selection toward terms the learner is weak on', () => {
    const weakIds = terms.slice(0, 12).map((t) => t.id);
    const records: Record<string, ReturnType<typeof createRecord>> = {};
    for (const term of terms) {
      let record = createRecord(term.id);
      // Everything is well known except the designated weak set.
      if (!weakIds.includes(term.id)) for (let i = 0; i < 6; i += 1) record = review(record, 5);
      else record = review(record, 0);
      records[term.id] = record;
    }
    let weakHits = 0;
    let total = 0;
    for (let i = 0; i < 30; i += 1) {
      for (const question of buildDrill({ terms, count: 10, seed: `weak-${i}`, records, modes: ['definition'] })) {
        total += 1;
        if (weakIds.includes(question.term.id)) weakHits += 1;
      }
    }
    // 12 of 255 terms is under 5% by chance; weighting should far exceed that.
    expect(weakHits / total).toBeGreaterThan(0.2);
  });

  it('returns nothing rather than guessing when given no terms', () => {
    expect(buildDrill({ terms: [], count: 5, seed: 'empty' })).toEqual([]);
    expect(buildDrill({ terms, count: 5, seed: 'x', modes: [] })).toEqual([]);
  });

  it('copes with a filter narrowed to a handful of terms', () => {
    const few = terms.slice(0, 5);
    const questions = buildDrill({ terms: few, count: 10, seed: 'few' });
    expect(questions.length).toBeGreaterThan(0);
    for (const question of choices(questions)) expect(new Set(question.options).size).toBe(4);
  });
});

describe('spot the false claim', () => {
  const build = (seed: string) => choices(buildDrill({ terms, count: 8, seed, modes: ['false-claim'] }));

  it('builds only from terms with enough statements that never name themselves', () => {
    for (const question of build('fc-1')) expect(trueStatements(question.term).length).toBeGreaterThanOrEqual(3);
  });

  it('makes every wrong option a true statement about the concept', () => {
    for (let i = 0; i < 12; i += 1) {
      for (const question of build(`fc-${i}`)) {
        const truths = trueStatements(question.term);
        for (const option of question.options) {
          if (option === question.answer) continue;
          expect(truths, `${question.term.id}: option is not a true statement`).toContain(option);
        }
      }
    }
  });

  it('draws the false claim from a distant concept, never a neighbour', () => {
    for (let i = 0; i < 12; i += 1) {
      for (const question of build(`fcd-${i}`)) {
        const truths = trueStatements(question.term);
        expect(truths).not.toContain(question.answer);
        const source = terms.find((t) =>
          [t.definition, t.whyItMatters, t.example].some((prose) => prose.trim() === question.answer),
        );
        expect(source, 'false claim is not authored prose').toBeTruthy();
        expect(source?.category).not.toBe(question.term.category);
        expect(question.term.related).not.toContain(source?.id);
      }
    }
  });

  // If only the true statements carry a blanked-out name, the blank is the tell.
  it('never lets a blanked-out name mark which options are the true ones', () => {
    for (let i = 0; i < 12; i += 1) {
      for (const question of build(`fcb-${i}`)) {
        for (const option of question.options) expect(option).not.toContain('____');
      }
    }
  });
});

describe('translate', () => {
  it('answers with the concept\'s own customer-language scenario', () => {
    for (let i = 0; i < 12; i += 1) {
      for (const question of choices(buildDrill({ terms, count: 8, seed: `tr-${i}`, modes: ['translate'] }))) {
        expect(question.answer).toBe(question.term.scenario?.trim());
        // Every distractor is a real scenario, so a wrong pick is a real confusion.
        const scenarios = new Set(terms.map((t) => t.scenario?.trim()).filter(Boolean));
        for (const option of question.options) expect(scenarios.has(option)).toBe(true);
      }
    }
  });

  it('never lets the customer sentence name the concept it describes', () => {
    for (let i = 0; i < 8; i += 1) {
      for (const question of choices(buildDrill({ terms, count: 8, seed: `trn-${i}`, modes: ['translate'] }))) {
        expect(question.answer).not.toContain('____');
        expect(hideTitle(question.answer, question.term)).toBe(question.answer);
      }
    }
  });
});

describe('relationship', () => {
  const build = (seed: string, pool = terms) =>
    buildDrill({ terms: pool, count: 8, seed, modes: ['relationship'] }).filter(
      (question): question is Extract<Question, { kind: 'relation' }> => question.kind === 'relation',
    );

  it('only asks about pairs somebody actually typed', () => {
    for (let i = 0; i < 10; i += 1) {
      for (const question of build(`rel-${i}`)) {
        expect(typedEdges).toContainEqual(question.edge);
        expect(question.answer).toBe(question.edge.rel);
      }
    }
  });

  it('offers four distinct verbs, one of them right', () => {
    for (const question of build('rel-opts')) {
      expect(question.options).toHaveLength(4);
      expect(new Set(question.options).size).toBe(4);
      expect(question.options).toContain(question.answer);
      for (const option of question.options) expect(relationKinds).toContain(option);
    }
  });

  it('names both ends with real titles', () => {
    for (const question of build('rel-titles')) {
      expect(termById.get(question.edge.from)?.title).toBe(question.fromTitle);
      expect(termById.get(question.edge.to)?.title).toBe(question.toTitle);
    }
  });

  // A category-filtered drill must not quiz a link to something it filtered out.
  it('never reaches outside the pool it was given', () => {
    const pool = terms.filter((term) => term.category === 'Version Control');
    const ids = new Set(pool.map((term) => term.id));
    const questions = build('rel-pool', pool);
    expect(questions.length).toBeGreaterThan(0);
    for (const question of questions) {
      expect(ids.has(question.edge.from)).toBe(true);
      expect(ids.has(question.edge.to)).toBe(true);
    }
  });

  it('grades on the verb', () => {
    const [question] = build('rel-grade');
    expect(isCorrect(question, question.answer)).toBe(true);
    expect(isCorrect(question, question.options.find((option) => option !== question.answer))).toBe(false);
  });
});

describe('ranking', () => {
  const build = (seed: string) =>
    buildDrill({ terms, count: 6, seed, modes: ['ranking'] }).filter(
      (question): question is SequenceQuestion => question.kind === 'sequence',
    );

  it('asks for an order that somebody authored', () => {
    for (let i = 0; i < 8; i += 1) {
      for (const question of build(`rank-${i}`)) {
        const set = rankingSets.find((candidate) => `ranking:${candidate.id}` === question.id);
        expect(set, question.id).toBeTruthy();
        expect(question.answer).toEqual(set?.items.map((item) => item.label));
        expect(question.mode).toBe('ranking');
      }
    }
  });

  it('never hands the puzzle over already solved', () => {
    for (let i = 0; i < 8; i += 1) {
      for (const question of build(`ranksh-${i}`)) {
        expect([...question.shuffled].sort()).toEqual([...question.answer].sort());
        expect(question.shuffled).not.toEqual(question.answer);
      }
    }
  });

  it('carries one note per position, for the reveal', () => {
    for (const question of build('ranknotes')) {
      expect(question.notes).toHaveLength(question.answer.length);
      for (const note of question.notes ?? []) expect(note.trim()).not.toBe('');
    }
  });

  it('grades on the full ordering', () => {
    const [question] = build('rankgrade');
    expect(isCorrect(question, question.answer)).toBe(true);
    expect(isCorrect(question, [...question.answer].reverse())).toBe(false);
  });
});

describe('canBuild', () => {
  it('refuses scenario mode for a term with no scenario', () => {
    // Every catalog term now carries a scenario, so strip one to test the guard.
    const { scenario: _dropped, ...without } = terms[0];
    expect(canBuild('scenario', without)).toBe(false);
  });

  it('refuses sequence mode for a term with no visual', () => {
    const without = terms.find((t) => !t.visual);
    expect(canBuild('sequence', without!)).toBe(false);
  });

  it('refuses relationship mode for a concept with no typed edge', () => {
    const untyped = terms.find((term) => relationsFor(term.id).length === 0);
    expect(untyped, 'every term is typed; the guard needs a different fixture').toBeTruthy();
    expect(canBuild('relationship', untyped!)).toBe(false);
  });

  it('refuses ranking mode for a concept with no authored set', () => {
    const without = terms.find((term) => rankingsFor(term.id).length === 0);
    expect(canBuild('ranking', without!)).toBe(false);
  });

  it('refuses false-claim mode when the prose keeps naming the concept', () => {
    const selfNaming = { ...terms[0], title: 'Widget', definition: 'A Widget widgets.', whyItMatters: 'Widget matters.', example: 'A Widget.', pitfall: 'Widget abuse.' };
    expect(canBuild('false-claim', selfNaming)).toBe(false);
  });

  it('refuses translate mode when the customer sentence names the concept', () => {
    const naming = terms.find((t) => t.scenario) as (typeof terms)[number];
    expect(canBuild('translate', { ...naming, scenario: `This is about ${naming.title}.` })).toBe(false);
  });
});

describe('scoring', () => {
  it('marks a choice question correct only on an exact match', () => {
    const [question] = choices(buildDrill({ terms, count: 1, seed: 'score', modes: ['definition'] }));
    expect(isCorrect(question, question.answer)).toBe(true);
    expect(isCorrect(question, 'something else')).toBe(false);
  });

  it('requires the full ordering for a sequence question', () => {
    const [question] = buildDrill({ terms, count: 1, seed: 'seq2', modes: ['sequence'] }) as SequenceQuestion[];
    expect(isCorrect(question, question.answer)).toBe(true);
    expect(isCorrect(question, [...question.answer].reverse())).toBe(false);
    expect(isCorrect(question, question.answer.slice(0, -1))).toBe(false);
  });

  it('takes the learner verdict for free recall', () => {
    const [question] = buildDrill({ terms, count: 1, seed: 'rec', modes: ['recall'] });
    expect(isCorrect(question, true)).toBe(true);
    expect(isCorrect(question, false)).toBe(false);
  });

  it('summarises a partially answered drill', () => {
    const questions = choices(buildDrill({ terms, count: 4, seed: 'sum', modes: ['definition'] }));
    const responses: Record<string, unknown> = {
      [questions[0].id]: questions[0].answer,
      [questions[1].id]: 'wrong',
    };
    expect(scoreDrill(questions, responses)).toEqual({ correct: 1, answered: 2, total: 4, percent: 25 });
  });
});
