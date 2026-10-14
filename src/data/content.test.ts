import { describe, expect, it } from 'vitest';
import { deckCards } from './cards';
import { causalLoops } from './loops';
import { learningPaths } from './paths';
import { successProfiles } from './profiles';
import { rankingSets } from './rankings';
import { mockScreens } from './screens';
import { terms } from './terms';

/**
 * Guards on the authored content as a whole, rather than on one file's shape.
 *
 * These exist because a mock screen once shipped with the author's real email
 * address and their employer's name on it. Nothing in the app asked for that —
 * the details were simply in front of whoever was writing the card, and got
 * typed in because they were the first plausible values to hand.
 *
 * Illustrative data has to be obviously invented. Some of that is a judgement
 * a test cannot make; the parts it can are checked here.
 */

/** Every string a learner can actually read, with where it came from. */
function authoredStrings(): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  const add = (where: string, text?: string) => {
    if (text && text.trim().length > 0) out.push({ where, text });
  };

  for (const term of terms) {
    add(`term ${term.id}`, term.title);
    add(`term ${term.id}`, term.definition);
    add(`term ${term.id}`, term.example);
    add(`term ${term.id}`, term.whyItMatters);
    add(`term ${term.id}`, term.pitfall);
    add(`term ${term.id}`, term.scenario);
    for (const step of term.visual?.steps ?? []) add(`term ${term.id} visual`, step);
    add(`term ${term.id} visual`, term.visual?.caption);
  }

  for (const card of deckCards) {
    add(`card ${card.id}`, card.prompt);
    add(`card ${card.id}`, card.because);
    for (const option of card.options) add(`card ${card.id} option`, option);
    for (const line of card.alsoTrue ?? []) add(`card ${card.id}`, line);
  }

  for (const screen of mockScreens) {
    add(`screen ${screen.id}`, screen.title);
    add(`screen ${screen.id}`, screen.caption);
    for (const region of screen.regions) {
      add(`screen ${screen.id}/${region.termId}`, region.label);
      add(`screen ${screen.id}/${region.termId}`, region.note);
    }
    for (const chrome of screen.chrome) add(`screen ${screen.id} chrome`, chrome.label);
  }

  for (const set of rankingSets) {
    add(`ranking ${set.id}`, set.prompt);
    for (const item of set.items) {
      add(`ranking ${set.id}`, item.label);
      add(`ranking ${set.id}`, item.note);
    }
  }

  for (const loop of causalLoops) {
    add(`loop ${loop.id}`, loop.title);
    add(`loop ${loop.id}`, loop.setting);
    add(`loop ${loop.id}`, loop.note);
    for (const node of loop.nodes) add(`loop ${loop.id}`, node.label);
    for (const link of loop.links) add(`loop ${loop.id}`, link.why);
    for (const lever of loop.levers) add(`loop ${loop.id}`, lever.note);
  }

  for (const path of learningPaths) {
    add(`path ${path.id}`, path.title);
    add(`path ${path.id}`, path.blurb);
    add(`path ${path.id}`, path.outcome);
    for (const stage of path.stages) {
      add(`path ${path.id}`, stage.title);
      add(`path ${path.id}`, stage.goal);
    }
  }

  for (const profile of successProfiles) {
    add(`profile ${profile.id}`, profile.blurb);
    add(`profile ${profile.id}`, profile.successLooksLike);
    for (const line of profile.notSuccess) add(`profile ${profile.id}`, line);
    for (const area of profile.areas) {
      add(`profile ${profile.id}/${area.id}`, area.title);
      add(`profile ${profile.id}/${area.id}`, area.expectation);
    }
  }

  return out;
}

const strings = authoredStrings();

describe('illustrative data is invented, not borrowed', () => {
  it('has plenty of content to check', () => {
    expect(strings.length).toBeGreaterThan(2000);
  });

  // Regression: a settings screen shipped showing the author's own address.
  // RFC 2606 reserves these domains for exactly this purpose, and using
  // anything else means the address belongs to somebody.
  it('uses only reserved example domains in any address it shows', () => {
    const email = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
    const allowed = /@example\.(?:com|org|net)$/;
    const offenders: string[] = [];
    for (const { where, text } of strings) {
      for (const match of text.match(email) ?? []) {
        if (!allowed.test(match)) offenders.push(`${where}: ${match}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  // The same reasoning for links: a URL in a card is a place somebody owns.
  it('shows no live web address a learner could follow', () => {
    const url = /https?:\/\/[^\s)"']+/g;
    const offenders: string[] = [];
    for (const { where, text } of strings) {
      for (const match of text.match(url) ?? []) {
        if (!/example\.(?:com|org|net)/.test(match)) offenders.push(`${where}: ${match}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
