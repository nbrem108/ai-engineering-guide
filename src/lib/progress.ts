import type { Category, FdeTrack, Term } from '../data/types';
import type { LearningPath } from '../data/types';
import { bandOf, masteryOf, type MasteryBand, type ReviewRecord } from './srs';
import type { StudyState } from './storage';

export type GroupProgress<T extends string> = {
  key: T;
  total: number;
  studied: number;
  mastery: number;
  bands: Record<MasteryBand, number>;
};

const emptyBands = (): Record<MasteryBand, number> => ({ unseen: 0, shaky: 0, learning: 0, solid: 0, mastered: 0 });

function summarise<T extends string>(key: T, group: Term[], records: Record<string, ReviewRecord>): GroupProgress<T> {
  const bands = emptyBands();
  let masterySum = 0;
  let studied = 0;
  for (const term of group) {
    const record = records[term.id];
    bands[bandOf(record)] += 1;
    masterySum += masteryOf(record);
    if (record && record.seen > 0) studied += 1;
  }
  return {
    key,
    total: group.length,
    studied,
    mastery: group.length === 0 ? 0 : masterySum / group.length,
    bands,
  };
}

export function progressByCategory(terms: Term[], records: Record<string, ReviewRecord>): GroupProgress<Category>[] {
  const groups = new Map<Category, Term[]>();
  for (const term of terms) {
    const list = groups.get(term.category) ?? [];
    list.push(term);
    groups.set(term.category, list);
  }
  return [...groups.entries()]
    .map(([category, group]) => summarise(category, group, records))
    .sort((a, b) => a.mastery - b.mastery || a.key.localeCompare(b.key));
}

export function progressByTrack(terms: Term[], records: Record<string, ReviewRecord>): GroupProgress<FdeTrack>[] {
  const groups = new Map<FdeTrack, Term[]>();
  for (const term of terms) {
    if (!term.fdeTrack) continue;
    const list = groups.get(term.fdeTrack) ?? [];
    list.push(term);
    groups.set(term.fdeTrack, list);
  }
  return [...groups.entries()]
    .map(([track, group]) => summarise(track, group, records))
    .sort((a, b) => a.mastery - b.mastery || a.key.localeCompare(b.key));
}

export function overallProgress(terms: Term[], records: Record<string, ReviewRecord>) {
  const bands = emptyBands();
  let masterySum = 0;
  for (const term of terms) {
    bands[bandOf(records[term.id])] += 1;
    masterySum += masteryOf(records[term.id]);
  }
  return {
    total: terms.length,
    studied: terms.length - bands.unseen,
    mastery: terms.length === 0 ? 0 : masterySum / terms.length,
    bands,
  };
}

/** Terms answered wrong while the learner was certain: the highest-value fixes. */
export function misconceptions(terms: Term[], records: Record<string, ReviewRecord>): Term[] {
  return terms.filter((term) => records[term.id]?.misconception);
}

export function dueTerms(terms: Term[], records: Record<string, ReviewRecord>, now = Date.now()): Term[] {
  return terms
    .filter((term) => {
      const record = records[term.id];
      return record ? record.dueAt <= now : false;
    })
    .sort((a, b) => (records[a.id]?.dueAt ?? 0) - (records[b.id]?.dueAt ?? 0));
}

export function unseenTerms(terms: Term[], records: Record<string, ReviewRecord>): Term[] {
  return terms.filter((term) => !records[term.id] || records[term.id].seen === 0);
}

export type PathProgress = {
  path: LearningPath;
  total: number;
  mastered: number;
  percent: number;
  /** Index of the first stage that is not yet complete, or -1 when finished. */
  currentStage: number;
  stages: { title: string; goal: string; total: number; mastered: number; termIds: string[] }[];
};

export function pathProgress(path: LearningPath, records: Record<string, ReviewRecord>): PathProgress {
  const stages = path.stages.map((stage) => ({
    title: stage.title,
    goal: stage.goal,
    termIds: stage.termIds,
    total: stage.termIds.length,
    mastered: stage.termIds.filter((id) => masteryOf(records[id]) >= 0.6).length,
  }));
  const total = stages.reduce((sum, stage) => sum + stage.total, 0);
  const mastered = stages.reduce((sum, stage) => sum + stage.mastered, 0);
  return {
    path,
    total,
    mastered,
    percent: total === 0 ? 0 : Math.round((mastered / total) * 100),
    currentStage: stages.findIndex((stage) => stage.mastered < stage.total),
    stages,
  };
}

/** Last 12 weeks of activity, oldest first, for the contribution-style grid. */
export function activityGrid(state: StudyState, days = 84, now = Date.now()) {
  const out: { day: string; count: number }[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(now - offset * 86_400_000);
    const key = `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}-${`${date.getDate()}`.padStart(2, '0')}`;
    out.push({ day: key, count: state.history[key] ?? 0 });
  }
  return out;
}

/**
 * The path worth resuming: the furthest-along one that is not finished, so the
 * Today view continues something rather than offering a fresh start every
 * morning. With nothing started, the first path is the way in.
 */
export function suggestPath(paths: LearningPath[], records: Record<string, ReviewRecord>): PathProgress | null {
  const progress = paths.map((path) => pathProgress(path, records));
  const open = progress.filter((item) => item.currentStage !== -1);
  if (open.length === 0) return null;
  return open.reduce((best, item) => (item.percent > best.percent ? item : best), open[0]);
}
