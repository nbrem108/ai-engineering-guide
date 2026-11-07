import type { Term } from '../data/types';

/**
 * Find catalog concepts inside text the learner brought themselves.
 *
 * Everything else in the app studies a curated catalog, which is what makes it
 * feel like every other vocabulary site: the material is somebody else's. This
 * takes a pull request description, a ticket, a stack trace or a job posting
 * and says which of these concepts are already in it — so the drill is about
 * the thing on your screen this afternoon rather than a generic curriculum.
 *
 * It is pure string work: no network, no model, no upload. The pasted text
 * never leaves the tab, which is the only reason it is safe to paste work
 * material into it at all.
 */

export type AliasStrength = 'strong' | 'possible';

export type Alias = {
  /** Normalized, space-joined tokens. The lookup key. */
  key: string;
  termId: string;
  words: number;
  strength: AliasStrength;
};

export type ScanHit = {
  term: Term;
  count: number;
  strength: AliasStrength;
  /** The surface forms actually found, for showing the learner what matched. */
  matched: string[];
  /** One short window of surrounding text per hit, capped. */
  snippets: string[];
};

export type ScanResult = {
  hits: ScanHit[];
  /** Words considered, useful for telling "nothing matched" from "nothing pasted". */
  tokens: number;
};

/**
 * Words that are technical enough to be term titles and common enough to
 * appear in any engineering prose. They still match, but never as a strong
 * hit — otherwise every pull request lights up the same eight concepts.
 */
const AMBIENT = new Set([
  'function',
  'variable',
  'interface',
  'container',
  'component',
  'dependency',
  'parameter',
  'process',
  'request',
  'response',
  'validation',
  'migration',
  'repository',
  'streaming',
  'positioning',
]);

/**
 * Short single words that are unmistakable in engineering prose. Without this
 * the length rule below demotes them, and "webhook" is not an ambiguous word.
 */
const DISTINCTIVE = new Set([
  'webhook',
  'sidecar',
  'saga',
  'mtls',
  'cors',
  'rbac',
  'cssom',
  'shebang',
  'reflog',
  'rebase',
  'bisect',
  'stash',
  'glob',
  'aria',
  'dom',
  'flexbox',
  'tooltip',
  'popover',
  'keyof',
  'tmux',
  'ssh',
  'vram',
  'logits',
]);

/**
 * Surface forms real writing uses that no title spells out. Kept small and
 * hand-checked: a wrong alias here is a wrong concept in somebody's drill.
 *
 * Because each one is a hand-asserted claim that this surface form means this
 * concept, a curated match is always strong — "p95" and "n+1" are far more
 * specific than their length suggests.
 */
export const CURATED: Record<string, string> = {
  idempotent: 'idempotency',
  rebasing: 'rebase',
  'force pushed': 'force-push',
  'merge conflicts': 'merge-conflict',
  'n+1': 'n-plus-one',
  'n + 1': 'n-plus-one',
  p95: 'latency',
  p99: 'latency',
  'cold start': 'latency',
  'rate limited': 'rate-limit',
  'rate limiting': 'rate-limit',
  '429': 'rate-limit',
  '401': 'authentication',
  '403': 'authorization',
  '500': 'status-code',
  'feature flagged': 'feature-flag',
  'behind a flag': 'feature-flag',
  flaky: 'regression-test',
  'race conditions': 'race-condition',
  'memory leak': 'side-effect',
  'stale data': 'cache-invalidation',
  'cache miss': 'cache-invalidation',
  backfilled: 'backfill',
  'dead letter': 'dead-letter-queue',
  'circuit breaker tripped': 'circuit-breaker',
  'on call': 'incident',
  oncall: 'incident',
  postmortems: 'postmortem',
  'root cause': 'postmortem',
  'prompt injection': 'prompt-injection',
  hallucinating: 'hallucination',
  hallucinated: 'hallucination',
  embeddings: 'embedding',
  'vector store': 'vector-database',
  'context length': 'context-window',
  'system message': 'system-prompt',
  'tool use': 'tool-calling',
  'function calling': 'tool-calling',
  'json mode': 'structured-output',
  'a11y': 'accessibility',
  'screen reader': 'accessibility-tree',
  'source of truth': 'source-of-truth',
  'least privilege': 'least-privilege',
  'secrets management': 'secret-management',
  'env var': 'environment-variable',
  'env vars': 'environment-variable',
  'health checks': 'health-check',
  'load balanced': 'load-balancer',
  'blue green': 'blue-green-deployment',
  'canary': 'canary-release',
  'shadow traffic': 'shadow-mode',
  orms: 'orm',
  daos: 'data-access-object',
  dtos: 'dto',
  prefill: 'prefill-and-decode',
  vllm: 'inference-server',
  'attention mechanism': 'self-attention',
  'ports and adapters': 'hexagonal-architecture',
  'dependency inversion': 'dependency-inversion',
  'single responsibility': 'single-responsibility',
};

/** Lowercase and split into comparable tokens. `n+1` and `p95` survive intact. */
export function tokenize(text: string): { value: string; start: number; end: number }[] {
  const out: { value: string; start: number; end: number }[] = [];
  const pattern = /[a-z0-9+#.]+/g;
  const lowered = text.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(lowered)) !== null) {
    // Trailing sentence punctuation is not part of the word.
    const value = match[0].replace(/\.+$/, '');
    if (value.length === 0) continue;
    out.push({ value, start: match.index, end: match.index + value.length });
  }
  return out;
}

