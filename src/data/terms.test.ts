import { describe, expect, it } from 'vitest';
import { categories, fdeTerms, fdeTrackStats, scenarioTerms, termById, terms, visualTerms } from './terms';
import { learningPaths } from './paths';

describe('catalog integrity', () => {
  it('keeps term ids unique', () => {
    const ids = terms.map((term) => term.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // Regression: 63 `related` entries used to point at terms that did not exist,
  // which made the concept graph unnavigable.
  it('has no dangling related references', () => {
    const dangling: string[] = [];
    for (const term of terms) {
      for (const relatedId of term.related) {
        if (!termById.has(relatedId)) dangling.push(`${term.id} -> ${relatedId}`);
      }
    }
    expect(dangling).toEqual([]);
  });

  it('never relates a term to itself', () => {
    for (const term of terms) expect(term.related).not.toContain(term.id);
  });

  it('gives every term the prose the drill engine depends on', () => {
    for (const term of terms) {
      expect(term.title.trim(), term.id).not.toBe('');
      expect(term.definition.trim(), term.id).not.toBe('');
      expect(term.example.trim(), term.id).not.toBe('');
      expect(term.whyItMatters.trim(), term.id).not.toBe('');
      expect(term.pitfall.trim(), term.id).not.toBe('');
      expect(term.tags.length, term.id).toBeGreaterThan(0);
    }
  });

  it('keeps titles unique so multiple-choice options are unambiguous', () => {
    const titles = terms.map((term) => term.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('carries an authored scenario for every term', () => {
    expect(scenarioTerms.length).toBe(terms.length);
    for (const term of scenarioTerms) expect(term.scenario!.trim().length).toBeGreaterThan(20);
  });

  it('carries visuals with enough steps to be orderable', () => {
    expect(visualTerms.length).toBeGreaterThanOrEqual(135);
    for (const term of visualTerms) {
      expect(term.visual!.steps.length, term.id).toBeGreaterThanOrEqual(3);
      expect(term.visual!.caption.trim(), term.id).not.toBe('');
    }
  });

  it('covers every FDE readiness track', () => {
    expect(fdeTerms.length).toBeGreaterThanOrEqual(35);
    expect(fdeTrackStats.every((track) => track.count > 0)).toBe(true);
  });

  it('derives categories from the catalog', () => {
    for (const expected of ['FDE Practice & Delivery', 'Systems & Architecture', 'Agents & Tool Use', 'Microservice Infrastructure', 'CSS & Styling', 'UI Patterns & Design', 'TypeScript', 'Coding Fundamentals']) {
      expect(categories).toContain(expected);
    }
  });

  it('holds a foundation tier substantial enough to start from', () => {
    expect(terms.filter((term) => term.difficulty === 'foundation').length).toBeGreaterThanOrEqual(105);
  });
});

describe('learning paths', () => {
  it('references only real terms', () => {
    const missing: string[] = [];
    for (const path of learningPaths) {
      for (const stage of path.stages) {
        for (const id of stage.termIds) if (!termById.has(id)) missing.push(`${path.id}/${stage.title} -> ${id}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('has unique path ids and no repeated term inside a path', () => {
    const ids = learningPaths.map((path) => path.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const path of learningPaths) {
      const termIds = path.stages.flatMap((stage) => stage.termIds);
      expect(new Set(termIds).size, path.id).toBe(termIds.length);
    }
  });

  it('gives every stage a goal and at least three terms', () => {
    for (const path of learningPaths) {
      expect(path.stages.length).toBeGreaterThanOrEqual(3);
      for (const stage of path.stages) {
        expect(stage.goal.trim(), `${path.id}/${stage.title}`).not.toBe('');
        expect(stage.termIds.length).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
