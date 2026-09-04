import { describe, expect, it } from 'vitest';
import { profileById, successProfiles } from '../data/profiles';
import type { SuccessProfile } from '../data/types';
import {
  areaReadiness,
  profileReadiness,
  readinessAcrossProfiles,
  sharedTermIds,
  verdictCopy,
  type ReadinessVerdict,
} from './readiness';
import { createRecord, review, type ReviewRecord } from './srs';

const fde = profileById.get('forward-deployed-engineer') as SuccessProfile;

/** A record at roughly the mastery a long run of confident correct answers gives. */
function known(termId: string): ReviewRecord {
  let record = createRecord(termId);
  for (let i = 0; i < 8; i += 1) record = review(record, 5);
  return record;
}

/** Wrong while certain: the state the scheduler treats hardest. */
function confidentlyWrong(termId: string): ReviewRecord {
  return review(createRecord(termId), 0);
}

function recordsFor(profile: SuccessProfile, make: (termId: string) => ReviewRecord | null): Record<string, ReviewRecord> {
  const out: Record<string, ReviewRecord> = {};
  for (const area of profile.areas) {
    for (const id of area.termIds) {
      const record = make(id);
      if (record) out[id] = record;
    }
  }
  return out;
}

const allKnown = () => recordsFor(fde, known);

describe('area readiness', () => {
  it('counts an unreviewed concept as zero rather than leaving it out', () => {
    const [area] = fde.areas;
    // One term known, the rest never seen.
    const partial = { [area.termIds[0]]: known(area.termIds[0]) };
    const result = areaReadiness(area, partial);

    expect(result.total).toBe(area.termIds.length);
    expect(result.studied).toBe(1);
    expect(result.coverage).toBeCloseTo(1 / area.termIds.length, 5);
    // The score must reflect the whole area, not the one term that was studied.
    expect(result.mastery).toBeLessThan(0.4);
    expect(result.untouched).toHaveLength(area.termIds.length - 1);
  });

  it('reads as shaky when anything in it is a confident miss, however good the rest is', () => {
    const [area] = fde.areas;
    const records: Record<string, ReviewRecord> = {};
    for (const id of area.termIds) records[id] = known(id);
    records[area.termIds[0]] = confidentlyWrong(area.termIds[0]);

    const result = areaReadiness(area, records);
    expect(result.confidentMisses.map((term) => term.id)).toEqual([area.termIds[0]]);
    expect(result.band).toBe('shaky');
  });

  it('reads as unseen when nothing in it has been reviewed', () => {
    const result = areaReadiness(fde.areas[0], {});
    expect(result.band).toBe('unseen');
    expect(result.coverage).toBe(0);
    expect(result.mastery).toBe(0);
  });
});

