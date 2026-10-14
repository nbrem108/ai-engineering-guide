import { describe, expect, it } from 'vitest';
import { causalLoops, kindOf, loopById, loopKindTermId, type LoopEffect } from '../data/loops';
import { buildLoopPuzzle, gradedTerms, gradeLoop, loopStandings, suggestLoop } from './loops';
import { createRecord, review, type ReviewRecord } from './srs';

const correctEffects = (id: string): LoopEffect[] => loopById.get(id)!.links.map((link) => link.effect);
const flip = (effect: LoopEffect): LoopEffect => (effect === 'rises' ? 'falls' : 'rises');

function known(termId: string): ReviewRecord {
  let record = createRecord(termId);
  for (let i = 0; i < 8; i += 1) record = review(record, 5);
  return record;
}

describe('the kind of a loop', () => {
  it('is reinforcing with an even number of falling links, balancing with an odd one', () => {
    const timeouts = loopById.get('timeouts-under-load')!;
    const debt = loopById.get('never-time-to-clean-up')!;
    const fleet = loopById.get('holding-a-fleet-at-target')!;
    expect(kindOf(timeouts)).toBe('reinforcing');
    expect(kindOf(debt)).toBe('reinforcing');
    expect(kindOf(fleet)).toBe('balancing');
  });
});

describe('building a puzzle', () => {
  it('walks every link exactly once, each joining a node to the next', () => {
    for (const loop of causalLoops) {
      const puzzle = buildLoopPuzzle(loop)!;
      expect(puzzle.steps.map((step) => step.link).sort(), loop.id).toEqual(loop.links.map((_, index) => index));
      for (const step of puzzle.steps) {
        expect(step.from).toBe(loop.nodes[step.link].label);
        expect(step.to).toBe(loop.nodes[(step.link + 1) % loop.nodes.length].label);
      }
    }
  });

  it('keeps the steps in circle order from wherever it starts', () => {
    const puzzle = buildLoopPuzzle(loopById.get('timeouts-under-load')!, 'x')!;
    for (let i = 1; i < puzzle.steps.length; i += 1) expect(puzzle.steps[i].from).toBe(puzzle.steps[i - 1].to);
  });

  it('is deterministic for a seed and varies across seeds', () => {
    const loop = loopById.get('timeouts-under-load')!;
    expect(buildLoopPuzzle(loop, 'a')).toEqual(buildLoopPuzzle(loop, 'a'));
    const starts = new Set(Array.from({ length: 24 }, (_, i) => buildLoopPuzzle(loop, `seed-${i}`)!.steps[0].link));
    expect(starts.size).toBeGreaterThan(1);
  });
});

describe('grading', () => {
  it('marks everything right for the right answer', () => {
    for (const loop of causalLoops) {
      const puzzle = buildLoopPuzzle(loop)!;
      const results = gradeLoop(puzzle, { effects: correctEffects(loop.id), kind: kindOf(loop) });
      expect(results.every((result) => result.correct), loop.id).toBe(true);
    }
  });

  it('moves one record per concept, including the loop concept', () => {
    for (const loop of causalLoops) {
      const puzzle = buildLoopPuzzle(loop)!;
      const results = gradeLoop(puzzle, { effects: [], kind: undefined });
      const ids = results.map((result) => result.termId);
      expect(new Set(ids).size, loop.id).toBe(ids.length);
      expect(ids).toContain(loopKindTermId[kindOf(loop)]);
      expect(ids.sort()).toEqual(gradedTerms(loop).map((term) => term.id).sort());
      expect(results.every((result) => !result.correct)).toBe(true);
    }
  });

  it('grades the kind separately from the links', () => {
    const loop = loopById.get('holding-a-fleet-at-target')!;
    const puzzle = buildLoopPuzzle(loop)!;
    const results = gradeLoop(puzzle, { effects: correctEffects(loop.id), kind: 'reinforcing' });
    expect(results.find((result) => result.termId === 'balancing-loop')?.correct).toBe(false);
    expect(results.filter((result) => result.termId !== 'balancing-loop').every((result) => result.correct)).toBe(true);
  });

  it('marks only the concept whose link was traced wrong', () => {
    const loop = loopById.get('timeouts-under-load')!;
    const effects = correctEffects(loop.id);
    effects[1] = flip(effects[1]);
    const results = gradeLoop(buildLoopPuzzle(loop)!, { effects, kind: 'reinforcing' });
    const wrong = results.filter((result) => !result.correct).map((result) => result.termId);
    expect(wrong).toEqual([loop.links[1].termId]);
  });

  // The same idea tested twice: half right is not knowing it.
  it('needs every link a concept appears on to be right', () => {
    const loop = { ...loopById.get('a-slow-consumer')! };
    loop.links = loop.links.map((link, index) => (index === 2 ? { ...link, termId: loop.links[0].termId } : link));
    const effects = loop.links.map((link) => link.effect);
    effects[2] = flip(effects[2]);
    const results = gradeLoop(buildLoopPuzzle(loop)!, { effects, kind: kindOf(loop) });
    expect(results.find((result) => result.termId === loop.links[0].termId)?.correct).toBe(false);
  });
});

describe('standings', () => {
  it('reads progress back out of the review records', () => {
    const loop = loopById.get('turning-work-away')!;
    const records = Object.fromEntries(gradedTerms(loop).map((term) => [term.id, known(term.id)]));
    const standing = loopStandings(records).find((item) => item.loop.id === loop.id)!;
    expect(standing.known).toBe(standing.total);
  });

  it('suggests a loop that is not yet known', () => {
    const solved = loopById.get('turning-work-away')!;
    const records = Object.fromEntries(gradedTerms(solved).map((term) => [term.id, known(term.id)]));
    expect(suggestLoop(records)?.id).not.toBe(solved.id);
    expect(suggestLoop({})).not.toBeNull();
  });
});
