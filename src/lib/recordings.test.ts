import { describe, expect, it } from 'vitest';
import {
  captureAvailable,
  clearRecordings,
  countRecordings,
  deleteRecordingsFor,
  KEEP_PER_TERM,
  prune,
  recordingsAvailable,
  recordingsFor,
  saveRecording,
} from './recordings';

const clip = (termId: string, at: number) => ({ termId, at });

describe('retention', () => {
  it('keeps the newest clips per concept and drops the rest', () => {
    const { keep, drop } = prune([clip('a', 1), clip('a', 3), clip('a', 2)], 2);
    expect(keep.map((c) => c.at)).toEqual([3, 2]);
    expect(drop.map((c) => c.at)).toEqual([1]);
  });

  it('counts each concept separately', () => {
    const { keep, drop } = prune([clip('a', 1), clip('a', 2), clip('b', 1)], 1);
    expect(keep.map((c) => `${c.termId}${c.at}`).sort()).toEqual(['a2', 'b1']);
    expect(drop).toHaveLength(1);
  });

  it('keeps everything when there is nothing to drop', () => {
    expect(prune([clip('a', 1)], KEEP_PER_TERM).drop).toEqual([]);
    expect(prune([], KEEP_PER_TERM)).toEqual({ keep: [], drop: [] });
  });

  it('never mutates what it was given', () => {
    const input = [clip('a', 1), clip('a', 2), clip('a', 3)];
    const copy = [...input];
    prune(input, 1);
    expect(input).toEqual(copy);
  });
});

// jsdom provides neither IndexedDB nor MediaRecorder, which is the same
// situation as a browser in private mode or with storage refused.
describe('when the browser cannot hold or capture clips', () => {
  it('reports both capabilities as absent rather than throwing', () => {
    expect(recordingsAvailable()).toBe(false);
    expect(captureAvailable()).toBe(false);
  });

  it('degrades every operation to a no-op', async () => {
    await expect(saveRecording('idempotency', new Blob(['x']), 3)).resolves.toBeNull();
    await expect(recordingsFor('idempotency')).resolves.toEqual([]);
    await expect(countRecordings()).resolves.toBe(0);
    await expect(deleteRecordingsFor('idempotency')).resolves.toBeUndefined();
    await expect(clearRecordings()).resolves.toBeUndefined();
  });
});
