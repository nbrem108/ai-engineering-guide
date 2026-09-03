import { describe, expect, it } from 'vitest';
import { terms } from '../data/terms';
import { layoutAtlas } from './atlas';
import { buildGraph } from './graph';

const graph = buildGraph(terms);

describe('atlas layout', () => {
  const layout = layoutAtlas(terms, graph);

  it('places every term with finite coordinates', () => {
    expect(layout.nodes.size).toBe(terms.length);
    for (const term of terms) {
      const node = layout.nodes.get(term.id);
      expect(node).toBeDefined();
      expect(Number.isFinite(node?.x)).toBe(true);
      expect(Number.isFinite(node?.y)).toBe(true);
    }
  });

  it('is deterministic for a given seed', () => {
    const again = layoutAtlas(terms, graph);
    for (const [id, node] of layout.nodes) {
      expect(again.nodes.get(id)).toEqual(node);
    }
  });

  it('changes with the seed', () => {
    const other = layoutAtlas(terms, graph, 'different');
    const moved = [...layout.nodes.values()].some((node) => {
      const next = other.nodes.get(node.id);
      return next && (next.x !== node.x || next.y !== node.y);
    });
    expect(moved).toBe(true);
  });

  it('keeps each category clustered around its own centroid', () => {
    for (const cluster of layout.clusters) {
      const members = terms.filter((term) => term.category === cluster.category);
      const spread =
        members.reduce((sum, term) => {
          const node = layout.nodes.get(term.id) as { x: number; y: number };
          return sum + Math.hypot(node.x - cluster.x, node.y - cluster.y);
        }, 0) / members.length;
      expect(spread).toBeLessThan(layout.size * 0.2);
    }
  });

  it('carries every undirected edge exactly once', () => {
    const degreeSum = [...graph.degree.values()].reduce((sum, degree) => sum + degree, 0);
    expect(layout.edges.length).toBe(degreeSum / 2);
    const seen = new Set(layout.edges.map(([a, b]) => `${a}|${b}`));
    expect(seen.size).toBe(layout.edges.length);
  });
});
