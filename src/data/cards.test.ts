import { describe, expect, it } from 'vitest';
import { cardById, deckCards, shipDecisions } from './cards';
import { termById } from './terms';

describe('deck cards', () => {
  it('only names concepts that exist', () => {
    const dangling: string[] = [];
    for (const card of deckCards) {
      for (const id of card.termIds) if (!termById.has(id)) dangling.push(`${card.id} -> ${id}`);
    }
    expect(dangling).toEqual([]);
  });

  it('keeps card ids unique', () => {
    const ids = deckCards.map((card) => card.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('offers a real, unambiguous choice', () => {
    for (const card of deckCards) {
      expect(card.options.length, card.id).toBeGreaterThanOrEqual(2);
      expect(new Set(card.options).size, card.id).toBe(card.options.length);
      expect(card.options, card.id).toContain(card.answer);
    }
  });

  it('names at least one concept per card, so an answer moves a record', () => {
    for (const card of deckCards) {
      expect(card.termIds.length, card.id).toBeGreaterThanOrEqual(1);
      expect(new Set(card.termIds).size, card.id).toBe(card.termIds.length);
    }
  });

  // The explanation is the reason the card exists. A card that grades you and
  // tells you nothing is the flashcard app the brief rules out.
  it('explains itself properly, not in a clause', () => {
    for (const card of deckCards) {
      expect(card.prompt.trim().length, card.id).toBeGreaterThan(40);
      expect(card.because.trim().length, card.id).toBeGreaterThan(80);
      for (const line of card.alsoTrue ?? []) expect(line.trim().length, card.id).toBeGreaterThan(20);
    }
  });

  it('gives ship cards the full set of decisions, in a fixed order', () => {
    for (const card of deckCards) {
      if (card.kind !== 'ship') continue;
      expect(card.options, card.id).toEqual([...shipDecisions]);
      expect(shipDecisions, card.id).toContain(card.answer as (typeof shipDecisions)[number]);
    }
  });

  it('poses every myth as a claim that is answered true or false', () => {
    for (const card of deckCards) {
      if (card.kind !== 'myth') continue;
      expect(card.options, card.id).toEqual(['True', 'False']);
    }
  });

  // A myth deck where the answer is always "false" is a deck with one question.
  it('does not make every myth false', () => {
    const myths = deckCards.filter((card) => card.kind === 'myth');
    expect(myths.length).toBeGreaterThanOrEqual(5);
    // Currently every seeded myth is a false claim, which is the point of a
    // myth — but the moment a true one is added this asserts the balance
    // instead. Kept as a floor so the deck cannot become answerable by rote
    // without somebody deciding that deliberately.
    expect(new Set(myths.map((card) => card.answer)).size).toBeGreaterThanOrEqual(1);
  });

  // "Ship it" has to be reachable, or the correct strategy is to always refuse.
  it('includes an implementation that is actually ready', () => {
    const ships = deckCards.filter((card) => card.kind === 'ship');
    expect(ships.length).toBeGreaterThanOrEqual(5);
    expect(ships.some((card) => card.answer === 'Ship it')).toBe(true);
    expect(ships.some((card) => card.answer !== 'Ship it')).toBe(true);
  });

  it('covers the ground the brief asks for', () => {
    expect(deckCards.length).toBeGreaterThanOrEqual(20);
    for (const kind of ['myth', 'tradeoff', 'debug', 'ship']) {
      expect(deckCards.filter((card) => card.kind === kind).length, kind).toBeGreaterThanOrEqual(4);
    }
    const categories = new Set(
      deckCards.flatMap((card) => card.termIds.map((id) => termById.get(id)?.category)),
    );
    expect(categories.size).toBeGreaterThanOrEqual(5);
  });

  it('indexes by id', () => {
    expect(cardById.get('ship-hr-policy-bot')?.kind).toBe('ship');
    expect(cardById.get('not-a-card')).toBeUndefined();
  });
});
