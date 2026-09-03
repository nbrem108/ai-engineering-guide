import type { TypedEdge } from '../data/relations';
import type { Term } from '../data/types';

/**
 * The catalog as a navigable graph.
 *
 * `related` is authored one-way per term; the graph treats it as undirected so
 * exploring from either end finds the same neighbours.
 *
 * Typed edges are merged in on top when supplied. They are authored separately
 * and a good number of them state a link `related` never did, so leaving them
 * out would mean the map showed a sparser catalog than the one being drilled.
 */
export type ConceptGraph = {
  neighbours: Map<string, string[]>;
  degree: Map<string, number>;
};

export function buildGraph(terms: Term[], typed: readonly TypedEdge[] = []): ConceptGraph {
  const known = new Set(terms.map((term) => term.id));
  const adjacency = new Map<string, Set<string>>();
  for (const term of terms) adjacency.set(term.id, new Set());

  const link = (from: string, to: string) => {
    if (!known.has(from) || !known.has(to) || from === to) return;
    adjacency.get(from)?.add(to);
    adjacency.get(to)?.add(from);
  };

  for (const term of terms) {
    for (const relatedId of term.related) link(term.id, relatedId);
  }
  for (const item of typed) link(item.from, item.to);

  const neighbours = new Map<string, string[]>();
  const degree = new Map<string, number>();
  for (const [id, set] of adjacency) {
    const list = [...set].sort();
    neighbours.set(id, list);
    degree.set(id, list.length);
  }
  return { neighbours, degree };
}

export function neighboursOf(graph: ConceptGraph, id: string): string[] {
  return graph.neighbours.get(id) ?? [];
}

/** Shortest connection between two concepts, inclusive of both ends. */
export function shortestPath(graph: ConceptGraph, from: string, to: string): string[] {
  if (from === to) return [from];
  if (!graph.neighbours.has(from) || !graph.neighbours.has(to)) return [];

  const previous = new Map<string, string>();
  const seen = new Set([from]);
  const queue = [from];

  while (queue.length > 0) {
    const current = queue.shift() as string;
    for (const next of neighboursOf(graph, current)) {
      if (seen.has(next)) continue;
      seen.add(next);
      previous.set(next, current);
      if (next === to) {
        const path = [to];
        let step = to;
        while (previous.has(step)) {
          step = previous.get(step) as string;
          path.unshift(step);
        }
        return path;
      }
      queue.push(next);
    }
  }
  return [];
}

/** Everything within `depth` hops, with the hop count, for the map view. */
export function exploreFrom(graph: ConceptGraph, id: string, depth = 2): Map<string, number> {
  const distances = new Map<string, number>([[id, 0]]);
  let frontier = [id];
  for (let hop = 1; hop <= depth; hop += 1) {
    const next: string[] = [];
    for (const current of frontier) {
      for (const neighbour of neighboursOf(graph, current)) {
        if (distances.has(neighbour)) continue;
        distances.set(neighbour, hop);
        next.push(neighbour);
      }
    }
    frontier = next;
    if (frontier.length === 0) break;
  }
  return distances;
}

/** Every edge with both ends inside `ids`, each unordered pair once. */
export function edgesAmong(graph: ConceptGraph, ids: Iterable<string>): [string, string][] {
  const set = new Set(ids);
  const edges: [string, string][] = [];
  for (const id of set) {
    for (const other of neighboursOf(graph, id)) {
      if (set.has(other) && id < other) edges.push([id, other]);
    }
  }
  return edges;
}

/** Concepts with the most connections: good entry points into a domain. */
export function hubs(graph: ConceptGraph, count = 10): { id: string; degree: number }[] {
  return [...graph.degree.entries()]
    .map(([id, degree]) => ({ id, degree }))
    .sort((a, b) => b.degree - a.degree || a.id.localeCompare(b.id))
    .slice(0, count);
}

/** Concepts nothing links to. Useful as a catalog health signal. */
export function orphans(graph: ConceptGraph): string[] {
  return [...graph.degree.entries()].filter(([, degree]) => degree === 0).map(([id]) => id).sort();
}
