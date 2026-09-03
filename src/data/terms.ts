import { foundationsTerms } from './catalog/foundations';
import { essentialsTerms } from './catalog/essentials';
import { frontendTerms } from './catalog/frontend';
import { backendTerms } from './catalog/backend';
import { microservicesTerms } from './catalog/microservices';
import { aiTerms } from './catalog/ai';
import { practiceTerms } from './catalog/practice';
import type { Category, Difficulty, FdeTrack, Term } from './types';

export type { Category, Difficulty, FdeTrack, Term, VisualExplanation, LearningPath, PathStage } from './types';

export const terms: Term[] = [
  ...foundationsTerms,
  ...essentialsTerms,
  ...frontendTerms,
  ...backendTerms,
  ...microservicesTerms,
  ...aiTerms,
  ...practiceTerms,
];

export const termById = new Map(terms.map((term) => [term.id, term]));

/** Stable catalog position, rendered on the study card the way a plate is numbered. */
export const catalogNumber = new Map(terms.map((term, index) => [term.id, index + 1]));

export const categories = Array.from(new Set(terms.map((term) => term.category))).sort() as Category[];

export const difficulties: Difficulty[] = ['foundation', 'intermediate', 'advanced', 'field-ready'];

export const fdeTracks: FdeTrack[] = [
  'Discovery',
  'Architecture',
  'Integration',
  'Data',
  'AI Systems',
  'Security',
  'Delivery',
  'Microservices',
  'Frontend',
];

export const fdeTerms = terms.filter((term) => term.fdeTrack || term.tags.includes('fde'));

export const fdeTrackStats = fdeTracks.map((track) => ({
  track,
  count: fdeTerms.filter((term) => term.fdeTrack === track).length,
}));

export const categoryStats = categories.map((category) => ({
  category,
  count: terms.filter((term) => term.category === category).length,
}));

/** Terms carrying an authored field scenario, the only source for scenario drills. */
export const scenarioTerms = terms.filter((term) => Boolean(term.scenario));

/** Terms carrying a step-by-step visual, the only source for sequence drills. */
export const visualTerms = terms.filter((term) => Boolean(term.visual));

export function getTerm(id: string): Term | undefined {
  return termById.get(id);
}
