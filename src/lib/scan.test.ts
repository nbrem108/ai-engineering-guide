import { describe, expect, it } from 'vitest';
import { terms } from '../data/terms';
import { buildAliasIndex, CURATED, scanText, tokenize } from './scan';

const index = buildAliasIndex(terms);
const scan = (text: string) => scanText(text, terms, index);
const ids = (text: string) => scan(text).hits.map((hit) => hit.term.id);

describe('tokenize', () => {
  it('keeps the shapes engineering text actually uses', () => {
    expect(tokenize('N+1 on p95').map((t) => t.value)).toEqual(['n+1', 'on', 'p95']);
  });

  it('drops sentence punctuation but not internal dots', () => {
    expect(tokenize('the api. and v1.2 next').map((t) => t.value)).toEqual(['the', 'api', 'and', 'v1.2', 'next']);
  });
});

describe('alias index', () => {
  it('never lets two concepts claim the same surface form', () => {
    const owners = new Map<string, string>();
    for (const [key, alias] of index) {
      expect(owners.has(key)).toBe(false);
      owners.set(key, alias.termId);
    }
  });

  // Regression: `blast radius` was curated onto `partial-failure` before a term
  // of that name existed. Once it did, two concepts claimed the key and the
  // ambiguity rule dropped it — so the phrase silently matched nothing at all.
  // Growing the catalog can invalidate a curated alias; this is the guard.
  it('never leaves a curated surface form claimed by two concepts', () => {
    const contested: string[] = [];
    for (const surface of Object.keys(CURATED)) {
      const key = tokenize(surface).map((token) => token.value).join(' ');
      if (key.length < 3) continue;
      if (!index.has(key)) contested.push(surface);
    }
    expect(contested).toEqual([]);
  });

  it('reads a phrase that is now a concept of its own as that concept', () => {
    expect(index.get('blast radius')?.termId).toBe('blast-radius');
  });

  // A curated alias is a hand-asserted claim that this surface form means this
  // concept, so it should not be demoted for being short.
  it('treats a hand-curated surface form as a strong match', () => {
    expect(index.get('p95')?.strength).toBe('strong');
    expect(index.get('n+1')?.strength).toBe('strong');
  });

  it('does not demote a short but unmistakable title', () => {
    expect(index.get('webhook')?.strength).toBe('strong');
  });

  it('reads an acronym out of a title', () => {
    expect(index.get('llm')?.termId).toBe('llm');
    expect(index.get('large language model')?.termId).toBe('llm');
  });
});

describe('scanning real material', () => {
  it('finds nothing in an empty paste', () => {
    expect(scan('').hits).toEqual([]);
    expect(scan('   ').tokens).toBe(0);
  });

  it('finds nothing rather than guessing in unrelated prose', () => {
    expect(ids('The weather was fine and we walked to the shop for bread.')).toEqual([]);
  });

  it('picks the concepts out of a pull request description', () => {
    const found = ids(
      'Adds a retry policy around the webhook delivery. Made the handler idempotent so a duplicate delivery is safe, and added a dead letter queue for messages that keep failing.',
    );
    expect(found).toContain('retry-policy');
    expect(found).toContain('idempotency');
    expect(found).toContain('dead-letter-queue');
    expect(found).toContain('webhook');
  });

  it('picks the concepts out of a bug report', () => {
    const result = scan('Dashboard is slow. p95 went from 200ms to 4s after the deploy. Looks like an N+1 in the tenant query.');
    const strong = result.hits.filter((hit) => hit.strength === 'strong').map((hit) => hit.term.id);
    expect(strong).toContain('latency');
    expect(strong).toContain('n-plus-one');
    // "query" and "tenant" are real titles but ordinary words here.
    expect(strong).not.toContain('query');
  });

  // "dead letter queue" must not also register as a plain "queue": the generic
  // concept would bury the specific one the text is actually about.
  it('takes the longest match and consumes it', () => {
    const found = ids('We added a dead letter queue.');
    expect(found).toContain('dead-letter-queue');
    expect(found).not.toContain('queue');
  });

  it('counts repeats and keeps the surface forms it matched', () => {
    const [hit] = scan('Prompt injection is the risk. Prompt injection again.').hits.filter(
      (candidate) => candidate.term.id === 'prompt-injection',
    );
    expect(hit.count).toBe(2);
    expect(hit.matched.length).toBeGreaterThan(0);
  });

  it('ranks strong matches above ambient words', () => {
    const result = scan('This function calls another function. It also uses a circuit breaker.');
    const strong = result.hits.filter((hit) => hit.strength === 'strong').map((hit) => hit.term.id);
    expect(strong).toContain('circuit-breaker');
    expect(result.hits[0].term.id).toBe('circuit-breaker');
    const fn = result.hits.find((hit) => hit.term.id === 'function');
    expect(fn?.strength).toBe('possible');
  });

  it('returns a snippet the learner can judge the match by', () => {
    const [hit] = scan('Before the change we saw cascading failure across three services downstream.').hits;
    expect(hit.snippets[0]).toContain('cascading failure');
  });

  it('handles a large paste without blowing up', () => {
    const big = 'The retry policy protects the queue from a cascading failure. '.repeat(400);
    const result = scan(big);
    expect(result.tokens).toBeGreaterThanOrEqual(4000);
    expect(result.hits.find((hit) => hit.term.id === 'retry-policy')?.count).toBe(400);
    // Snippets stay capped however often a concept appears.
    for (const hit of result.hits) expect(hit.snippets.length).toBeLessThanOrEqual(2);
  });
});
