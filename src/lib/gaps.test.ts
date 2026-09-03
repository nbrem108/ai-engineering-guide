import { describe, expect, it } from 'vitest';
import { terms } from '../data/terms';
import { typedEdges } from '../data/relations';
import { gapRoutes, KNOWN } from './gaps';
import { buildGraph } from './graph';
import { createRecord, review, type ReviewRecord } from './srs';

const graph = buildGraph(terms, typedEdges);

const known = (id: string): ReviewRecord => {
  let record = createRecord(id);
  for (let i = 0; i < 6; i += 1) record = review(record, 5);
  return record;
};
const shaky = (id: string, confidentMiss = false): ReviewRecord =>
  review(createRecord(id), confidentMiss ? 0 : 2);

describe('gap routes', () => {
  it('returns nothing before the learner has met anything', () => {
    expect(gapRoutes(terms, graph, {})).toEqual([]);
  });

  it('ignores concepts never studied — those are the catalog, not a gap', () => {
    const routes = gapRoutes(terms, graph, { idempotency: known('idempotency') });
    expect(routes).toEqual([]);
  });

  it('routes from a concept already held to the one being missed', () => {
    const records = {
      'retry-policy': known('retry-policy'),
      idempotency: shaky('idempotency'),
    };
    const [route] = gapRoutes(terms, graph, records, { limit: 1 });
    expect(route.target.id).toBe('idempotency');
    expect(route.anchor?.id).toBe('retry-policy');
    expect(route.steps[0].known).toBe(true);
    expect(route.steps[route.steps.length - 1].term.id).toBe('idempotency');
  });

  it('walks only real links, so every step is a claim the catalog makes', () => {
    const records = {
      'retry-policy': known('retry-policy'),
      'circuit-breaker': shaky('circuit-breaker'),
    };
    for (const route of gapRoutes(terms, graph, records)) {
      for (let i = 1; i < route.steps.length; i += 1) {
        const previous = route.steps[i - 1].term.id;
        const current = route.steps[i].term.id;
        expect(graph.neighbours.get(previous), `${previous} -> ${current}`).toContain(current);
      }
    }
  });

  it('visits each concept once and ends on the target', () => {
    const records = {
      'retry-policy': known('retry-policy'),
      'circuit-breaker': shaky('circuit-breaker'),
      idempotency: shaky('idempotency'),
    };
    for (const route of gapRoutes(terms, graph, records)) {
      const ids = route.steps.map((step) => step.term.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids[ids.length - 1]).toBe(route.target.id);
      if (route.anchor) expect(ids[0]).toBe(route.anchor.id);
    }
  });

  it('falls back to the target alone when nothing nearby is known', () => {
    const [route] = gapRoutes(terms, graph, { idempotency: shaky('idempotency') }, { limit: 1 });
    expect(route.anchor).toBeNull();
    expect(route.steps).toHaveLength(1);
    expect(route.steps[0].term.id).toBe('idempotency');
  });

  it('puts a confident miss ahead of an ordinary weak spot', () => {
    const records = {
      idempotency: shaky('idempotency'),
      'circuit-breaker': shaky('circuit-breaker', true),
    };
    const [first] = gapRoutes(terms, graph, records, { limit: 2 });
    expect(first.target.id).toBe('circuit-breaker');
    expect(first.reason).toBe('misconception');
  });

  it('spreads targets across categories before repeating one', () => {
    const records: Record<string, ReviewRecord> = {};
    for (const term of terms.filter((t) => t.category === 'Version Control').slice(0, 5)) {
      records[term.id] = shaky(term.id);
    }
    records['circuit-breaker'] = shaky('circuit-breaker');
    const routes = gapRoutes(terms, graph, records, { limit: 2 });
    expect(new Set(routes.map((route) => route.target.category)).size).toBe(2);
  });

  it('still fills the requested count when only one category is weak', () => {
    const records: Record<string, ReviewRecord> = {};
    for (const term of terms.filter((t) => t.category === 'Version Control').slice(0, 4)) {
      records[term.id] = shaky(term.id);
    }
    expect(gapRoutes(terms, graph, records, { limit: 3 })).toHaveLength(3);
  });

  it('never labels the target itself as known', () => {
    const records = { idempotency: shaky('idempotency'), 'retry-policy': known('retry-policy') };
    for (const route of gapRoutes(terms, graph, records)) {
      const last = route.steps[route.steps.length - 1];
      expect(last.mastery).toBeLessThan(KNOWN);
      expect(last.known).toBe(false);
    }
  });
});
