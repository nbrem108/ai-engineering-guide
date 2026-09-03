/**
 * Ordered sets: intuition you cannot memorise your way out of.
 *
 * Every other drill can, in principle, be beaten by recognising a sentence you
 * have seen before. These cannot. Ordering four things by latency, cost or
 * blast radius requires a working model of how big things actually are, which
 * is the difference between someone who can define a concept and someone who
 * can use it in an argument about a design.
 *
 * `items` are authored in the correct order, smallest/first-mentioned first,
 * and the `note` on each is shown only after the learner commits — the point is
 * to explain the gap, not to hand over the ordering.
 *
 * Each set is anchored to a real term so an answer still feeds that concept's
 * review schedule rather than floating outside the catalog.
 */
export type RankingItem = { label: string; note: string };

export type RankingSet = {
  id: string;
  /** The concept this exercises; must be a real term id. */
  termId: string;
  /** States the axis and which end comes first. Never ambiguous about direction. */
  prompt: string;
  items: RankingItem[];
};

export const rankingSets: RankingSet[] = [
  {
    id: 'latency-ladder',
    termId: 'latency',
    prompt: 'Order these by typical latency, fastest first.',
    items: [
      { label: 'Reading a value from L1 CPU cache', note: 'Around a nanosecond. Effectively free.' },
      { label: 'Reading a value from main memory', note: 'Around 100 nanoseconds — a hundred times slower than cache.' },
      { label: 'A random read from a local SSD', note: 'Around 100 microseconds. A thousand times slower again.' },
      { label: 'A round trip to another machine in the same datacenter', note: 'Around half a millisecond, dominated by the network rather than the work.' },
      { label: 'A round trip between continents', note: 'Around 150 milliseconds, and no amount of engineering beats the speed of light.' },
    ],
  },
  {
    id: 'token-sizes',
    termId: 'token-budget',
    prompt: 'Order these by roughly how many tokens they take, fewest first.',
    items: [
      { label: 'One ordinary English word', note: 'Roughly 1.3 tokens. Common words are one; rare ones split.' },
      { label: 'A paragraph-length system prompt', note: 'Around 100 tokens — and it is paid on every single call.' },
      { label: 'A ten-page contract', note: 'Around 5,000 tokens. Comfortable in a modern context window.' },
      { label: 'A mid-sized source file with its imports resolved', note: 'Tens of thousands of tokens. This is where budgets actually go.' },
    ],
  },
  {
    id: 'llm-response-time',
    termId: 'time-to-first-token',
    prompt: 'Order these by how long the user waits, shortest first.',
    items: [
      { label: 'A cache hit on an identical prompt', note: 'Milliseconds. The model never runs.' },
      { label: 'First token of a short prompt', note: 'Time to first token is mostly prompt processing, and it is what the user perceives as responsiveness.' },
      { label: 'A complete 500-token answer', note: 'First token plus generation, which is roughly linear in output length.' },
      { label: 'A complete answer with long reasoning before it', note: 'Every reasoning token is generated at the same rate as an output token, and none of it is shown.' },
    ],
  },
  {
    id: 'blast-radius',
    termId: 'rollback',
    prompt: 'Order these by how much of production they put at risk, least first.',
    items: [
      { label: 'Flipping a feature flag for your own account', note: 'One user, instantly reversible.' },
      { label: 'A canary release to one percent of traffic', note: 'Small, real, and reversible by shifting traffic back.' },
      { label: 'A full deploy of one service', note: 'Everything that service touches, reversible by redeploying the previous build.' },
      { label: 'A migration that rewrites a shared table', note: 'Every reader of that table, and rolling forward is usually the only way back.' },
    ],
  },
  {
    id: 'bug-cost',
    termId: 'unit-test',
    prompt: 'Order these by how expensive the bug is to fix, cheapest first.',
    items: [
      { label: 'A type error caught in the editor', note: 'Seconds, and nobody else ever sees it.' },
      { label: 'A unit test failing in CI', note: 'Minutes, with the change still fresh in your head.' },
      { label: 'Found during review of a pull request', note: 'Hours, and it costs a second person their attention.' },
      { label: 'Reported by a customer in production', note: 'Days, plus the incident, the fix, the deploy, and the trust.' },
    ],
  },
  {
    id: 'git-undo',
    termId: 'reflog',
    prompt: 'Order these by how hard the mistake is to undo, easiest first.',
    items: [
      { label: 'An unwanted change in the working tree', note: 'One checkout. Nothing was ever recorded.' },
      { label: 'A bad commit on your own local branch', note: 'Reset or amend. The reflog still holds it either way.' },
      { label: 'A bad commit already merged into the main branch', note: 'Revert, not reset — other people have the old history now.' },
      { label: 'A force-push that overwrote a colleague’s commits', note: 'Recoverable only from someone’s local reflog, and only if you notice quickly.' },
    ],
  },
  {
    id: 'rag-pipeline-cost',
    termId: 'rag',
    prompt: 'Order the stages of a retrieval-augmented answer by time spent, least first.',
    items: [
      { label: 'Embedding the question', note: 'One short model call against a small model. Milliseconds.' },
      { label: 'Searching the vector index', note: 'Fast for millions of vectors; this is rarely the bottleneck people assume it is.' },
      { label: 'Reranking the top candidates', note: 'A cross-encoder over dozens of documents costs real time, which is why it runs on a shortlist.' },
      { label: 'Generating the answer from the retrieved context', note: 'Dominates everything above it, and grows with how much context you retrieved.' },
    ],
  },
  {
    id: 'css-specificity',
    termId: 'specificity',
    prompt: 'Order these selectors by specificity, weakest first.',
    items: [
      { label: 'A type selector, like p', note: 'The weakest thing that is still a selector.' },
      { label: 'A class selector, like .card', note: 'Beats any number of type selectors.' },
      { label: 'An id selector, like #header', note: 'Beats any number of classes, which is why ids in stylesheets age badly.' },
      { label: 'A style attribute on the element', note: 'Beats every selector in every stylesheet. Only !important goes above it.' },
    ],
  },
  {
    id: 'test-suite-speed',
    termId: 'e2e-test',
    prompt: 'Order these by how long the check takes to run, fastest first.',
    items: [
      { label: 'A type check', note: 'Whole-project, and still faster than starting a test runner.' },
      { label: 'Unit tests', note: 'Milliseconds each, because nothing real is involved.' },
      { label: 'Integration tests against a real database', note: 'Seconds each, and they need something to be running.' },
      { label: 'End-to-end tests in a browser', note: 'Minutes, flaky, and the reason people stop running the suite locally.' },
    ],
  },
  {
    id: 'scaling-ceiling',
    termId: 'horizontal-scaling',
    prompt: 'Order these by how far they get you before they stop working, least first.',
    items: [
      { label: 'Buying a bigger machine', note: 'Works immediately, and runs out at the largest machine you can rent.' },
      { label: 'Adding read replicas', note: 'Buys read capacity only, and every write still lands in one place.' },
      { label: 'Running many stateless instances behind a load balancer', note: 'Scales as far as the shared datastore behind it does.' },
      { label: 'Sharding the data by tenant', note: 'Scales furthest and costs the most, because every query now has to know where it lives.' },
    ],
  },
  {
    id: 'credential-scope',
    termId: 'least-privilege',
    prompt: 'Order these credentials by how much they grant, least first.',
    items: [
      { label: 'A read-only token scoped to one endpoint', note: 'The thing you should be reaching for by default.' },
      { label: 'A service account scoped to one namespace', note: 'Bounded, but it can write.' },
      { label: 'An admin token for one environment', note: 'Everything in that environment, including the audit trail.' },
      { label: 'A root credential for the whole account', note: 'There is no blast radius left to contain.' },
    ],
  },
  {
    id: 'telemetry-cost',
    termId: 'structured-logs',
    prompt: 'Order these by what they cost to keep at scale, cheapest first.',
    items: [
      { label: 'A counter metric', note: 'One number per interval regardless of traffic.' },
      { label: 'A structured log line per request', note: 'Linear in traffic, which is affordable until it suddenly is not.' },
      { label: 'A full distributed trace per request', note: 'Many spans per request, which is why tracing is almost always sampled.' },
      { label: 'The request and response body of every call', note: 'Unbounded, and it puts customer data in your logging system.' },
    ],
  },
  {
    id: 'consistency-strength',
    termId: 'eventual-consistency',
    prompt: 'Order these guarantees from weakest to strongest.',
    items: [
      { label: 'An eventually consistent read from a replica', note: 'You may see data from before your own write.' },
      { label: 'Read-your-own-writes', note: 'You always see your changes; other people may not yet.' },
      { label: 'Snapshot isolation inside a transaction', note: 'A consistent view for the length of the transaction.' },
      { label: 'Serializable isolation', note: 'As if every transaction ran alone, and priced accordingly.' },
    ],
  },
  {
    id: 'release-learning',
    termId: 'canary-release',
    prompt: 'Order these release strategies by how much you learn before full exposure, least first.',
    items: [
      { label: 'Deploying straight to everyone', note: 'You learn from your users, which is to say from the incident.' },
      { label: 'Blue-green with an instant cutover', note: 'Fast to reverse, but everyone moves at once so nothing is learned first.' },
      { label: 'A canary to one percent, then fifty', note: 'Real traffic, real signal, and a small population if it goes wrong.' },
      { label: 'Shadow mode with no user-visible output', note: 'Full production traffic and zero user risk, at the cost of running everything twice.' },
    ],
  },
  {
    id: 'inference-cost-levers',
    termId: 'prompt-caching',
    prompt: 'Order these cost levers by how much they typically save, least first.',
    items: [
      { label: 'Trimming words out of the system prompt', note: 'Real but small, and it is paid on every call so people overrate it.' },
      { label: 'Caching the shared prefix of every call', note: 'Large when the prefix is large, and it costs nothing in quality.' },
      { label: 'Routing easy requests to a smaller model', note: 'Most requests are easy; this is usually the biggest lever nobody pulls.' },
      { label: 'Answering from a cache without calling a model', note: 'The whole call cost goes to zero. Nothing beats not doing the work.' },
    ],
  },
  {
    id: 'query-count',
    termId: 'n-plus-one',
    prompt: 'Order these by how many database round trips they make, fewest first.',
    items: [
      { label: 'One indexed lookup by primary key', note: 'One round trip, and the index means it stays one.' },
      { label: 'One query joining the rows you need', note: 'Still one round trip, however many rows come back.' },
      { label: 'One query, then one batched lookup over the ids', note: 'Two round trips. The usual fix for the line below.' },
      { label: 'One query, then one lookup per row returned', note: 'A hundred rows means a hundred and one round trips. This is the N+1.' },
    ],
  },
  {
    id: 'shell-input-danger',
    termId: 'command-injection',
    prompt: 'Order these uses of untrusted input by how dangerous they are, safest first.',
    items: [
      { label: 'Passed as a quoted argument', note: 'The shell hands it over as one word, whatever is inside it.' },
      { label: 'Passed unquoted', note: 'Word splitting and globbing apply, so one value can become several arguments.' },
      { label: 'Placed inside a command substitution', note: 'Now it decides what command runs, not just what it runs on.' },
      { label: 'Passed to eval', note: 'The input is the program. There is nothing left to exploit past this.' },
    ],
  },
  {
    id: 'button-semantics',
    termId: 'semantic-html',
    prompt: 'Order these by how much assistive technology can do with them, least first.',
    items: [
      { label: 'A div with a click handler', note: 'Invisible to a screen reader and unreachable by keyboard.' },
      { label: 'A div with role="button"', note: 'Announced correctly, still not focusable or operable by keyboard.' },
      { label: 'A div with role="button", tabindex and key handlers', note: 'Works, and you now own every behaviour the platform would have given you.' },
      { label: 'A real button element', note: 'Focus, keyboard, announcement, and form behaviour, for free and forever.' },
    ],
  },
  {
    id: 'error-budget-burn',
    termId: 'sla-slo',
    prompt: 'Order these incidents by how much error budget they burn, least first.',
    items: [
      { label: 'One request that was slower than the target', note: 'A rounding error against a monthly budget.' },
      { label: 'One endpoint degraded for five minutes', note: 'A slice of traffic for a short window.' },
      { label: 'A total outage lasting five minutes', note: 'All traffic, briefly — often still inside a monthly budget.' },
      { label: 'A total outage lasting six hours', note: 'Past the budget for most monthly targets, in one afternoon.' },
    ],
  },
];

export const rankingsByTerm = (() => {
  const index = new Map<string, RankingSet[]>();
  for (const set of rankingSets) {
    const list = index.get(set.termId) ?? [];
    list.push(set);
    index.set(set.termId, list);
  }
  return index;
})();

export function rankingsFor(termId: string): RankingSet[] {
  return rankingsByTerm.get(termId) ?? [];
}
