import { describe, expect, it } from 'vitest';
import { profileById, profileTermIds, successProfiles } from './profiles';
import { termById } from './terms';
import { buildDrill } from '../lib/quiz';

describe('success profiles', () => {
  it('only names concepts that exist', () => {
    const dangling: string[] = [];
    for (const profile of successProfiles) {
      for (const area of profile.areas) {
        for (const id of area.termIds) {
          if (!termById.has(id)) dangling.push(`${profile.id}/${area.id} -> ${id}`);
        }
      }
    }
    expect(dangling).toEqual([]);
  });

  it('keeps profile ids and area ids unique', () => {
    const ids = successProfiles.map((profile) => profile.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const profile of successProfiles) {
      const areaIds = profile.areas.map((area) => area.id);
      expect(new Set(areaIds).size, profile.id).toBe(areaIds.length);
    }
  });

  // An area's score has to mean something on its own. A term counted in two
  // areas moves both, which makes the weakest-area verdict unreadable.
  it('never counts one concept in two areas of the same profile', () => {
    for (const profile of successProfiles) {
      const ids = profile.areas.flatMap((area) => area.termIds);
      const seen = new Set<string>();
      const repeated = ids.filter((id) => (seen.has(id) ? true : (seen.add(id), false)));
      expect(repeated, profile.id).toEqual([]);
    }
  });

  it('gives every area enough concepts to score honestly', () => {
    for (const profile of successProfiles) {
      expect(profile.areas.length, profile.id).toBeGreaterThanOrEqual(5);
      for (const area of profile.areas) {
        expect(area.termIds.length, `${profile.id}/${area.id}`).toBeGreaterThanOrEqual(5);
        expect(area.title.trim(), area.id).not.toBe('');
        expect(area.expectation.trim(), area.id).not.toBe('');
      }
    }
  });

  it('states what the role is judged on, and what it rules out', () => {
    for (const profile of successProfiles) {
      expect(profile.successLooksLike.trim().length, profile.id).toBeGreaterThan(30);
      expect(profile.notSuccess.length, profile.id).toBeGreaterThanOrEqual(3);
      for (const line of profile.notSuccess) expect(line.trim(), profile.id).not.toBe('');
    }
  });

  // A profile assembled from how other documents describe a role must not be
  // presented as though it were transcribed from one.
  it('records where each profile came from', () => {
    for (const profile of successProfiles) {
      expect(['profile-document', 'inferred']).toContain(profile.basis);
    }
    expect(successProfiles.some((profile) => profile.basis === 'profile-document')).toBe(true);
  });

  // Readiness is measured by drilling. An area that cannot produce questions
  // is an area nobody can ever move, so the score would be permanently stuck.
  it('can build a drill from every single area', () => {
    const empty: string[] = [];
    for (const profile of successProfiles) {
      for (const area of profile.areas) {
        const pool = area.termIds.map((id) => termById.get(id)!).filter(Boolean);
        const questions = buildDrill({ terms: pool, count: 5, seed: `${profile.id}-${area.id}` });
        if (questions.length === 0) empty.push(`${profile.id}/${area.id}`);
      }
    }
    expect(empty).toEqual([]);
  });

  it('indexes by id', () => {
    expect(profileById.get('forward-deployed-engineer')?.title).toBe('Forward Deployed Engineer');
    expect(profileById.get('not-a-profile')).toBeUndefined();
    expect(profileTermIds.size).toBeGreaterThan(100);
  });
});
