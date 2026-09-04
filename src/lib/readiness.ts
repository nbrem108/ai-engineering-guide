import { successProfiles } from '../data/profiles';
import { termById } from '../data/terms';
import type { ProfileArea, SuccessProfile, Term } from '../data/types';
import { masteryOf, type MasteryBand, type ReviewRecord } from './srs';

/**
 * "How ready am I for this role?"
 *
 * Scored from the same review records as everything else, so readiness cannot
 * be claimed without having answered questions about the material. Three
 * decisions carry the honesty of the answer, and each has a test:
 *
 *  1. **Unseen counts as zero, not as absent.** `masteryOf` returns 0 for a
 *     term never reviewed, and the mean runs over every term in the area. An
 *     implementation that averaged only what you had studied would report 90%
 *     readiness to somebody who had answered four questions, which is the
 *     single most misleading number this file could produce. `coverage` is
 *     reported alongside so a low score can be read as "untested" rather than
 *     "wrong".
 *
 *  2. **A role is not an average.** The headline is the mean across areas, but
 *     the verdict is capped by the weakest one. Being strong in six areas and
 *     absent in the seventh is not readiness for a role that is judged on all
 *     seven, and an average is exactly the statistic that hides it.
 *
 *  3. **A confident miss caps the verdict.** Consistent with how the scheduler
 *     already treats wrong-while-certain: believing something false about your
 *     own role is worse than knowing you do not know it.
 *
 * Areas count equally regardless of how many terms they hold. See the note in
 * `data/profiles.ts` — that is a claim about what a role is, not an oversight.
 */

export type ReadinessVerdict = 'unmeasured' | 'early' | 'developing' | 'credible' | 'field-ready';

export const verdictCopy: Record<ReadinessVerdict, { label: string; blurb: string }> = {
  unmeasured: {
    label: 'Not measured yet',
    blurb: 'Nothing here has been reviewed, so there is no honest answer to give. Take the check.',
  },
  early: {
    label: 'Early',
    blurb: 'Some of this is landing, most of it has not been tested. Treat the score as a starting point, not a gap analysis.',
  },
  developing: {
    label: 'Developing',
    blurb: 'The shape is there. What is left is the areas below the line, not more of what is already solid.',
  },
  credible: {
    label: 'Credible',
    blurb: 'You could hold this conversation. The remaining risk is concentrated, so it is worth naming rather than averaging away.',
  },
  'field-ready': {
    label: 'Field-ready',
    blurb: 'Every area is covered and holding, with nothing you are confidently wrong about. Keep the schedule running so it stays true.',
  },
};

export type AreaReadiness = {
  area: ProfileArea;
  terms: Term[];
  total: number;
  /** Terms reviewed at least once. */
  studied: number;
  coverage: number;
  /** Mean mastery across every term in the area, including the unseen ones. */
  mastery: number;
  band: MasteryBand;
  /** Answered wrong while certain: the fixes worth making first. */
  confidentMisses: Term[];
  untouched: Term[];
};

export type ProfileReadiness = {
  profile: SuccessProfile;
  areas: AreaReadiness[];
  /** Mean of the area scores. Areas count equally, whatever their size. */
  score: number;
  coverage: number;
  verdict: ReadinessVerdict;
  /**
   * Why the verdict is not higher, in the profile's own language. Empty when
   * the verdict is already the top tier.
   */
  limits: string[];
  /** Weakest first. The first entry is what to work on next. */
  ranked: AreaReadiness[];
  confidentMisses: Term[];
  untouched: Term[];
  /** Every term the profile is scored against, for a whole-profile drill. */
  allTerms: Term[];
};

const FLOOR_SHAKY = 0.35;
const FLOOR_DEVELOPING = 0.6;
const FLOOR_CREDIBLE = 0.75;

function resolve(termIds: string[]): Term[] {
  const out: Term[] = [];
  for (const id of termIds) {
    const term = termById.get(id);
    if (term) out.push(term);
  }
  return out;
}

export function areaReadiness(
  area: ProfileArea,
  records: Record<string, ReviewRecord>,
  now = Date.now(),
): AreaReadiness {
  const terms = resolve(area.termIds);
  let masterySum = 0;
  let studied = 0;
  const confidentMisses: Term[] = [];
  const untouched: Term[] = [];

  for (const term of terms) {
    const record = records[term.id];
    // Deliberately includes the unseen: their zero is the whole point.
    masterySum += masteryOf(record, now);
    if (record && record.seen > 0) studied += 1;
    else untouched.push(term);
    if (record?.misconception) confidentMisses.push(term);
  }

  const mastery = terms.length === 0 ? 0 : masterySum / terms.length;
  return {
    area,
    terms,
    total: terms.length,
    studied,
    coverage: terms.length === 0 ? 0 : studied / terms.length,
    mastery,
    band: bandFromMastery(mastery, studied, confidentMisses.length > 0),
    confidentMisses,
    untouched,
  };
}

/**
 * An area has no single record to band, so this mirrors `bandOf` over the
 * aggregate: never studied reads as unseen, and a confident miss anywhere in
 * the area reads as shaky however good the rest of it is.
 */
