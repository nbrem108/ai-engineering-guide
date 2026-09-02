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