describe('profile readiness', () => {
  it('has no honest answer before anything is reviewed', () => {
    const result = profileReadiness(fde, {});
    expect(result.verdict).toBe('unmeasured');
    expect(result.score).toBe(0);
    expect(result.coverage).toBe(0);
    expect(result.untouched.length).toBe(result.allTerms.length);
  });

  it('reaches the top tier only when every area holds', () => {
    const result = profileReadiness(fde, allKnown());
    expect(result.verdict).toBe('field-ready');
    expect(result.limits).toEqual([]);
    expect(result.score).toBeGreaterThan(0.8);
  });

  // The point of the whole module: an average would call this ready.
  it('is capped by its weakest area, not lifted by its strongest', () => {
    const weakArea = fde.areas[fde.areas.length - 1];
    const weakIds = new Set(weakArea.termIds);
    const records = recordsFor(fde, (id) => (weakIds.has(id) ? null : known(id)));

    const result = profileReadiness(fde, records);
    const strong = result.areas.filter((item) => item.area.id !== weakArea.id);

    expect(strong.every((item) => item.mastery > 0.8)).toBe(true);
    expect(result.ranked[0].area.id).toBe(weakArea.id);
    expect(result.verdict).not.toBe('field-ready');
    expect(result.limits.join(' ')).toContain(weakArea.title);
  });

  it('says why the verdict is not higher, in words rather than a number', () => {
    const weakIds = new Set(fde.areas[0].termIds);
    const records = recordsFor(fde, (id) => (weakIds.has(id) ? null : known(id)));
    const result = profileReadiness(fde, records);

    expect(result.limits.length).toBeGreaterThan(0);
    for (const limit of result.limits) {
      expect(limit.trim()).not.toBe('');
      expect(limit).not.toContain('undefined');
    }
  });

  it('will not call a mostly untested record credible', () => {
    // Everything answered is answered perfectly — but only a third of it.
    let index = 0;
    const records = recordsFor(fde, (id) => (index++ % 3 === 0 ? known(id) : null));
    const result = profileReadiness(fde, records);

    expect(result.coverage).toBeLessThan(0.5);
    expect(['unmeasured', 'early', 'developing']).toContain(result.verdict);
    expect(result.limits.join(' ')).toContain('never been reviewed');
  });

  it('holds back a record with something it is confidently wrong about', () => {
    const records = allKnown();
    const victim = fde.areas[2].termIds[0];
    records[victim] = confidentlyWrong(victim);

    const result = profileReadiness(fde, records);
    expect(result.confidentMisses.map((term) => term.id)).toContain(victim);
    expect(result.verdict).not.toBe('field-ready');
    expect(result.limits.join(' ')).toContain('wrong while certain');
  });

  // Areas are competencies, not term counts. A twelve-term area must not
  // outvote a five-term one just by being longer.
  it('weights every area equally regardless of how many concepts it holds', () => {
    const sizes = fde.areas.map((area) => area.termIds.length);
    expect(Math.max(...sizes)).toBeGreaterThan(Math.min(...sizes));

    const biggest = fde.areas.reduce((a, b) => (a.termIds.length >= b.termIds.length ? a : b));
    const smallest = fde.areas.reduce((a, b) => (a.termIds.length <= b.termIds.length ? a : b));

    const onlyBig = profileReadiness(fde, recordsFor(fde, (id) => (biggest.termIds.includes(id) ? known(id) : null)));
    const onlySmall = profileReadiness(fde, recordsFor(fde, (id) => (smallest.termIds.includes(id) ? known(id) : null)));

    expect(onlyBig.score).toBeCloseTo(onlySmall.score, 2);
  });

  it('ranks areas weakest first, so the top of the list is what to do next', () => {
    const result = profileReadiness(fde, allKnown());
    for (let i = 1; i < result.ranked.length; i += 1) {
      expect(result.ranked[i].mastery).toBeGreaterThanOrEqual(result.ranked[i - 1].mastery);
    }
  });

  it('collects the profile\'s concepts once each, for a whole-profile drill', () => {
    const result = profileReadiness(fde, {});
    const ids = result.allTerms.map((term) => term.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThan(30);
  });
});

describe('across profiles', () => {
  it('answers which role the record actually supports, strongest first', () => {
    const results = readinessAcrossProfiles(allKnown());
    expect(results).toHaveLength(successProfiles.length);
    expect(results[0].profile.id).toBe('forward-deployed-engineer');
    for (let i = 1; i < results.length; i += 1) {
      expect(results[i].score).toBeLessThanOrEqual(results[i - 1].score);
    }
  });

  it('reports every profile as unmeasured on an empty record', () => {
    for (const result of readinessAcrossProfiles({})) {
      expect(result.verdict).toBe('unmeasured');
    }
  });

  it('names the overlap between two roles without inventing one', () => {
    const [a, b] = successProfiles;
    const shared = sharedTermIds(a, b);
    const inB = new Set(b.areas.flatMap((area) => area.termIds));
    for (const id of shared) expect(inB.has(id)).toBe(true);
    expect(sharedTermIds(a, a).length).toBeGreaterThan(0);
  });

  it('has copy for every verdict it can return', () => {
    const verdicts: ReadinessVerdict[] = ['unmeasured', 'early', 'developing', 'credible', 'field-ready'];
    for (const verdict of verdicts) {
      expect(verdictCopy[verdict].label.trim()).not.toBe('');
      expect(verdictCopy[verdict].blurb.trim().length).toBeGreaterThan(20);
    }
  });
});
