/**
 * Spoken explanations, kept locally.
 *
 * Free recall asks the learner to explain a concept and then grade themselves,
 * which is the weakest signal in the app because nobody is a fair judge of an
 * explanation they have already forgotten giving. This keeps the explanation
 * itself, so the next time the concept comes round they hear what they actually
 * said last time next to what the definition actually says.
 *
 * Nothing is transcribed, scored or uploaded — the confrontation with your own
 * past explanation is the whole mechanism, and it needs no model to work.
 *
 * This is the second module allowed to touch I/O (see `storage.ts` for the
 * first) because audio is far too large for localStorage. Every operation
 * degrades to a no-op when IndexedDB is missing or refused, exactly as
 * `storage.ts` does, so private mode loses the feature rather than the app.
 * The retention policy is a pure function so it can be tested without a
 * database.
 */

export type Recording = {
  id: string;
  termId: string;
  at: number;
  seconds: number;
  blob: Blob;
};

const DB_NAME = 'aefg.recordings.v1';
const STORE = 'clips';

/** Per concept. Two is enough for "what you said last time" and one before it. */
export const KEEP_PER_TERM = 2;

/**
 * Which clips to keep for one concept, newest first.
 *
 * Audio grows without bound otherwise, and an old clip of an explanation you
 * have since fixed is not worth the megabytes.
 */
export function prune<T extends { termId: string; at: number }>(
  recordings: T[],
  keepPerTerm = KEEP_PER_TERM,
): { keep: T[]; drop: T[] } {
  const byTerm = new Map<string, T[]>();
  for (const recording of recordings) {
    const list = byTerm.get(recording.termId) ?? [];
    list.push(recording);
    byTerm.set(recording.termId, list);
  }

  const keep: T[] = [];
  const drop: T[] = [];
  for (const list of byTerm.values()) {
    const newestFirst = [...list].sort((a, b) => b.at - a.at);
    keep.push(...newestFirst.slice(0, keepPerTerm));
    drop.push(...newestFirst.slice(keepPerTerm));
  }
  return { keep, drop };
}

/** Whether this browser can hold clips at all. */
export function recordingsAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch {
    return false;
  }
}

/** Whether this browser can capture them in the first place. */
export function captureAvailable(): boolean {
  try {
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.mediaDevices?.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined'
    );
  } catch {
    return false;
  }
}

function openDb(): Promise<IDBDatabase | null> {
  if (!recordingsAvailable()) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'id' });
          store.createIndex('termId', 'termId');
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return openDb().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) return resolve(null);
        try {
          const transaction = db.transaction(STORE, mode);
          const request = work(transaction.objectStore(STORE));
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => resolve(null);
          transaction.oncomplete = () => db.close();
        } catch {
          resolve(null);
        }
      }),
  );
}

export async function recordingsFor(termId: string): Promise<Recording[]> {
  const all = await run<Recording[]>('readonly', (store) => store.index('termId').getAll(termId));
  return (all ?? []).sort((a, b) => b.at - a.at);
}

/** Store a clip and drop anything the retention policy no longer wants. */
export async function saveRecording(termId: string, blob: Blob, seconds: number, at = Date.now()): Promise<Recording | null> {
  if (!recordingsAvailable()) return null;
  const recording: Recording = { id: `${termId}:${at}`, termId, at, seconds, blob };
  const written = await run('readwrite', (store) => store.put(recording));
  if (written === null) return null;

  const { drop } = prune(await recordingsFor(termId));
  for (const stale of drop) await run('readwrite', (store) => store.delete(stale.id));
  return recording;
}

export async function deleteRecordingsFor(termId: string): Promise<void> {
  for (const recording of await recordingsFor(termId)) {
    await run('readwrite', (store) => store.delete(recording.id));
  }
}

export async function clearRecordings(): Promise<void> {
  await run('readwrite', (store) => store.clear());
}

/** Rough count, for telling the learner what is being kept on their disk. */
export async function countRecordings(): Promise<number> {
  return (await run<number>('readonly', (store) => store.count())) ?? 0;
}
