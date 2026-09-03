import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationLinkDatum } from 'd3-force';
import type { Term } from '../data/types';
import { edgesAmong, type ConceptGraph } from './graph';
import { createRng, hashSeed } from './rng';

/**
 * Whole-catalog layout for the atlas view.
 *
 * Force-directed, clustered by category, and deterministic: node seeds and
 * d3's jiggle both come from the seeded rng, and the simulation runs a fixed
 * number of ticks synchronously. Same catalog + same seed = same map, so the
 * layout can be tested and the learner's mental picture does not shuffle
 * between visits.
 */

export type AtlasNode = { id: string; x: number; y: number };

export type AtlasCluster = { category: string; x: number; y: number; count: number };

export type AtlasLayout = {
  size: number;
  nodes: Map<string, AtlasNode>;
  edges: [string, string][];
  clusters: AtlasCluster[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
};

export const ATLAS_SIZE = 1000;
const TICKS = 300;

type SimNode = AtlasNode & { category: string; vx?: number; vy?: number };

export function layoutAtlas(terms: Term[], graph: ConceptGraph, seed = 'atlas'): AtlasLayout {
  const categories = orderByAffinity(terms, graph);
  const mid = ATLAS_SIZE / 2;
  const ring = ATLAS_SIZE * 0.38;

  // Each category gets an anchor on a circle; forceX/forceY pull members toward it.
  // Arc per category scales with sqrt(size) so a 51-term cluster is not squeezed
  // into the same wedge as a 2-term one.
  const counts = new Map<string, number>();
  for (const term of terms) counts.set(term.category, (counts.get(term.category) ?? 0) + 1);
  const weights = categories.map((category) => Math.sqrt(counts.get(category) ?? 1));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const anchor = new Map<string, { x: number; y: number }>();
  let cursor = 0;
  categories.forEach((category, index) => {
    const angle = ((cursor + weights[index] / 2) / totalWeight) * Math.PI * 2 - Math.PI / 2;
    cursor += weights[index];
    anchor.set(category, { x: mid + Math.cos(angle) * ring, y: mid + Math.sin(angle) * ring });
  });

  const rng = createRng(hashSeed(seed));
  const nodes: SimNode[] = terms.map((term) => {
    const home = anchor.get(term.category) as { x: number; y: number };
    return { id: term.id, category: term.category, x: home.x + (rng() - 0.5) * 80, y: home.y + (rng() - 0.5) * 80 };
  });

  const edges = edgesAmong(graph, terms.map((term) => term.id));
  const links: SimulationLinkDatum<SimNode>[] = edges.map(([source, target]) => ({ source, target }));

  const simulation = forceSimulation<SimNode>(nodes)
    .randomSource(rng)
    // Links pull weakly so cross-category edges do not drag clusters into the centre;
    // the category anchor is the dominant force.
    .force('link', forceLink<SimNode, SimulationLinkDatum<SimNode>>(links).id((node) => node.id).distance(26).strength(0.25))
    .force('charge', forceManyBody<SimNode>().strength(-55))
    .force('x', forceX<SimNode>((node) => (anchor.get(node.category) as { x: number }).x).strength(0.3))
    .force('y', forceY<SimNode>((node) => (anchor.get(node.category) as { y: number }).y).strength(0.3))
    .force('collide', forceCollide<SimNode>(10))
    .stop();
  simulation.tick(TICKS);

  const positioned = new Map<string, AtlasNode>(nodes.map((node) => [node.id, { id: node.id, x: node.x, y: node.y }]));

  const clusters: AtlasCluster[] = categories.map((category) => {
    const members = nodes.filter((node) => node.category === category);
    return { category, x: mean(members.map((node) => node.x)), y: mean(members.map((node) => node.y)), count: members.length };
  });

  const xs = nodes.map((node) => node.x);
  const ys = nodes.map((node) => node.y);
  const bounds = { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };

  return { size: ATLAS_SIZE, nodes: positioned, edges, clusters, bounds };
}

/**
 * Categories around the ring in a greedy chain: start with the largest, then
 * always append the unplaced category sharing the most edges with the last
 * one placed. Neighbouring clusters end up adjacent instead of alphabetical.
 */
function orderByAffinity(terms: Term[], graph: ConceptGraph): string[] {
  const categoryOf = new Map(terms.map((term) => [term.id, term.category]));
  const counts = new Map<string, number>();
  for (const term of terms) counts.set(term.category, (counts.get(term.category) ?? 0) + 1);
  const affinity = new Map<string, Map<string, number>>();
  for (const [a, b] of edgesAmong(graph, terms.map((term) => term.id))) {
    const ca = categoryOf.get(a) as string;
    const cb = categoryOf.get(b) as string;
    if (ca === cb) continue;
    for (const [from, to] of [[ca, cb], [cb, ca]]) {
      const row = affinity.get(from) ?? new Map<string, number>();
      row.set(to, (row.get(to) ?? 0) + 1);
      affinity.set(from, row);
    }
  }
  const remaining = [...counts.keys()].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b));
  const ordered: string[] = [remaining.shift() as string];
  while (remaining.length > 0) {
    const last = ordered[ordered.length - 1];
    const row = affinity.get(last) ?? new Map<string, number>();
    remaining.sort((a, b) => (row.get(b) ?? 0) - (row.get(a) ?? 0) || a.localeCompare(b));
    ordered.push(remaining.shift() as string);
  }
  return ordered;
}

function mean(values: number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
}
