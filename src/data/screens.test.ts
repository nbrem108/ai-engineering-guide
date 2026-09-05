import { describe, expect, it } from 'vitest';
import { mockScreens, screenTermIds, screensFor, SCREEN_HEIGHT, SCREEN_WIDTH } from './screens';
import { termById } from './terms';
import { hideTitle } from '../lib/quiz';

describe('mock screens', () => {
  it('only names concepts that exist', () => {
    const dangling: string[] = [];
    for (const screen of mockScreens) {
      for (const region of screen.regions) {
        if (!termById.has(region.termId)) dangling.push(`${screen.id} -> ${region.termId}`);
      }
    }
    expect(dangling).toEqual([]);
  });

  it('keeps screen ids unique', () => {
    const ids = mockScreens.map((screen) => screen.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // Two regions with the same answer make the puzzle ungradeable: the learner
  // cannot know which marker wanted which, and neither can the scorer.
  it('never asks for the same concept twice on one screen', () => {
    for (const screen of mockScreens) {
      const ids = screen.regions.map((region) => region.termId);
      expect(new Set(ids).size, screen.id).toBe(ids.length);
    }
  });

  // The prose rule (`hideTitle`) applied to pixels: a dropdown labelled
  // "Daily digest" is a question, one labelled "Dropdown" is the answer key.
  it('never draws a concept its own name', () => {
    const leaks: string[] = [];
    for (const screen of mockScreens) {
      for (const region of screen.regions) {
        const term = termById.get(region.termId);
        if (!term || !region.label) continue;
        if (hideTitle(region.label, term) !== region.label) leaks.push(`${screen.id}/${region.termId}: "${region.label}"`);
      }
    }
    expect(leaks).toEqual([]);
  });

  // Chrome is drawn but never labelled, so it must not name any concept the
  // same screen is asking about either.
  it('never lets the unlabelled scenery give an answer away', () => {
    const leaks: string[] = [];
    for (const screen of mockScreens) {
      for (const chrome of screen.chrome) {
        if (!chrome.label) continue;
        for (const region of screen.regions) {
          const term = termById.get(region.termId);
          if (!term) continue;
          if (hideTitle(chrome.label, term) !== chrome.label) leaks.push(`${screen.id} chrome "${chrome.label}" names ${term.title}`);
        }
      }
    }
    expect(leaks).toEqual([]);
  });

  it('gives every screen enough to be worth solving, and every region a reason', () => {
    for (const screen of mockScreens) {
      expect(screen.regions.length, screen.id).toBeGreaterThanOrEqual(4);
      expect(screen.caption.trim().length, screen.id).toBeGreaterThan(20);
      for (const region of screen.regions) {
        expect(region.note.trim().length, `${screen.id}/${region.termId}`).toBeGreaterThan(25);
      }
    }
  });

  it('keeps every box inside the canvas', () => {
    for (const screen of mockScreens) {
      for (const box of [...screen.regions, ...screen.chrome]) {
        expect(box.w, screen.id).toBeGreaterThan(0);
        expect(box.h, screen.id).toBeGreaterThan(0);
        expect(box.x, screen.id).toBeGreaterThanOrEqual(0);
        expect(box.y, screen.id).toBeGreaterThanOrEqual(0);
        expect(box.x + box.w, screen.id).toBeLessThanOrEqual(SCREEN_WIDTH);
        expect(box.y + box.h, screen.id).toBeLessThanOrEqual(SCREEN_HEIGHT);
      }
    }
  });

  // Markers are drawn at a region's corner. Two regions sharing a corner would
  // stack their markers on top of each other and hide one of them.
  it('never puts two markers in the same place on one screen', () => {
    for (const screen of mockScreens) {
      const corners = screen.regions.map((region) => `${region.x},${region.y}`);
      expect(new Set(corners).size, screen.id).toBe(corners.length);
    }
  });

  it('covers enough of the interface vocabulary to drill against', () => {
    expect(mockScreens.length).toBeGreaterThanOrEqual(6);
    expect(screenTermIds.size).toBeGreaterThanOrEqual(15);
    for (const id of screenTermIds) {
      expect(termById.get(id)?.category, id).toBe('UI Patterns & Design');
    }
  });

  it('indexes by concept', () => {
    expect(screensFor('popover').length).toBeGreaterThan(0);
    expect(screensFor('not-a-term')).toEqual([]);
  });
});
