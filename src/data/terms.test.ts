import { describe, expect, it } from 'vitest';
import { categories, fdeTerms, fdeTrackStats, terms } from './terms';

describe('terms catalog', () => {
  it('keeps term ids unique', () => {
    const ids = terms.map((term) => term.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has substantial FDE coverage across every readiness track', () => {
    expect(fdeTerms.length).toBeGreaterThanOrEqual(35);
    expect(fdeTrackStats.every((track) => track.count > 0)).toBe(true);
  });

  it('derives categories from the term catalog', () => {
    expect(categories).toContain('FDE Practice & Delivery');
    expect(categories).toContain('Systems & Architecture');
    expect(categories).toContain('AI Systems');
    expect(categories).toContain('Microservice Infrastructure');
    expect(categories).toContain('CSS & Styling');
    expect(categories).toContain('TypeScript');
  });

  it('covers frontend, CSS, and TypeScript concepts for FDEs', () => {
    const frontendTerms = fdeTerms.filter((term) => term.fdeTrack === 'Frontend');
    expect(frontendTerms.length).toBeGreaterThanOrEqual(40);
    expect(frontendTerms.map((term) => term.id)).toEqual(expect.arrayContaining([
      'cascade',
      'css-grid',
      'accessibility-tree',
      'event-bubbling',
      'reconciliation',
      'query-cache',
      'discriminated-union',
      'type-guard',
      'exhaustive-check',
    ]));
  });

  it('covers microservice infrastructure concepts for FDEs', () => {
    const microserviceTerms = fdeTerms.filter((term) => term.fdeTrack === 'Microservices');
    expect(microserviceTerms.length).toBeGreaterThanOrEqual(35);
    expect(microserviceTerms.map((term) => term.id)).toEqual(expect.arrayContaining([
      'microservice',
      'api-gateway',
      'event-bus',
      'saga',
      'distributed-tracing',
      'tenant-boundary',
      'policy-decision-point',
    ]));
  });
});
