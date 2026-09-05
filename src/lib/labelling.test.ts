import { describe, expect, it } from 'vitest';
import { mockScreens, screenById, screenTermIds } from '../data/screens';
import { termById } from '../data/terms';
import { buildPuzzle, gradePuzzle, screenStandings, suggestScreen } from './labelling';
import { createRecord, review, type ReviewRecord } from './srs';

const floating = screenById.get('floating-surfaces')!;

function known(termId: string): ReviewRecord {
  let record = createRecord(termId);
  for (let i = 0; i < 8; i += 1) record = review(record, 5);
  return record;
}

describe('building a puzzle', () => {
  it('asks for every region on the screen, in marker order', () => {
    for (const screen of mockScreens) {
      const puzzle = buildPuzzle(screen);
      expect(puzzle, screen.id).not.toBeNull();
      expect(puzzle!.targets).toHaveLength(screen.regions.length);
      expect(puzzle!.answer).toEqual(puzzle!.targets.map((target) => target.title));
      for (const [index, target] of puzzle!.targets.entries()) {
        expect(target.region).toBe(screen.regions[index]);
        expect(termById.get(target.termId)?.title).toBe(target.title);
      }
    }
  });

  // Without names that are not on the screen, the last marker is free once the
  // others are placed and the exercise grades elimination, not recognition.
  it('offers decoys that are not on the screen', () => {
    for (const screen of mockScreens) {
      const puzzle = buildPuzzle(screen)!;
      const onScreen = new Set(puzzle.answer);
      const decoys = puzzle.options.filter((option) => !onScreen.has(option));
      expect(decoys.length, screen.id).toBeGreaterThanOrEqual(2);
      expect(new Set(puzzle.options).size, screen.id).toBe(puzzle.options.length);
      for (const title of puzzle.answer) expect(puzzle.options, screen.id).toContain(title);
    }
  });

  // A decoy nothing on any screen could ever be eliminates itself, which makes
  // the puzzle easier rather than harder.
  it('prefers decoys that are things you could actually point at', () => {
    for (const screen of mockScreens) {
      const puzzle = buildPuzzle(screen)!;
      const onScreen = new Set(puzzle.answer);
      const decoyIds = puzzle.options
        .filter((option) => !onScreen.has(option))
        .map((option) => [...termById.values()].find((term) => term.title === option)?.id);
      const drawable = decoyIds.filter((id) => id && screenTermIds.has(id));
      expect(drawable.length, screen.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('draws its decoys from the same category, so a wrong option is plausible', () => {
    const puzzle = buildPuzzle(floating)!;
    const onScreen = new Set(puzzle.answer);
    for (const option of puzzle.options) {
      if (onScreen.has(option)) continue;
      const term = [...termById.values()].find((candidate) => candidate.title === option);
      expect(term?.category, option).toBe('UI Patterns & Design');
    }
  });

  // A second attempt at a screen already seen must not hand back the same
  // arrangement, or it grades memory of the bank rather than the screen.
  it('shuffles differently for a different attempt', () => {
    const first = buildPuzzle(floating, `${floating.id}-0`)!;
    const second = buildPuzzle(floating, `${floating.id}-4`)!;
    expect(second.answer).toEqual(first.answer);
    expect(second.options).not.toEqual(first.options);
  });

  it('is reproducible for the same seed', () => {
    expect(buildPuzzle(floating, 'x')!.options).toEqual(buildPuzzle(floating, 'x')!.options);
  });
});

describe('grading', () => {
  // The reason this is its own section rather than one drill answer: naming a
  // popover as a dropdown has to move both records, not one.
  it('reports every concept on the screen separately', () => {
    const puzzle = buildPuzzle(floating)!;
    const outcomes = gradePuzzle(puzzle, puzzle.answer);
    expect(outcomes).toHaveLength(puzzle.targets.length);
    expect(outcomes.every((outcome) => outcome.correct)).toBe(true);
    expect(outcomes.map((outcome) => outcome.termId)).toEqual(puzzle.targets.map((target) => target.termId));
  });

  it('marks only the parts that were placed wrongly', () => {
    const puzzle = buildPuzzle(floating)!;
    const placed = [...puzzle.answer];
    placed[1] = puzzle.answer[0];
    const outcomes = gradePuzzle(puzzle, placed);
    expect(outcomes[0].correct).toBe(true);
    expect(outcomes[1].correct).toBe(false);
    expect(outcomes.filter((outcome) => outcome.correct)).toHaveLength(puzzle.targets.length - 1);
  });

  it('counts an unplaced marker as wrong rather than skipping it', () => {
    const puzzle = buildPuzzle(floating)!;
    const outcomes = gradePuzzle(puzzle, [puzzle.answer[0]]);
    expect(outcomes).toHaveLength(puzzle.targets.length);
    expect(outcomes[0].correct).toBe(true);
    expect(outcomes.slice(1).some((outcome) => outcome.correct)).toBe(false);
  });
});

describe('standings', () => {
  // Read out of the review records rather than a "solved" flag: the question
  // is whether you could name the parts today, not whether you once could.
  it('reports nothing known on an empty record', () => {
    for (const standing of screenStandings({})) {
      expect(standing.known).toBe(0);
      expect(standing.untouched).toBe(standing.total);
      expect(standing.total).toBe(standing.screen.regions.length);
    }
  });

  it('counts a concept as named once its record says so', () => {
    const records: Record<string, ReviewRecord> = {};
    for (const region of floating.regions) records[region.termId] = known(region.termId);
    const standing = screenStandings(records).find((item) => item.screen.id === floating.id)!;
    expect(standing.known).toBe(standing.total);
    expect(standing.untouched).toBe(0);
  });

  it('suggests the screen the learner can name least of', () => {
    const records: Record<string, ReviewRecord> = {};
    for (const screen of mockScreens) {
      if (screen.id === floating.id) continue;
      for (const region of screen.regions) records[region.termId] = known(region.termId);
    }
    // Every screen but this one is fully known — though they share concepts, so
    // assert the suggestion is the weakest rather than naming it outright.
    const suggested = suggestScreen(records)!;
    const standings = screenStandings(records);
    const weakest = Math.min(...standings.map((item) => item.known / item.total));
    const suggestedStanding = standings.find((item) => item.screen.id === suggested.id)!;
    expect(suggestedStanding.known / suggestedStanding.total).toBe(weakest);
  });

  it('has something to suggest before anything is studied', () => {
    expect(suggestScreen({})).not.toBeNull();
  });
});