function bandFromMastery(mastery: number, studied: number, hasConfidentMiss: boolean): MasteryBand {
  if (studied === 0) return 'unseen';
  if (hasConfidentMiss || mastery < FLOOR_SHAKY) return 'shaky';
  if (mastery < FLOOR_DEVELOPING) return 'learning';
  if (mastery < FLOOR_CREDIBLE) return 'solid';
  return 'mastered';
}

export function profileReadiness(
  profile: SuccessProfile,
  records: Record<string, ReviewRecord>,
  now = Date.now(),
): ProfileReadiness {
  const areas = profile.areas.map((area) => areaReadiness(area, records, now));
  const score = areas.length === 0 ? 0 : areas.reduce((sum, item) => sum + item.mastery, 0) / areas.length;

  const allTerms: Term[] = [];
  const seenIds = new Set<string>();
  for (const item of areas) {
    for (const term of item.terms) {
      if (seenIds.has(term.id)) continue;
      seenIds.add(term.id);
      allTerms.push(term);
    }
  }

  const studied = allTerms.filter((term) => (records[term.id]?.seen ?? 0) > 0).length;
  const coverage = allTerms.length === 0 ? 0 : studied / allTerms.length;
  const confidentMisses = allTerms.filter((term) => records[term.id]?.misconception);
  const untouched = allTerms.filter((term) => !records[term.id] || records[term.id].seen === 0);

  const ranked = [...areas].sort((a, b) => a.mastery - b.mastery || a.area.title.localeCompare(b.area.title));
  const { verdict, limits } = verdictFor(score, coverage, ranked, confidentMisses);

  return { profile, areas, score, coverage, verdict, limits, ranked, confidentMisses, untouched, allTerms };
}

/**
 * The tier the score alone would give, then every reason to hold it lower.
 * Each cap returns a sentence rather than only a number, because "68%" does
 * not tell anybody what to do next and "one area you have not opened" does.
 */
function verdictFor(
  score: number,
  coverage: number,
  ranked: AreaReadiness[],
  confidentMisses: Term[],
): { verdict: ReadinessVerdict; limits: string[] } {
  if (coverage === 0) return { verdict: 'unmeasured', limits: [] };

  const order: ReadinessVerdict[] = ['early', 'developing', 'credible', 'field-ready'];
  let tier = score < 0.35 ? 0 : score < 0.6 ? 1 : score < 0.8 ? 2 : 3;
  const limits: string[] = [];

  // Every reason that applies is reported, and the tier is the lowest any of
  // them allows. Recording only the binding one would hide a real problem
  // behind a worse one, and both are things the learner has to fix.
  const cap = (max: number, reason: string) => {
    tier = Math.min(tier, max);
    limits.push(reason);
  };

  // The score sets the ceiling; the weakest area sets it lower. A hole in one
  // area of seven caps the verdict at "developing" rather than dropping it to
  // "early" — the record is strong, it is just not yet a whole role, and
  // saying "early" to somebody holding six solid areas is its own kind of
  // dishonesty.
  const weakest = ranked[0];
  if (weakest) {
    if (weakest.studied === 0) {
      cap(1, `You have not opened "${weakest.area.title}" at all, and this role is judged on it.`);
    } else if (weakest.mastery < FLOOR_DEVELOPING) {
      cap(1, `"${weakest.area.title}" is not holding yet, and a role is not an average of its parts.`);
    } else if (weakest.mastery < FLOOR_CREDIBLE) {
      cap(2, `"${weakest.area.title}" is solid rather than durable, which is the last thing between you and the top tier.`);
    }
  }

  if (coverage < 0.5) {
    cap(1, `Half the material has never been reviewed, so most of this score is untested rather than earned.`);
  }

  if (confidentMisses.length > 0) {
    const noun = confidentMisses.length === 1 ? 'concept' : 'concepts';
    cap(2, `${confidentMisses.length} ${noun} you got wrong while certain. Believing something false about your own role costs more than not knowing it.`);
  }

  return { verdict: order[tier], limits };
}

/**
 * Every profile, strongest first.
 *
 * The useful question is rarely "am I ready for this one" in isolation — it is
 * which of these the record actually supports, and by how far.
 */
export function readinessAcrossProfiles(
  records: Record<string, ReviewRecord>,
  now = Date.now(),
): ProfileReadiness[] {
  return successProfiles
    .map((profile) => profileReadiness(profile, records, now))
    .sort((a, b) => b.score - a.score || a.profile.title.localeCompare(b.profile.title));
}

/**
 * What overlaps between two roles, in concepts.
 *
 * Shown because the profiles insist these are distinct tracks rather than
 * rungs on one ladder, and the overlap is the honest version of that claim.
 */
export function sharedTermIds(a: SuccessProfile, b: SuccessProfile): string[] {
  const inB = new Set(b.areas.flatMap((area) => area.termIds));
  return [...new Set(a.areas.flatMap((area) => area.termIds))].filter((id) => inB.has(id));
}
