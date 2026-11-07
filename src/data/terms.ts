import { foundationsTerms } from './catalog/foundations';
import { essentialsTerms } from './catalog/essentials';
import { frontendTerms } from './catalog/frontend';
import { uiTerms } from './catalog/ui';
import { backendTerms } from './catalog/backend';
import { microservicesTerms } from './catalog/microservices';
import { aiTerms } from './catalog/ai';
import { agenticTerms } from './catalog/agentic';
import { systemsTerms } from './catalog/systems';
import { patternTerms } from './catalog/patterns';
import { inferenceTerms } from './catalog/inference';
import { practiceTerms } from './catalog/practice';
import { versionControlTerms } from './catalog/versioncontrol';
import { terminalTerms } from './catalog/terminal';
import type { Category, Difficulty, FdeTrack, Term } from './types';

export type { Category, Difficulty, FdeTrack, Term, VisualExplanation, LearningPath, PathStage, SuccessProfile, ProfileArea } from './types';

export const terms: Term[] = [
  ...foundationsTerms,
  ...essentialsTerms,
  ...frontendTerms,
  ...uiTerms,
  ...backendTerms,
  ...microservicesTerms,
  ...aiTerms,
  ...agenticTerms,
  ...systemsTerms,
  ...patternTerms,
  ...inferenceTerms,
  ...practiceTerms,
  ...versionControlTerms,
  ...terminalTerms,
];

export const termById = new Map(terms.map((term) => [term.id, term]));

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
