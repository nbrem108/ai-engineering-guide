/**
 * Ordered sets: intuition you cannot memorize your way out of.
 *
 * Every other drill can, in principle, be beaten by recognizing a sentence you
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
      { label: 'A div with role="button", tabindex and key handlers', note: 'Works, and you now own every behavior the platform would have given you.' },
      { label: 'A real button element', note: 'Focus, keyboard, announcement, and form behavior, for free and forever.' },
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
  // --- AI systems: scale intuition the definitions do not carry -----------
  {
    id: 'grounding-strength',
    termId: 'hallucination',
    prompt: 'Order these measures by how much they reduce invented answers, least first.',
    items: [
      { label: 'Telling the model in the prompt not to make things up', note: 'Costs nothing and buys almost nothing, because the model cannot tell which of its claims are invented.' },
      { label: 'Adding examples of good answers to the prompt', note: 'Shapes the style and the shape of an answer far more than it shapes its truth.' },
      { label: 'Retrieving source passages and requiring citations', note: 'The first real change: there is now something a claim can be checked against.' },
      { label: 'Refusing to answer when nothing relevant was retrieved', note: 'The only one that removes the failure rather than making it less likely.' },
    ],
  },
  {
    id: 'eval-confidence',
    termId: 'eval',
    prompt: 'Order these ways of knowing a change worked by how much confidence they give, least first.',
    items: [
      { label: 'Trying three examples by hand and liking the output', note: 'Measures the three cases you happened to think of while feeling optimistic.' },
      { label: 'Running a frozen set of cases with known answers', note: 'Repeatable and comparable across changes, but only over the cases somebody wrote down.' },
      { label: 'Grading a sample of real production traffic', note: 'Real distribution, including the inputs nobody would have invented.' },
      { label: 'Splitting live traffic and comparing an outcome metric', note: 'Measures what users actually did differently, which is the only claim that survives a board meeting.' },
    ],
  },
  {
    id: 'guardrail-strength',
    termId: 'guardrail',
    prompt: 'Order these controls by how hard they are to talk past, weakest first.',
    items: [
      { label: 'An instruction in the prompt saying not to do it', note: 'Advisory. Anything written in text can be argued with in text.' },
      { label: 'A filter scanning the output before it is shown', note: 'Catches the obvious shapes and misses the paraphrase.' },
      { label: 'A schema the output must parse into', note: 'Structurally enforced, so a refusal is a parse failure rather than a judgment call.' },
      { label: 'A credential that cannot perform the action at all', note: 'Nothing to talk past. The service refuses regardless of what the model was convinced of.' },
    ],
  },
  {
    id: 'autonomy-risk',
    termId: 'agent-loop',
    prompt: 'Order these designs by how much can go wrong in a single run, least first.',
    items: [
      { label: 'One call, no tools, output shown to a person', note: 'The worst case is a bad sentence that somebody reads before acting on it.' },
      { label: 'A fixed sequence of steps with a model in one of them', note: 'The path is known, so the blast radius is whatever that one step touches.' },
      { label: 'A loop choosing its own steps with read-only access', note: 'It can waste time and money, and it can read things you did not picture it reading.' },
      { label: 'A loop with write access and no ceiling on its steps', note: 'It can do unbounded damage, unboundedly many times, before anyone notices.' },
    ],
  },
  {
    id: 'multimodal-token-cost',
    termId: 'multimodal-input',
    prompt: 'Order these by roughly how many tokens they consume, fewest first.',
    items: [
      { label: 'A one-line question', note: 'A dozen tokens. Free, in practice.' },
      { label: 'A page of plain text', note: 'Around 500 tokens, and the model reads every word of it.' },
      { label: 'A screenshot of that same page', note: 'Well over a thousand — the picture of the words costs several times what the words cost.' },
      { label: 'A short video clip', note: 'Sampled into many frames, each priced like an image. This is where budgets disappear.' },
    ],
  },
  {
    id: 'answer-architecture-cost',
    termId: 'cost-per-request',
    prompt: 'Order these architectures by what one answer costs to serve, cheapest first.',
    items: [
      { label: 'A cache hit on an identical question', note: 'No model runs at all, so the only cost is the lookup.' },
      { label: 'A single call to a small model', note: 'One generation, priced at the cheapest tier that can do the job.' },
      { label: 'Retrieval, a rerank, then a generation', note: 'Three or four billable calls, and the retrieved context makes the last one the expensive one.' },
      { label: 'The same pipeline with long reasoning and a grader', note: 'Reasoning tokens nobody reads, plus a second model call to check the first.' },
    ],
  },
  {
    id: 'data-exposure',
    termId: 'model-data-boundary',
    prompt: 'Order these deployments by how much customer data leaves their control, least first.',
    items: [
      { label: 'Weights running inside the customer’s own network', note: 'Nothing leaves. This is what regulated buyers ask for and rarely want to pay for.' },
      { label: 'A vendor API with contractual zero retention', note: 'Data crosses the boundary and is not kept, which is a promise rather than a mechanism.' },
      { label: 'A vendor API retaining inputs for abuse review', note: 'Copies exist on somebody else’s disk for a stated window, and that window is in the contract.' },
      { label: 'A consumer product that trains on what is typed into it', note: 'The data becomes part of a model other people use. There is no recall from here.' },
    ],
  },
  {
    id: 'injection-exposure',
    termId: 'indirect-injection',
    prompt: 'Order these content sources by how safe they are to feed a model that holds tools, safest first.',
    items: [
      { label: 'Instruction text your own team wrote and reviewed', note: 'Trusted because somebody is accountable for every line of it.' },
      { label: 'Internal documents from an approved system', note: 'Trusted in practice, and still a path in if anyone can edit that wiki.' },
      { label: 'A file uploaded by the customer', note: 'Chosen by someone outside your organization, and read with your permissions.' },
      { label: 'A web page the model decided to fetch', note: 'Content chosen by the model from a source chosen by nobody. Assume it is hostile.' },
    ],
  },

  // --- Microservices: the same, for distributed systems -------------------
  {
    id: 'failure-spread',
    termId: 'cascading-failure',
    prompt: 'Order these failures by how far they spread, least first.',
    items: [
      { label: 'One instance killed for exceeding its memory ceiling', note: 'The platform replaces it and the other instances absorb the traffic.' },
      { label: 'A slow dependency called through its own connection pool', note: 'Calls to it queue and fail; everything not calling it carries on.' },
      { label: 'A slow dependency called through a shared pool', note: 'It occupies every connection in the process, so unrelated work starves behind it.' },
      { label: 'The database every service reads from saturating', note: 'Nothing has an alternative, so the whole product is down at once.' },
    ],
  },
  {
    id: 'consistency-coordination',
    termId: 'saga',
    prompt: 'Order these approaches by how much coordination they need, least first.',
    items: [
      { label: 'A transaction inside one service and one store', note: 'The database does the work. Nothing has to be designed.' },
      { label: 'A write plus an outbox row, published afterwards', note: 'One transaction still, with delivery made somebody else’s problem after it commits.' },
      { label: 'A sequence of local steps with a compensation for each', note: 'Every step needs an undo written by hand, and the undo can fail too.' },
      { label: 'A distributed commit across several stores at once', note: 'Every participant blocks on every other. This is why almost nobody does it.' },
    ],
  },
  {
    id: 'delivery-guarantees',
    termId: 'at-least-once-delivery',
    prompt: 'Order these delivery guarantees from weakest to strongest.',
    items: [
      { label: 'Send and never check', note: 'The message may simply not arrive, and nothing anywhere will say so.' },
      { label: 'Delivered at most one time', note: 'Never duplicated, sometimes lost. Fine for a metric, wrong for a payment.' },
      { label: 'Delivered one or more times', note: 'Never lost, sometimes doubled. What almost every real broker actually offers.' },
      { label: 'Delivered one or more times, into a consumer that deduplicates', note: 'Never lost and never applied twice — built by you, on top of the line above.' },
    ],
  },
  {
    id: 'ship-independence',
    termId: 'distributed-monolith',
    prompt: 'Order these architectures by how independently one team can ship, least first.',
    items: [
      { label: 'Separate deployables sharing one database schema', note: 'Worse than a monolith: a coordinated release, plus the network in between.' },
      { label: 'A single deployable with one release train', note: 'Everyone ships together, but at least the coupling is visible and the calls are local.' },
      { label: 'Services owning their own stores, calling each other synchronously', note: 'Deployable alone, but a slow neighbor is still your outage.' },
      { label: 'Services owning their own stores, reacting to published facts', note: 'A consumer can be added, changed, or removed without touching the producer.' },
    ],
  },
  {
    id: 'timeout-chain',
    termId: 'timeout-budget',
    prompt: 'Order these call chains by how long a user can end up waiting, shortest first.',
    items: [
      { label: 'One hop with a 300 millisecond ceiling', note: 'The worst case is stated, and it is a third of a second.' },
      { label: 'Three hops sharing a two-second allowance', note: 'The total is fixed in advance and divided up, so depth does not change it.' },
      { label: 'Five hops each allowing themselves ten seconds', note: 'Nobody chose fifty seconds. It is what independently reasonable numbers multiply to.' },
      { label: 'The same five hops, each retrying three times', note: 'The multiplication now happens twice, and the user gave up long ago.' },
    ],
  },
  {
    id: 'tenant-separation',
    termId: 'tenant-boundary',
    prompt: 'Order these separations by how strongly they keep customers apart, weakest first.',
    items: [
      { label: 'A tenant column filtered by application code', note: 'One forgotten clause in one query is a cross-customer leak.' },
      { label: 'A separate schema per customer in one database', note: 'The connection decides what is reachable, so a missing clause returns nothing rather than somebody else’s rows.' },
      { label: 'Separate namespaces with network rules between them', note: 'A compromised workload cannot open a connection to the neighbor at all.' },
      { label: 'A separate cluster per customer', note: 'Nothing is shared, and you now operate one estate per customer.' },
    ],
  },
  {
    id: 'overload-response',
    termId: 'backpressure',
    prompt: 'Order these responses to overload by how well the system comes through it, worst first.',
    items: [
      { label: 'Accept everything and buffer it in memory', note: 'The failure arrives later, further away, and as an out-of-memory kill.' },
      { label: 'Accept everything into a bigger buffer', note: 'The same failure, bought an hour of delay, with more work lost when it lands.' },
      { label: 'Refuse low-priority work immediately', note: 'Something is turned away on purpose, and the rest is still served properly.' },
      { label: 'Refuse early and tell upstream to slow down', note: 'The queue stops growing at the source, which is the only place it can actually stop.' },
    ],
  },
  {
    id: 'parseability',
    termId: 'structured-output',
    prompt: 'Order these techniques by how reliably the response parses, least first.',
    items: [
      { label: 'Asking in the prompt for JSON', note: 'Works most of the time, and the failures arrive as an apology wrapped around the object.' },
      { label: 'Asking, plus an example of the exact shape', note: 'The example pins down the field names, which is most of what goes wrong.' },
      { label: 'Passing a schema the provider enforces', note: 'The shape becomes a constraint on generation rather than a request in prose.' },
      { label: 'Constrained decoding that cannot emit an invalid token', note: 'Invalid output is not unlikely, it is unreachable. Parsing stops being a failure mode.' },
    ],
  },
  {
    id: 'variation-tolerance',
    termId: 'temperature',
    prompt: 'Order these tasks by how much output variation they can tolerate, least first.',
    items: [
      { label: 'Pulling a date out of a contract into a database column', note: 'One right answer. Any variation at all is a bug.' },
      { label: 'Sorting a ticket into one of six labels', note: 'A small fixed set, where the same input should always land in the same place.' },
      { label: 'Drafting a reply for a person to edit', note: 'Several good answers exist, and a human sees it before anyone else does.' },
      { label: 'Suggesting subject lines to choose between', note: 'Variation is the product. Identical suggestions would be the failure.' },
    ],
  },
  {
    id: 'chunk-precision',
    termId: 'chunking',
    prompt: 'Order these splits by how precisely one clause can be located, worst first.',
    items: [
      { label: 'The whole eighty-page contract as one piece', note: 'Retrieval either returns everything or nothing, and the window cannot hold it.' },
      { label: 'One chapter per piece', note: 'Better, and the model still has to find the clause inside ten pages of neighbors.' },
      { label: 'One section per piece, with its heading attached', note: 'The heading is what makes the piece make sense on its own once it is out of context.' },
      { label: 'One paragraph per piece, carrying its heading and source', note: 'Precise, at the cost of pieces that need their neighbors — which is what the overlap is for.' },
    ],
  },
  // --- Closing the last four categories, so a single-category drill can
  // --- reach every mode the engine offers ---------------------------------
  {
    id: 'integration-freshness',
    termId: 'webhook',
    prompt: 'Order these integration styles by how soon the caller learns something changed, slowest first.',
    items: [
      { label: 'A file dropped on a server overnight', note: 'Up to a day behind, and nobody finds out on a bank holiday.' },
      { label: 'Polling for changes every fifteen minutes', note: 'Bounded lag, paid for with requests that almost always find nothing.' },
      { label: 'A callback fired when the change happens', note: 'Seconds, and the cost moves to handling retries and duplicates.' },
      { label: 'A connection held open and streamed to', note: 'As close to immediate as it gets, and something now has to keep the connection alive.' },
    ],
  },
  {
    id: 'failure-visibility',
    termId: 'error-handling',
    prompt: 'Order these responses to an unexpected value by how much they help whoever debugs it, worst first.',
    items: [
      { label: 'Catching it and carrying on silently', note: 'The symptom appears somewhere else entirely, hours later, with no trail back.' },
      { label: 'Logging it and carrying on', note: 'There is evidence, provided somebody thinks to go looking for it.' },
      { label: 'Returning a typed failure the caller has to handle', note: 'The caller cannot ignore it by accident, because the compiler will not let them.' },
      { label: 'Making the bad state impossible to represent', note: 'Nothing to handle, because the case cannot be constructed in the first place.' },
    ],
  },
  {
    id: 'type-safety-ladder',
    termId: 'type-assertion',
    prompt: 'Order these ways of typing an unknown value by how much checking survives, least first.',
    items: [
      { label: 'Casting it to any', note: 'Every check downstream is switched off, silently, for the rest of its life.' },
      { label: 'Asserting it is the shape you expect', note: 'One unchecked claim. The compiler believes you, and nothing verifies it at runtime.' },
      { label: 'Narrowing it with a hand-written guard', note: 'A real check runs, and its correctness is now your problem rather than the compiler’s.' },
      { label: 'Parsing it with a schema that returns a typed result', note: 'The check and the type come from one declaration, so they cannot disagree.' },
    ],
  },
  {
    id: 'requirement-firmness',
    termId: 'acceptance-criteria',
    prompt: 'Order these statements of what to build by how little room they leave for argument, least first.',
    items: [
      { label: '“Make the approvals flow better”', note: 'Two people will read this as two different projects and both will be right.' },
      { label: 'A list of the features it should have', note: 'Names the parts, says nothing about when any of them is finished.' },
      { label: 'Checkable statements about observable behavior', note: 'Each one is true or false when you look at the running system.' },
      { label: 'The same statements, plus what happens when each fails', note: 'Covers the half of the work that only ever surfaces during the demo.' },
    ],
  },
  {
    id: 'auth-strength',
    termId: 'authentication',
    prompt: 'Order these ways of proving who someone is by how hard they are to defeat, weakest first.',
    items: [
      { label: 'A password on its own', note: 'Reused across sites, and already in a breach dump somewhere.' },
      { label: 'A password plus a code sent by text', note: 'Stops the reused password, and not the person who moved the phone number.' },
      { label: 'A password plus a code from an authenticator app', note: 'No phone number to steal, but the code can still be typed into a convincing fake page.' },
      { label: 'A hardware key bound to the site’s origin', note: 'The key refuses to answer the fake page at all, so there is nothing to phish.' },
    ],
  },
  // --- Interface design: judgments you cannot memorize -------------------
  {
    id: 'clickability',
    termId: 'affordance',
    prompt: 'Order these by how clearly they say "this does something", least first.',
    items: [
      { label: 'Text in the same color and weight as everything around it', note: 'Nothing marks it out. People find it by accident or never.' },
      { label: 'Text that changes color only when the pointer is over it', note: 'Discoverable by sweeping the mouse around, and completely invisible on a touch screen.' },
      { label: 'Underlined text in the link color', note: 'Two signals at rest, one of which survives being colour-blind.' },
      { label: 'A filled button with a raised edge and a label', note: 'Shape, fill and words all say the same thing before anybody touches it.' },
    ],
  },
  {
    id: 'option-distance',
    termId: 'progressive-disclosure',
    prompt: 'Order these by how much effort it costs somebody to reach an option, least first.',
    items: [
      { label: 'Visible on the screen they are already looking at', note: 'Free, and it spends screen space and attention on everybody who does not need it.' },
      { label: 'Behind a collapsed section on that same screen', note: 'One click, and the heading still tells people the option exists.' },
      { label: 'On another view within the same feature', note: 'They have to know it is there, because nothing on this screen says so.' },
      { label: 'In a settings area elsewhere in the product', note: 'Effectively undiscoverable. Support will be explaining where it lives for years.' },
    ],
  },
  {
    id: 'surface-separation',
    termId: 'elevation',
    prompt: 'Order these ways of lifting a surface off its background by how much visual weight they add, least first.',
    items: [
      { label: 'A slightly different tone', note: 'Almost free, and enough to separate two planes when the tones are chosen carefully.' },
      { label: 'A hairline border', note: 'A definite edge, and one more line competing for attention on a dense screen.' },
      { label: 'A border and a tone change together', note: 'Unmistakable, and starting to look like a box rather than a plane.' },
      { label: 'A large soft shadow', note: 'Reads as genuinely floating, which is why it should be reserved for things that actually do.' },
    ],
  },
  {
    id: 'click-feedback',
    termId: 'interaction-state',
    prompt: 'Order these responses to a click by how much they reassure the person who clicked, least first.',
    items: [
      { label: 'Nothing visible happens at all', note: 'Indistinguishable from a broken button, which is why they will press it again.' },
      { label: 'The control darkens for a moment', note: 'The press registered. Whether the work started is still unknown.' },
      { label: 'The label is replaced by a spinner and the control refuses a second press', note: 'The work is under way, and a double submission is now impossible.' },
      { label: 'The result itself appears', note: 'Nothing left to reassure anybody about. Everything above this is a stand-in for it.' },
    ],
  },
  {
    id: 'agent-pattern-autonomy',
    termId: 'multi-agent-system',
    prompt: 'Order these designs by how much of the control flow the model decides, least first.',
    items: [
      { label: 'A fixed sequence of calls with a check between each', note: 'An engineer wrote every step. The model only fills in the content of each one.' },
      { label: 'A classifier that sends each request down one of five known lanes', note: 'The model picks a branch, but every branch was written in advance.' },
      { label: 'A lead model that decides how to split each task and delegates the pieces', note: 'The shape of the work is chosen at run time, though each piece is still bounded by its brief.' },
      { label: 'A loop that chooses its own tools, its own next step and when to stop', note: 'Everything is decided by the model, which is why the step limit and permissions carry all the safety.' },
    ],
  },
  {
    id: 'restart-loss',
    termId: 'durable-execution',
    prompt: 'Order these runtimes by how much work is lost when the server restarts mid-run, least first.',
    items: [
      { label: 'An engine that records every completed step and replays the results', note: 'Nothing is re-executed; the run continues at the first unfinished step.' },
      { label: 'State saved at the end of each major phase', note: 'The phase in progress is redone, so its side effects must be safe to repeat.' },
      { label: 'The chat transcript saved, but not the external state it changed', note: 'The run must re-derive what it already did, and often does some of it twice.' },
      { label: 'A loop held entirely in memory', note: 'Everything is lost, and the side effects it already caused are still out in the world.' },
    ],
  },
  {
    id: 'coding-blast-radius',
    termId: 'permission-mode',
    prompt: 'Order these setups by how much damage an unnoticed mistake can do, least first.',
    items: [
      { label: 'Read-only exploration that can only propose changes', note: 'The worst case is a bad proposal, which a person reads before anything happens.' },
      { label: 'Free rein inside a disposable sandbox with no credentials or network', note: 'Mistakes are confined to a copy that is thrown away at the end.' },
      { label: 'Each command approved by a person in their own checkout', note: 'A human checks every step, but approval fatigue means the fortieth click is rarely read.' },
      { label: 'Everything auto-approved on a laptop holding production credentials', note: 'One wrong command reaches real systems before anyone sees it.' },
    ],
  },
  {
    id: 'change-evidence',
    termId: 'verification-loop',
    prompt: 'Order these by how strongly they show a change works, weakest first.',
    items: [
      { label: 'The summary says the bug is fixed', note: 'A claim generated by the same process that wrote the change.' },
      { label: 'The model reread its own diff and found no problems', note: 'Catches typos, but shares every blind spot that produced the bug.' },
      { label: 'The typechecker and unit tests are green', note: 'Objective, but only over what the tests happen to cover.' },
      { label: 'The full suite is green and the app was run to show the fixed behavior', note: 'Evidence about the behavior somebody actually asked for, not only the code around it.' },
    ],
  },
  {
    id: 'reliability-metrics',
    termId: 'pass-at-k',
    prompt: 'Order these scores for one assistant that solves a task 60% of the time, highest first.',
    items: [
      { label: 'At least one of five attempts succeeds', note: 'About 99%. Five tries hide almost any unreliability.' },
      { label: 'At least one of three attempts succeeds', note: 'About 94%. Still flattering for anything that runs once.' },
      { label: 'A single attempt succeeds', note: 'Exactly 60%, which is what a customer who gets one try experiences.' },
      { label: 'All three of three attempts succeed', note: 'About 22%. This is the consistency a workflow running unattended every day needs.' },
    ],
  },
  {
    id: 'grading-cost',
    termId: 'outcome-grading',
    prompt: 'Order these ways of grading a run by cost per graded run, cheapest first.',
    items: [
      { label: 'An exact query against the end state', note: 'Milliseconds and free, but only possible when the right answer can be checked in code.' },
      { label: 'Rules over the recorded calls, such as forbidden tools or argument limits', note: 'Still code, but it has to parse the whole path rather than one row.' },
      { label: 'A model grader reading the transcript against a rubric', note: 'Costs a model call per run and needs its own calibration against people.' },
      { label: 'An expert reading the full transcript', note: 'The most trustworthy and by far the slowest, so it is used to calibrate the others.' },
    ],
  },
  {
    id: 'exfiltration-risk',
    termId: 'lethal-trifecta',
    prompt: 'Order these assistants by the risk that a hostile document leaks private data, lowest first.',
    items: [
      { label: 'Reads only public documentation and replies to the person asking', note: 'There is nothing private to leak.' },
      { label: 'Reads private records, but never sees content from outside the company', note: 'Private data is present, but no attacker gets to write instructions into the context.' },
      { label: 'Reads private records and inbound email, but can only reply in the chat', note: 'An injected instruction can now act, but has no channel to send the data away on.' },
      { label: 'Reads private records and inbound email, and can fetch any web address', note: 'All three legs are present: one crafted email can send the records to an attacker in a URL.' },
    ],
  },
  {
    id: 'leverage-ladder',
    termId: 'leverage-point',
    prompt: 'Order these interventions by how much they tend to change a system\'s behavior, least first.',
    items: [
      { label: 'Changing a number, such as a timeout, a threshold or a headcount', note: 'The easiest lever to pull and the weakest: the structure producing the behavior is untouched.' },
      { label: 'Adding a buffer, such as a bigger queue or more stock', note: 'Buys time against variation, but the same pressures fill it eventually.' },
      { label: 'Changing who sees what, such as showing each team its own costs', note: 'Information that reaches the people who can act on it closes a loop that was open.' },
      { label: 'Changing the rules, such as who carries the pager for a service', note: 'Rules decide incentives, and incentives decide what everyone does next.' },
      { label: 'Changing the goal the system is pursuing', note: 'Every loop inside the system reorganizes around a new target.' },
    ],
  },
  {
    id: 'feedback-lag',
    termId: 'feedback-delay',
    prompt: 'Order these autoscalers by how far they overshoot after a traffic spike, least first.',
    items: [
      { label: 'Reads metrics every 10 seconds and adds capacity in 20 seconds', note: 'Sees the effect of its own action almost immediately, so it stops close to the target.' },
      { label: 'Reads metrics every minute and adds capacity in 2 minutes', note: 'Keeps adding for a couple of minutes after it already has enough.' },
      { label: 'Reads 5-minute averages and adds capacity in 5 minutes', note: 'By the time the extra capacity shows up in its data, it has asked for far too much.' },
      { label: 'Reads 15-minute averages and adds capacity in 10 minutes', note: 'Reacting to a world that no longer exists, it swings between too many and too few.' },
    ],
  },
  {
    id: 'queue-wait-by-utilization',
    termId: 'utilization',
    prompt: 'Order these by average time spent waiting in the queue, shortest first.',
    items: [
      { label: 'A server that is 50% busy', note: 'On average a request waits about as long as the work itself takes.' },
      { label: 'A server that is 80% busy', note: 'About four times the work time. Still fine, but bursts are now visible.' },
      { label: 'A server that is 95% busy', note: 'About nineteen times the work time. This is where users start to complain.' },
      { label: 'A server that is 99% busy', note: 'About ninety-nine times the work time, and any burst makes it far worse.' },
    ],
  },
  {
    id: 'requests-per-second',
    termId: 'back-of-envelope',
    prompt: 'Order these workloads by average requests per second, fewest first.',
    items: [
      { label: 'A million requests a day', note: 'About 12 per second. One small server, with room to spare.' },
      { label: '10,000 people each making one request a minute', note: 'About 170 per second. Still a single well-built service.' },
      { label: '100 million requests a day', note: 'About 1,200 per second, and several times that at peak.' },
      { label: 'A billion requests a day', note: 'About 12,000 per second: now the design has to be spread across many machines.' },
    ],
  },
  {
    id: 'amdahl-ceiling',
    termId: 'amdahls-law',
    prompt: 'Order these jobs by the most speedup unlimited machines could give them, smallest first.',
    items: [
      { label: 'Half the job must run on one machine', note: 'At most twice as fast, however many machines you add.' },
      { label: 'A tenth of the job must run on one machine', note: 'At most ten times as fast.' },
      { label: 'A twentieth of the job must run on one machine', note: 'At most twenty times as fast.' },
      { label: 'One hundredth of the job must run on one machine', note: 'At most a hundred times as fast, and only with a great many machines.' },
    ],
  },
  {
    id: 'database-knowledge',
    termId: 'repository-pattern',
    prompt: 'Order these designs by how much the business code knows about the database, most first.',
    items: [
      { label: 'SQL strings written inside request handlers', note: 'The business code is the database code. Every schema change touches it.' },
      { label: 'Domain classes with their own save() and find() methods', note: 'The rules and the persistence share one class, so neither can change alone.' },
      { label: 'A service calling a query class with table-shaped methods', note: 'The SQL is hidden, but the method names still follow the tables.' },
      { label: 'Domain code using a collection interface it defines itself', note: 'The rules know only what they asked for; storage plugs in from outside.' },
    ],
  },
  {
    id: 'connection-wait',
    termId: 'connection-pool',
    prompt: 'Order these by how long a query waits before the database starts on it, shortest first.',
    items: [
      { label: 'Borrowing a free session from a warm set of open ones', note: 'Microseconds. The handshake was paid long ago.' },
      { label: 'Opening a new session to a database in the same datacenter', note: 'A few milliseconds of network handshake and authentication, on every request.' },
      { label: 'Opening a new encrypted session to a database on another continent', note: 'Several round trips at 100 milliseconds or more each, before any SQL is sent.' },
      { label: 'Waiting behind 50 requests for a set of 10 sessions each held for 200 ms', note: 'About a second: five rounds of 200 ms before your turn. Exhaustion is the slowest case of all.' },
    ],
  },
  {
    id: 'change-spread',
    termId: 'coupling-and-cohesion',
    prompt: 'Order these ways two modules can depend on each other by how far a change spreads, least first.',
    items: [
      { label: 'Calling each other only through a small published interface', note: 'Anything behind the interface can change freely.' },
      { label: 'Sharing a library of common types', note: 'A change to a shared type reaches every user of it, but the compiler finds them.' },
      { label: 'Reading and writing each other\'s database tables', note: 'A column rename breaks the other module at run time, and nothing warns you.' },
      { label: 'Sharing global mutable state', note: 'Any change anywhere can alter behavior anywhere, depending on what ran first.' },
    ],
  },
  {
    id: 'testability-ladder',
    termId: 'dependency-inversion',
    prompt: 'Order these versions of order logic by how hard they are to test without real infrastructure, hardest first.',
    items: [
      { label: 'It creates its own email client inside the function', note: 'There is no way to test it without sending email, or patching the module.' },
      { label: 'It receives a concrete EmailClient in its constructor', note: 'A fake can be passed in, but it has to look exactly like the email library.' },
      { label: 'It receives a Notifier interface that the order module defines', note: 'Any small fake that implements the interface will do.' },
      { label: 'It returns the notifications to send and does no sending itself', note: 'Nothing to fake at all: call it and inspect the result.' },
    ],
  },
  {
    id: 'weights-memory',
    termId: 'vram',
    prompt: 'Order these by the GPU memory their weights need, least first.',
    items: [
      { label: 'A 7B model at 4 bits per weight', note: 'About 3.5 GB. Fits on a laptop GPU.' },
      { label: 'A 7B model at 16 bits per weight', note: 'About 14 GB. One consumer graphics card, just.' },
      { label: 'A 70B model at 4 bits per weight', note: 'About 35 GB. One large data-center GPU.' },
      { label: 'A 70B model at 16 bits per weight', note: 'About 140 GB. More than any single GPU, so it must be split across several.' },
    ],
  },
  {
    id: 'serving-memory',
    termId: 'kv-cache',
    prompt: 'Order these by how much GPU memory they occupy, smallest first.',
    items: [
      { label: 'The stored attention state for a 1,000-token chat on an older 7B model', note: 'Roughly half a gigabyte. Small for one chat, large across hundreds of them.' },
      { label: 'The weights of a 7B model at 4 bits', note: 'About 3.5 GB, loaded once and shared by every request.' },
      { label: 'The stored attention state for one 100,000-token conversation on a 70B model', note: 'Tens of gigabytes, for a single conversation. This is what long context really costs.' },
      { label: 'The weights of a 70B model at 16 bits', note: 'About 140 GB. The fixed cost before anyone sends a request.' },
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
