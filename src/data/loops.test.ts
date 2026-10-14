import { describe, expect, it } from 'vitest';
import { causalLoops, kindOf, loopKindTermId, loopTermIds } from './loops';
import { relationBetween } from './relations';
import { termById } from './terms';

describe('causal loops', () => {
  it('keeps loop ids unique', () => {
    const ids = causalLoops.map((loop) => loop.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('closes every circle: one link per node', () => {
    for (const loop of causalLoops) {
      expect(loop.nodes.length, loop.id).toBeGreaterThanOrEqual(2);
      expect(loop.links.length, loop.id).toBe(loop.nodes.length);
      expect(new Set(loop.nodes.map((node) => node.label)).size, loop.id).toBe(loop.nodes.length);
    }
  });

  it('only names concepts that exist', () => {
    const dangling: string[] = [];
    for (const loop of causalLoops) {
      for (const id of loopTermIds(loop)) if (!termById.has(id)) dangling.push(`${loop.id} -> ${id}`);
    }
    expect(dangling).toEqual([]);
  });

  // The kind answer grades the loop concept. A link graded on the same concept
  // would let one record be moved by two different answers.
  it('never grades a link on the loop concept itself', () => {
    const kindTerms = Object.values(loopKindTermId);
    for (const loop of causalLoops) {
      for (const link of loop.links) expect(kindTerms, loop.id).not.toContain(link.termId);
    }
  });

  it('explains every link and offers somewhere to intervene', () => {
    for (const loop of causalLoops) {
      for (const link of loop.links) expect(link.why.trim().length, loop.id).toBeGreaterThan(15);
      expect(loop.levers.length, loop.id).toBeGreaterThanOrEqual(2);
      expect(loop.note.trim(), loop.id).not.toBe('');
    }
  });

  // With only one kind on offer, the classification is free.
  it('holds enough of both kinds to make classifying a real question', () => {
    const reinforcing = causalLoops.filter((loop) => kindOf(loop) === 'reinforcing');
    const balancing = causalLoops.filter((loop) => kindOf(loop) === 'balancing');
    expect(reinforcing.length).toBeGreaterThanOrEqual(3);
    expect(balancing.length).toBeGreaterThanOrEqual(3);
  });

  // If every reinforcing loop had no falling link, "any fall means balancing"
  // would score perfectly without counting anything.
  it('includes reinforcing loops that contain falling links', () => {
    const tricky = causalLoops.filter(
      (loop) => kindOf(loop) === 'reinforcing' && loop.links.some((link) => link.effect === 'falls'),
    );
    expect(tricky.length).toBeGreaterThanOrEqual(2);
  });

  // The hideTitle rule, applied to a circle: what is shown before committing
  // must not say what kind of circle it is.
  it('never gives the kind away before the learner commits', () => {
    const giveaways = /reinforc|balanc|spiral|vicious|virtuous|flywheel|self-correct|snowball|amplif|equilibrium|stabilis|stabiliz/i;
    for (const loop of causalLoops) {
      const shown = [loop.title, loop.setting, ...loop.nodes.map((node) => node.label)];
      for (const text of shown) expect(text, `${loop.id}: ${text}`).not.toMatch(giveaways);
    }
  });

  it('labels quantities, never directions', () => {
    for (const loop of causalLoops) {
      for (const node of loop.nodes) expect(node.label, loop.id).not.toMatch(/\b(rises?|falls?|more|less|increase|decrease)\b/i);
    }
  });

  // A loop and the typed edges must not contradict each other: if the catalog
  // says one concept amplifies another, a loop cannot say it makes it fall.
  it('agrees with the feedback verbs in the typed edges', () => {
    const conflicts: string[] = [];
    for (const loop of causalLoops) {
      loop.links.forEach((link, index) => {
        const from = loop.nodes[index].termId;
        const to = loop.nodes[(index + 1) % loop.nodes.length].termId;
        if (!from || !to) return;
        const typed = relationBetween(from, to);
        if (!typed || typed.from !== from) return;
        if (typed.rel === 'amplifies' && link.effect !== 'rises') conflicts.push(`${loop.id}: ${from} -> ${to}`);
        if (typed.rel === 'dampens' && link.effect !== 'falls') conflicts.push(`${loop.id}: ${from} -> ${to}`);
      });
    }
    expect(conflicts).toEqual([]);
  });
});
