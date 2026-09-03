import { describe, expect, it } from 'vitest';
import { termById, terms } from './terms';
import {
  relationBetween,
  relationCopy,
  relationKinds,
  relationLabelFor,
  relationSentence,
  relationsFor,
  typedEdges,
} from './relations';

describe('typed edges', () => {
  it('only names concepts that exist', () => {
    const dangling: string[] = [];
    for (const item of typedEdges) {
      if (!termById.has(item.from)) dangling.push(`from ${item.from}`);
      if (!termById.has(item.to)) dangling.push(`to ${item.to}`);
    }
    expect(dangling).toEqual([]);
  });

  it('never relates a concept to itself', () => {
    for (const item of typedEdges) expect(item.from).not.toBe(item.to);
  });

  // A pair with two verbs makes the relationship question unanswerable: both
  // options would be right and only one is scored.
  it('states one verb per pair, in one direction', () => {
    const seen = new Map<string, string>();
    for (const item of typedEdges) {
      const key = [item.from, item.to].sort().join('|');
      expect(seen.has(key), `${key} is typed twice`).toBe(false);
      seen.set(key, item.rel);
    }
  });

  it('uses only declared relation kinds', () => {
    for (const item of typedEdges) expect(relationKinds).toContain(item.rel);
  });

  // Each verb has to be common enough to work as a plausible wrong answer.
  it('exercises every relation kind', () => {
    for (const kind of relationKinds) {
      const count = typedEdges.filter((item) => item.rel === kind).length;
      expect(count, `${kind} is barely used`).toBeGreaterThanOrEqual(4);
    }
  });

  it('covers enough of the catalog to drill against', () => {
    const touched = new Set(typedEdges.flatMap((item) => [item.from, item.to]));
    expect(touched.size).toBeGreaterThanOrEqual(120);
    expect(typedEdges.length).toBeGreaterThanOrEqual(150);
  });

  it('spans more than one corner of the catalog', () => {
    const categories = new Set([...typedEdges].map((item) => termById.get(item.from)?.category));
    expect(categories.size).toBeGreaterThanOrEqual(10);
  });
});

describe('lookup', () => {
  it('finds an edge from either end', () => {
    const [first] = typedEdges;
    expect(relationsFor(first.from)).toContain(first);
    expect(relationsFor(first.to)).toContain(first);
    expect(relationBetween(first.from, first.to)).toEqual(first);
    expect(relationBetween(first.to, first.from)).toEqual(first);
  });

  it('returns nothing for an untyped pair', () => {
    expect(relationsFor('not-a-term')).toEqual([]);
    expect(relationBetween('llm', 'not-a-term')).toBeUndefined();
  });
});

describe('sentences', () => {
  it('renders real titles, never raw ids', () => {
    for (const item of typedEdges) {
      const sentence = relationSentence(item);
      expect(sentence).toContain(termById.get(item.from)?.title);
      expect(sentence).toContain(termById.get(item.to)?.title);
      expect(sentence).not.toContain('undefined');
    }
  });

  it('reads differently for every verb, so the options are distinguishable', () => {
    const rendered = relationKinds.map((kind) => relationCopy[kind].sentence('A', 'B'));
    expect(new Set(rendered).size).toBe(relationKinds.length);
  });

  it('says something different when the verb is reversed', () => {
    const sample = typedEdges.filter((item) => terms.length > 0).slice(0, 20);
    for (const item of sample) {
      const other = relationKinds.find((kind) => kind !== item.rel) as (typeof relationKinds)[number];
      expect(relationSentence(item, other)).not.toBe(relationSentence(item));
    }
  });
});

// Regression: both branches were rendered inverted, so the Browse card said
// "this enables it" on a neighbour that enables the concept being read.
describe('chip labels', () => {
  it('phrases an outbound edge from the concept being read', () => {
    // queue -> enables -> background-job
    expect(relationLabelFor('queue', 'background-job')).toBe('this enables it');
  });

  it('phrases an inbound edge from the neighbour', () => {
    expect(relationLabelFor('background-job', 'queue')).toBe('enables this');
  });

  it('says nothing at all about an untyped pair', () => {
    expect(relationLabelFor('llm', 'not-a-term')).toBeNull();
  });

  it('never gives a pair the same label from both ends', () => {
    for (const item of typedEdges) {
      expect(relationLabelFor(item.from, item.to)).not.toBe(relationLabelFor(item.to, item.from));
    }
  });
});
