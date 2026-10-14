import { describe, expect, it } from 'vitest';
import { learningPaths } from '../data/paths';
import { pathProgress, suggestPath } from './progress';
import { createRecord, review, type ReviewRecord } from './srs';

function known(termId: string): ReviewRecord {
  let record = createRecord(termId);
  for (let i = 0; i < 8; i += 1) record = review(record, 5);
  return record;
}

describe('suggesting a path to resume', () => {
  it('starts at the first path when nothing has been studied', () => {
    expect(suggestPath(learningPaths, {})?.path.id).toBe(learningPaths[0].id);
  });

  it('resumes the furthest-along path rather than starting a new one', () => {
    const target = learningPaths[2];
    const records = Object.fromEntries(target.stages[0].termIds.map((id) => [id, known(id)]));
    expect(suggestPath(learningPaths, records)?.path.id).toBe(target.id);
  });

  it('skips a finished path', () => {
    const done = learningPaths[0];
    const records = Object.fromEntries(done.stages.flatMap((stage) => stage.termIds).map((id) => [id, known(id)]));
    expect(pathProgress(done, records).currentStage).toBe(-1);
    expect(suggestPath(learningPaths, records)?.path.id).not.toBe(done.id);
  });

  it('returns nothing when every path is finished', () => {
    const records = Object.fromEntries(
      learningPaths.flatMap((path) => path.stages.flatMap((stage) => stage.termIds)).map((id) => [id, known(id)]),
    );
    expect(suggestPath(learningPaths, records)).toBeNull();
  });
});
