import { describe, expect, it } from 'vitest';
import { terms } from '../data/terms';
import { buildGraph, edgesAmong, exploreFrom, hubs, neighboursOf, orphans, shortestPath } from './graph';
import type { Term } from '../data/types';

const stub = (id: string, related: string[], category: Term['category'] = 'Coding Fundamentals'): Term => ({
  id, title: id, category, difficulty: 'foundation',
  definition: 'd', example: 'e', whyItMatters: 'w', pitfall: 'p', tags: ['t'], related,
});

describe('graph construction', () => {
  it('treats related as undirected', () => {
    const graph = buildGraph([stub('a', ['b']), stub('b', [])]);
    expect(neighboursOf(graph, 'a')).toEqual(['b']);
    expect(neighboursOf(graph, 'b')).toEqual(['a']);
  });

  it('drops self references and unknown ids', () => {
    const graph = buildGraph([stub('a', ['a', 'ghost', 'b']), stub('b', [])]);
    expect(neighboursOf(graph, 'a')).toEqual(['b']);
  });

  it('does not double count a mutual reference', () => {
    const graph = buildGraph([stub('a', ['b']), stub('b', ['a'])]);
    expect(graph.degree.get('a')).toBe(1);
  });
});

describe('catalog density', () => {
  it('gives every concept at least three connections, so the map has somewhere to go', () => {
    const graph = buildGraph(terms);
    const thin = terms.filter((term) => (graph.degree.get(term.id) ?? 0) < 3).map((term) => term.id);
    expect(thin).toEqual([]);
  });
});

describe('edgesAmong', () => {
  it('returns each pair once and ignores edges leaving the set', () => {
    const graph = buildGraph([stub('a', ['b', 'c']), stub('b', ['c']), stub('c', ['d']), stub('d', [])]);
    expect(edgesAmong(graph, ['a', 'b', 'c'])).toEqual([['a', 'b'], ['a', 'c'], ['b', 'c']]);
    expect(edgesAmong(graph, ['c', 'a'])).toEqual([['a', 'c']]);
  });
});

describe('paths', () => {
  it('finds a direct connection', () => {
    const graph = buildGraph([stub('a', ['b']), stub('b', [])]);
    expect(shortestPath(graph, 'a', 'b')).toEqual(['a', 'b']);
  });

  it('finds the shortest of several routes', () => {
    const graph = buildGraph([
      stub('a', ['b', 'c']), stub('b', ['d']), stub('c', ['d']), stub('d', []),
    ]);
    expect(shortestPath(graph, 'a', 'd')).toHaveLength(3);
  });

  it('returns a single node for a self path and nothing for a disconnected one', () => {
    const graph = buildGraph([stub('a', ['b']), stub('b', []), stub('z', [])]);
    expect(shortestPath(graph, 'a', 'a')).toEqual(['a']);
    expect(shortestPath(graph, 'a', 'z')).toEqual([]);
    expect(shortestPath(graph, 'a', 'nope')).toEqual([]);
  });
});

describe('exploration', () => {
  it('reports hop distance up to the requested depth', () => {
    const graph = buildGraph([stub('a', ['b']), stub('b', ['c']), stub('c', ['d']), stub('d', [])]);
    const found = exploreFrom(graph, 'a', 2);
    expect(found.get('a')).toBe(0);
    expect(found.get('b')).toBe(1);
    expect(found.get('c')).toBe(2);
    expect(found.has('d')).toBe(false);
  });
});

describe('the real catalog graph', () => {
  const graph = buildGraph(terms);

  it('leaves no concept stranded', () => {
    expect(orphans(graph)).toEqual([]);
  });

  it('connects every concept to the largest component', () => {
    const start = terms[0].id;
    const reachable = exploreFrom(graph, start, terms.length);
    expect(reachable.size).toBe(terms.length);
  });

  it('surfaces well-connected hubs to start exploring from', () => {
    const top = hubs(graph, 5);
    expect(top).toHaveLength(5);
    expect(top[0].degree).toBeGreaterThan(4);
    expect(top[0].degree).toBeGreaterThanOrEqual(top[4].degree);
  });

  it('can route between two distant concepts', () => {
    const path = shortestPath(graph, 'cascade', 'saga');
    expect(path.length).toBeGreaterThan(1);
    expect(path[0]).toBe('cascade');
    expect(path[path.length - 1]).toBe('saga');
  });
});

describe('typed edges', () => {
  it('links a pair that no term listed as related', () => {
    const a = stub('a', []);
    const b = stub('b', []);
    const graph = buildGraph([a, b], [{ from: 'a', to: 'b', rel: 'enables' }]);
    expect(neighboursOf(graph, 'a')).toEqual(['b']);
    expect(neighboursOf(graph, 'b')).toEqual(['a']);
  });

  it('does not double-count a pair that was already related', () => {
    const graph = buildGraph([stub('a', ['b']), stub('b', [])], [{ from: 'a', to: 'b', rel: 'enables' }]);
    expect(graph.degree.get('a')).toBe(1);
  });

  it('ignores a typed edge pointing outside the given terms', () => {
    const graph = buildGraph([stub('a', [])], [{ from: 'a', to: 'ghost', rel: 'enables' }]);
    expect(neighboursOf(graph, 'a')).toEqual([]);
  });
});
