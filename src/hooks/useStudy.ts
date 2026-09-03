import { useCallback, useEffect, useMemo, useState } from 'react';
import { typedEdges } from '../data/relations';
import { terms } from '../data/terms';
import { emptyCalibration } from '../lib/calibration';
import { buildGraph } from '../lib/graph';
import { createRecord, gradeFor, review, type ReviewRecord } from '../lib/srs';
import type { Confidence } from '../lib/types';
import {
  effectiveStreak,
  exportState,
  importState,
  loadState,
  registerConfidence,
  registerStudyDay,
  reviewsToday,
  saveState,
  type StudyState,
} from '../lib/storage';

/**
 * Single owner of persisted study state.
 * Every mutation writes through to localStorage so a refresh never loses work.
 */
export function useStudy() {
  const [state, setState] = useState<StudyState>(() => loadState());
  const [persistent, setPersistent] = useState(true);

  useEffect(() => {
    setPersistent(saveState(state));
  }, [state]);

  const graph = useMemo(() => buildGraph(terms, typedEdges), []);

  const recordAnswer = useCallback((termId: string, correct: boolean, confidence: Confidence) => {
    setState((current) => {
      const existing = current.records[termId] ?? createRecord(termId);
      const updated = review(existing, gradeFor(correct, confidence));
      const withAnswer = registerConfidence({ ...current, records: { ...current.records, [termId]: updated } }, confidence, correct);
      return registerStudyDay(withAnswer);
    });
  }, []);

  const toggleBookmark = useCallback((termId: string) => {
    setState((current) => ({
      ...current,
      bookmarks: current.bookmarks.includes(termId)
        ? current.bookmarks.filter((id) => id !== termId)
        : [...current.bookmarks, termId],
    }));
  }, []);

  const setDailyGoal = useCallback((goal: number) => {
    setState((current) => ({ ...current, dailyGoal: Math.max(5, Math.min(100, goal)) }));
  }, []);

  const resetProgress = useCallback(() => {
    setState(() => ({
      ...loadState(),
      records: {},
      history: {},
      streak: 0,
      longestStreak: 0,
      lastStudiedOn: null,
      calibration: emptyCalibration(),
    }));
  }, []);

  const importProgress = useCallback((raw: string) => {
    const parsed = importState(raw);
    if (parsed) setState(parsed);
    return Boolean(parsed);
  }, []);

  return {
    state,
    records: state.records as Record<string, ReviewRecord>,
    graph,
    persistent,
    streak: effectiveStreak(state),
    todayCount: reviewsToday(state),
    recordAnswer,
    toggleBookmark,
    setDailyGoal,
    resetProgress,
    importProgress,
    exportProgress: () => exportState(state),
  };
}