const keyOf = (text: string): string => tokenize(text).map((token) => token.value).join(' ');

function strengthOf(key: string, fromAcronym: boolean, curated: boolean): AliasStrength {
  if (curated) return 'strong';
  const words = key.split(' ');
  if (words.length >= 2) return 'strong';
  if (AMBIENT.has(key)) return 'possible';
  if (fromAcronym && key.length >= 3) return 'strong';
  if (DISTINCTIVE.has(key)) return 'strong';
  return key.length >= 8 ? 'strong' : 'possible';
}

/**
 * Every way a concept might be written down.
 *
 * An alias claimed by two different concepts is dropped rather than guessed at:
 * a hit the learner cannot trust is worse than a concept the scan missed.
 */
export function buildAliasIndex(terms: Term[]): Map<string, Alias> {
  const claims = new Map<string, Set<string>>();
  const drafts: Alias[] = [];

  const propose = (text: string, termId: string, fromAcronym = false, curated = false) => {
    const key = keyOf(text);
    if (key.length < 3) return;
    drafts.push({ key, termId, words: key.split(' ').length, strength: strengthOf(key, fromAcronym, curated) });
    const owners = claims.get(key) ?? new Set<string>();
    owners.add(termId);
    claims.set(key, owners);
  };

  for (const term of terms) {
    const acronym = term.title.match(/\(([A-Z0-9][A-Za-z0-9/+-]{1,})\)/)?.[1];
    const plain = term.title.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
    propose(plain, term.id);
    if (acronym) propose(acronym, term.id, true);
    // `n-plus-one` reads as "n plus one", which nobody writes, but the id is
    // still a useful alias for hyphenated titles like `dead-letter-queue`.
    propose(term.id.replace(/-/g, ' '), term.id);
    // A trailing plural is the one inflection worth guessing at.
    if (!/s$/.test(plain)) propose(`${plain}s`, term.id);
  }

  for (const [surface, termId] of Object.entries(CURATED)) {
    if (terms.some((term) => term.id === termId)) propose(surface, termId, false, true);
  }

  const index = new Map<string, Alias>();
  for (const alias of drafts) {
    if ((claims.get(alias.key)?.size ?? 0) > 1) continue;
    const existing = index.get(alias.key);
    // Keep the strongest reading of a key a single concept proposed twice.
    if (!existing || (existing.strength === 'possible' && alias.strength === 'strong')) index.set(alias.key, alias);
  }
  return index;
}

const MAX_PHRASE = 5;
const SNIPPETS_PER_TERM = 2;
const SNIPPET_PAD = 55;

/**
 * Longest match wins, and a matched span is consumed.
 *
 * Without that, "dead letter queue" would also count as a hit on "queue", and
 * the specific concept the text is actually about would be buried under the
 * generic one it contains.
 */
export function scanText(text: string, terms: Term[], index?: Map<string, Alias>): ScanResult {
  const aliases = index ?? buildAliasIndex(terms);
  const byId = new Map(terms.map((term) => [term.id, term]));
  const tokens = tokenize(text);
  if (tokens.length === 0) return { hits: [], tokens: 0 };

  type Draft = { count: number; strength: AliasStrength; matched: Set<string>; snippets: string[] };
  const found = new Map<string, Draft>();
  let cursor = 0;

  while (cursor < tokens.length) {
    let hit: { alias: Alias; span: number } | null = null;
    for (let span = Math.min(MAX_PHRASE, tokens.length - cursor); span >= 1; span -= 1) {
      const key = tokens.slice(cursor, cursor + span).map((token) => token.value).join(' ');
      const alias = aliases.get(key);
      if (alias) {
        hit = { alias, span };
        break;
      }
    }

    if (!hit) {
      cursor += 1;
      continue;
    }

    const term = byId.get(hit.alias.termId);
    if (term) {
      const draft = found.get(term.id) ?? { count: 0, strength: 'possible', matched: new Set<string>(), snippets: [] };
      draft.count += 1;
      if (hit.alias.strength === 'strong') draft.strength = 'strong';
      draft.matched.add(text.slice(tokens[cursor].start, tokens[cursor + hit.span - 1].end));
      if (draft.snippets.length < SNIPPETS_PER_TERM) {
        draft.snippets.push(snippetAround(text, tokens[cursor].start, tokens[cursor + hit.span - 1].end));
      }
      found.set(term.id, draft);
    }
    cursor += hit.span;
  }

  const hits: ScanHit[] = [...found.entries()].map(([id, draft]) => ({
    term: byId.get(id) as Term,
    count: draft.count,
    strength: draft.strength,
    matched: [...draft.matched],
    snippets: draft.snippets,
  }));

  hits.sort(
    (a, b) =>
      Number(b.strength === 'strong') - Number(a.strength === 'strong') ||
      b.count - a.count ||
      a.term.title.localeCompare(b.term.title),
  );

  return { hits, tokens: tokens.length };
}

/** A readable window around a match, trimmed to word edges. */
function snippetAround(text: string, start: number, end: number): string {
  const from = Math.max(0, start - SNIPPET_PAD);
  const to = Math.min(text.length, end + SNIPPET_PAD);
  let slice = text.slice(from, to).replace(/\s+/g, ' ').trim();
  if (from > 0) slice = `…${slice.replace(/^\S+\s/, '')}`;
  if (to < text.length) slice = `${slice.replace(/\s\S+$/, '')}…`;
  return slice;
}
