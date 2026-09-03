import { useCallback, useEffect, useRef, useState } from 'react';
import {
  captureAvailable,
  recordingsAvailable,
  recordingsFor,
  saveRecording,
  type Recording,
} from '../lib/recordings';

/**
 * Capture a spoken explanation and hand back the previous one.
 *
 * The microphone stream is stopped the moment recording ends, and again on
 * unmount: a recording indicator left burning in the browser tab after the
 * learner has moved on is the kind of thing that gets a tool uninstalled.
 *
 * Object URLs are revoked as they are replaced, since a drill can walk through
 * a lot of concepts in one sitting.
 */
export type TeachBackState = {
  supported: boolean;
  recording: boolean;
  /** The clip just made, ready to play back. */
  current: { url: string; seconds: number } | null;
  /** The most recent clip from a previous session, if there is one. */
  previous: Recording | null;
  previousUrl: string | null;
  error: string | null;
  start: () => void;
  stop: () => void;
};

export function useTeachBack(termId: string): TeachBackState {
  const supported = captureAvailable() && recordingsAvailable();
  const [recording, setRecording] = useState(false);
  const [current, setCurrent] = useState<{ url: string; seconds: number } | null>(null);
  const [previous, setPrevious] = useState<Recording | null>(null);
  const [previousUrl, setPreviousUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);

  // Load the last explanation before the learner records a new one, so the
  // comparison is available the moment they finish.
  useEffect(() => {
    let live = true;
    if (!recordingsAvailable()) return;
    recordingsFor(termId).then((clips) => {
      if (!live) return;
      const latest = clips[0] ?? null;
      setPrevious(latest);
      setPreviousUrl(latest ? URL.createObjectURL(latest.blob) : null);
    });
    return () => {
      live = false;
    };
  }, [termId]);

  useEffect(() => () => { if (previousUrl) URL.revokeObjectURL(previousUrl); }, [previousUrl]);
  useEffect(() => () => { if (current) URL.revokeObjectURL(current.url); }, [current]);

  const releaseMic = useCallback(() => {
    recorder.current?.stream.getTracks().forEach((track) => track.stop());
    recorder.current = null;
  }, []);

  useEffect(() => releaseMic, [releaseMic]);

  const start = useCallback(async () => {
    if (!supported || recorder.current) return;
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const media = new MediaRecorder(stream);
      chunks.current = [];
      startedAt.current = Date.now();

      media.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.current.push(event.data);
      };
      media.onstop = () => {
        const blob = new Blob(chunks.current, { type: media.mimeType || 'audio/webm' });
        const seconds = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
        setCurrent({ url: URL.createObjectURL(blob), seconds });
        void saveRecording(termId, blob, seconds);
        releaseMic();
        setRecording(false);
      };

      recorder.current = media;
      media.start();
      setRecording(true);
    } catch {
      // Almost always a refused microphone permission. Nothing to recover.
      setError('No microphone access, so this one is spoken out loud and not kept.');
      releaseMic();
      setRecording(false);
    }
  }, [supported, termId, releaseMic]);

  const stop = useCallback(() => {
    if (recorder.current?.state === 'recording') recorder.current.stop();
  }, []);

  return { supported, recording, current, previous, previousUrl, error, start, stop };
}
