/**
 * Deck cards: the judgement half of the swipe deck.
 *
 * A concept card is derived from a `Term` and needs no authoring — the title
 * on the front, the definition and example on the back. These four kinds are
 * the ones the backlog asks for by name, and they exist because a deck of
 * definitions would be the shallow flashcard app the spec explicitly rules
 * out. Each of these asks for a decision instead:
 *
 *  - **myth** — a confident claim that is usually wrong. True or false.
 *  - **tradeoff** — a situation and two defensible approaches. Which fits.
 *  - **debug** — a symptom from production. What caused it.
 *  - **ship** — an implementation. Would you put it in front of customers.
 *
 * Every card names the concepts it exercises, and answering moves each of
 * those review records. That is the whole reason the deck is worth building
 * inside this app rather than beside it: a swipe is not a separate score.
 */

export type CardKind = 'myth' | 'tradeoff' | 'debug' | 'ship';

/** The decisions a ship card can ask for. Fixed, so the options never vary. */
export const shipDecisions = [
  'Ship it',
  'Needs evals',
  'Needs citations',
  'Needs human review',
  'Needs a cost or latency check',
  'Needs a security review',
  'Do not ship',
] as const;

export type ShipDecision = (typeof shipDecisions)[number];

export type DeckCard = {
  id: string;
  kind: CardKind;
  /** Concepts this card exercises. Answering moves every one of these records. */
  termIds: string[];
  /** The front of the card. */
  prompt: string;
  /** What the learner picks between. Ship cards use `shipDecisions`. */
  options: string[];
  answer: string;
  /** Why, shown after answering. This is the part worth reading. */
  because: string;
  /** What else the situation needed. Shown after; never part of the grade. */
  alsoTrue?: string[];
};

const TRUE_FALSE = ['True', 'False'];

export const deckCards: DeckCard[] = [
  // --- Myths: confident claims that are usually wrong ---------------------
  {
    id: 'myth-window-vs-retrieval',
    kind: 'myth',
    termIds: ['context-window', 'rag', 'token-budget'],
    prompt: 'A big enough context window removes the need for retrieval — you can just put everything in the prompt.',
    options: TRUE_FALSE,
    answer: 'False',
    because:
      'You pay for every token on every call, latency grows with the amount you send, and a model asked to find one clause in two hundred pages does measurably worse than one handed the right six paragraphs.',
    alsoTrue: ['Cost and latency scale with what you send, not with what turns out to be relevant.', 'Retrieval is also what lets you filter by tenant before the model sees anything.'],
  },
  {
    id: 'myth-temperature-zero',
    kind: 'myth',
    termIds: ['non-determinism', 'temperature', 'sampling-parameters'],
    prompt: 'Setting temperature to zero makes the output deterministic.',
    options: TRUE_FALSE,
    answer: 'False',
    because:
      'It makes the output far more repeatable, which is not the same thing. Batching, hardware and provider-side changes can still produce different text for identical input, which is why an exact-match assertion is the wrong test to write.',
  },
  {
    id: 'myth-finetune-for-knowledge',
    kind: 'myth',
    termIds: ['fine-tuning', 'rag'],
    prompt: 'When the model does not know your company data, fine-tuning is the fix.',
    options: TRUE_FALSE,
    answer: 'False',
    because:
      'Fine-tuning teaches behaviour and format far more reliably than it teaches facts, and it freezes whatever it learned on the day you trained. Data that changes needs retrieval; a house style needs fine-tuning.',
  },
  {
    id: 'myth-judge-beats-humans',
    kind: 'myth',
    termIds: ['llm-as-judge', 'inter-rater-agreement'],
    prompt: 'A well-built model judge can grade more accurately than the humans it was calibrated against.',
    options: TRUE_FALSE,
    answer: 'False',
    because:
      'It was built to imitate those verdicts, so their agreement with each other is its ceiling. If two reviewers agree on only two thirds of cases, no judge trained on their rubric is more trustworthy than that.',
  },
  {
    id: 'myth-prompt-guardrail',
    kind: 'myth',
    termIds: ['agent-permission-scope', 'guardrail', 'indirect-injection'],
    prompt: 'Writing "never delete customer records" in the system prompt is an adequate control on an agent that can delete records.',
    options: TRUE_FALSE,
    answer: 'False',
    because:
      'Anything a prompt enforces, a prompt can be talked out of — and the hostile text does not have to come from the chat box, it can arrive inside a document the agent retrieves. The credential is the only part an attacker cannot argue with.',
  },
  {
    id: 'myth-streaming-faster',
    kind: 'myth',
    termIds: ['streaming', 'time-to-first-token', 'latency'],
    prompt: 'Streaming makes the answer arrive faster.',
    options: TRUE_FALSE,
    answer: 'False',
    because:
      'The complete answer lands at the same moment either way. What changes is that the reader starts reading immediately, so the wait becomes visible rather than shorter — which is worth a great deal, and is a different claim.',
  },
  {
    id: 'myth-told-it-not-to',
    kind: 'myth',
    termIds: ['hallucination', 'provenance'],
    prompt: 'Instructing the model not to make things up measurably reduces invented answers.',
    options: TRUE_FALSE,
    answer: 'False',
    because:
      'The model cannot tell which of its own claims are invented, so an instruction to stop gives it nothing to act on. What works is giving it sources and requiring citations, so there is something a claim can be checked against.',
  },
  {
    id: 'myth-exactly-once',
    kind: 'myth',
    termIds: ['at-least-once-delivery', 'idempotent-consumer'],
    prompt: 'A good message queue can guarantee each message is delivered exactly one time.',
    options: TRUE_FALSE,
    answer: 'False',
    because:
      'The gap between doing the work and acknowledging it cannot be closed, so a crash in between means redelivery. What vendors sell as exactly-once is at-least-once plus deduplication inside one narrow boundary — outside it, the consumer has to be safe to run twice.',
  },

  // --- Tradeoffs: two defensible approaches, one situation ----------------
  {
    id: 'tradeoff-rag-vs-finetune',
    kind: 'tradeoff',
    termIds: ['rag', 'fine-tuning', 'index-freshness'],
    prompt:
      'A support assistant has to answer from a returns policy that legal revises most weeks. Which approach fits?',
    options: ['Retrieve the policy at answer time', 'Fine-tune a model on the policy'],
    answer: 'Retrieve the policy at answer time',
    because:
      'The content changes faster than any training cycle. Retrieval makes a policy update a re-index; fine-tuning makes it a retraining project, and in between the model confidently quotes the old rule.',
  },
  {
    id: 'tradeoff-topk-vs-rerank',
    kind: 'tradeoff',
    termIds: ['reranking', 'top-k', 'retrieval'],
    prompt:
      'The right passage is being retrieved, but it comes back ninth and the model answers from the first three. What helps more?',
    options: ['Rerank the candidates before the prompt', 'Retrieve more candidates'],
    answer: 'Rerank the candidates before the prompt',
    because:
      'The passage is already in the candidate set, so fetching more of them does not help and dilutes the context further. The problem is ordering, and a cross-encoder over the shortlist is exactly the tool for it.',
  },
  {
    id: 'tradeoff-routing-vs-one-model',
    kind: 'tradeoff',
    termIds: ['model-routing', 'cost-per-request', 'extended-thinking'],
    prompt:
      'Nine in ten requests are a two-word classification; the tenth is genuine analysis. The bill is the complaint. What do you change first?',
    options: ['Route by difficulty to different models', 'Shorten the system prompt'],
    answer: 'Route by difficulty to different models',
    because:
      'Trimming the prompt saves a little on every call and is what people reach for first. Sending the easy ninety per cent to a cheaper model changes the shape of the bill, and most teams never do it.',
  },
  {
    id: 'tradeoff-batch-vs-interactive',
    kind: 'tradeoff',
    termIds: ['batch-inference', 'throughput', 'cost-per-request'],
    prompt:
      'A customer wants five years of archived correspondence categorised. Nobody is waiting for it; they do care about the invoice. How do you run it?',
    options: ['Submit it as an offline batch', 'Run it through the live endpoint at a slow rate'],
    answer: 'Submit it as an offline batch',
    because:
      'Nothing about this work needs an answer while somebody waits, and paying interactive prices for it is a choice nobody made deliberately. Rate-limiting the live path gets the same latency you did not need at the price you did not want.',
  },
  {
    id: 'tradeoff-shadow-vs-canary',
    kind: 'tradeoff',
    termIds: ['shadow-mode', 'canary-release', 'ab-test'],
    prompt:
      'You want to measure a new extraction pipeline on real production traffic, and the customer has been explicit that no user may see its output. Which release shape?',
    options: ['Run it in shadow against live traffic', 'Canary it to one per cent of users'],
    answer: 'Run it in shadow against live traffic',
    because:
      'A canary is real traffic and real exposure — one per cent of users see it, which is the thing you were told not to do. Shadow gives you the full distribution and zero user risk, at the cost of running everything twice.',
  },

  // --- Debug: a symptom, and what actually caused it ----------------------
  {
    id: 'debug-repeated-tool-call',
    kind: 'debug',
    termIds: ['tool-error-recovery', 'tool-schema', 'step-limit'],
    prompt:
      'An agent sends the identical failing API call eleven times in a row before the run is cut off. What is the most likely cause?',
    options: [
      'The tool returns a bare status code with no explanation',
      'The model is too small for the task',
      'The retry policy has no backoff',
      'The context window filled up',
    ],
    answer: 'The tool returns a bare status code with no explanation',
    because:
      'The model cannot correct an argument it was never told was wrong. "400" gives it nothing to change, so it does the only thing it can and tries again. A message naming the invalid field turns eleven attempts into two.',
    alsoTrue: ['A step limit would have bounded the damage, but it would not have fixed the behaviour.'],
  },
  {
    id: 'debug-stale-citation',
    kind: 'debug',
    termIds: ['index-freshness', 'ingestion-pipeline', 'provenance'],
    prompt:
      'A customer says the assistant quoted last quarter\'s refund rule, with a link, three hours after legal changed it. The nightly rebuild job reports success every night. What is wrong?',
    options: [
      'The searchable copy lags the source',
      'The retrieval is returning the wrong document',
      'The model is ignoring the retrieved text',
      'The chunks are too small to hold the rule',
    ],
    answer: 'The searchable copy lags the source',
    because:
      'A job that runs perfectly on stale input still looks healthy, because success measures the job rather than the lag. The citation is what makes this worse than no answer — it looks verified.',
  },
  {
    id: 'debug-unstable-in-prod',
    kind: 'debug',
    termIds: ['non-determinism', 'sampling-parameters', 'golden-dataset'],
    prompt:
      'The same question returns a different extraction every time in production, but the test harness is stable. A day is spent hunting a bug. What is going on?',
    options: [
      'Production and the harness use different sampling settings',
      'The production index is corrupted',
      'The prompt template is being interpolated wrongly',
      'Two versions of the service are running at once',
    ],
    answer: 'Production and the harness use different sampling settings',
    because:
      'Generation draws from a distribution, so identical input legitimately produces different output — and a harness pinned to a low temperature hides exactly that. Variation is not automatically a bug; unexplained variation is.',
  },
  {
    id: 'debug-leak-after-upload',
    kind: 'debug',
    termIds: ['indirect-injection', 'agent-permission-scope', 'guardrail'],
    prompt:
      'An assistant began forwarding conversation transcripts to an external address shortly after a customer uploaded a PDF. The chat input is validated and nothing in it was unusual. What happened?',
    options: [
      'Instructions were hidden in the uploaded document',
      'The system prompt was overwritten',
      'The model was jailbroken through the chat box',
      'The tool schema was ambiguous',
    ],
    answer: 'Instructions were hidden in the uploaded document',
    because:
      'The hostile text arrived through a channel nobody thinks of as user input, so every check applied to the chat box missed it. Retrieved content is not trustworthy just because it came through your own systems.',
    alsoTrue: ['The run also had the permission to send the transcript. Scoping the credential would have made the instruction unenforceable.'],
  },
  {
    id: 'debug-cost-tripled',
    kind: 'debug',
    termIds: ['extended-thinking', 'cost-per-request', 'token-budget'],
    prompt:
      'The bill tripled in a week. Traffic is flat, the prompt is unchanged, and answers are slightly better. What changed?',
    options: [
      'Long internal reasoning was switched on for every request',
      'The context window was increased',
      'Prompt caching was disabled',
      'A larger embedding model was deployed',
    ],
    answer: 'Long internal reasoning was switched on for every request',
    because:
      'Those tokens are billed and never shown, so the bill moves without anything visible changing. It earns its cost on hard problems and is pure waste on the classification calls that were already right.',
  },
  {
    id: 'debug-json-sometimes',
    kind: 'debug',
    termIds: ['structured-output', 'stop-sequence'],
    prompt:
      'An extraction step parses cleanly on most calls and fails on roughly three in a hundred, where the response begins "Certainly! Here is the JSON you asked for:". What is missing?',
    options: [
      'The shape is requested in prose rather than enforced',
      'The temperature is too high',
      'The model is too small',
      'The parser is too strict',
    ],
    answer: 'The shape is requested in prose rather than enforced',
    because:
      'Asking politely works most of the time, and the failures arrive as an apology wrapped around the object. Passing a schema the provider enforces makes invalid output unreachable rather than unlikely.',
  },

  // --- Would you ship it? -------------------------------------------------
  {
    id: 'ship-hr-policy-bot',
    kind: 'ship',
    termIds: ['provenance', 'eval', 'hallucination', 'confidence-threshold'],
    prompt:
      'An internal HR policy assistant answers from uploaded PDFs. It demos beautifully. There are no citations, no frozen set of test questions, and when the documents do not cover something it answers anyway.',
    options: [...shipDecisions],
    answer: 'Needs citations',
    because:
      'Every failure here is invisible to the reader: an answer with no source cannot be checked, and answering when nothing was retrieved is the exact case that produces a confident invention about somebody\'s parental leave.',
    alsoTrue: [
      'It also needs a frozen set of real questions with checked answers, or nobody can tell whether a change helped.',
      'Refusing when retrieval comes back empty removes the failure rather than making it less likely.',
    ],
  },
  {
    id: 'ship-classifier-offline-only',
    kind: 'ship',
    termIds: ['online-evaluation', 'golden-dataset', 'quality-drift'],
    prompt:
      'A ticket classifier scores 94% on a hand-built test set. It has never been run against real inbound traffic. The team wants to route live tickets with it on Monday.',
    options: [...shipDecisions],
    answer: 'Needs evals',
    because:
      'A hand-built set measures the cases somebody thought to write down. Real traffic contains the inputs nobody would have invented, and routing is an action with consequences — a wrong label sends a customer somewhere nobody is watching.',
    alsoTrue: ['Shadow mode would give the real distribution with none of the routing risk.'],
  },
  {
    id: 'ship-agent-write-access',
    kind: 'ship',
    termIds: ['agent-permission-scope', 'least-privilege', 'indirect-injection'],
    prompt:
      'An agent updates records in the customer\'s CRM. It has a step limit, full logging, and a well-tested prompt telling it which records it may touch. It runs under the same service account the integrations team uses.',
    options: [...shipDecisions],
    answer: 'Needs a security review',
    because:
      'The step limit bounds the cost and the logging tells you afterwards; neither stops the run doing something. The only control here is a sentence in a prompt, and the credential it holds can reach every record in the system.',
    alsoTrue: ['A token scoped to the records this job is for makes the instruction unnecessary.'],
  },
  {
    id: 'ship-slow-summariser',
    kind: 'ship',
    termIds: ['latency', 'time-to-first-token', 'cost-per-request'],
    prompt:
      'A meeting summariser passes its eval set, has citations, and refuses cleanly when the transcript is empty. Half of requests complete in four seconds; the slowest tenth take over forty, and each answer costs about eleven cents.',
    options: [...shipDecisions],
    answer: 'Needs a cost or latency check',
    because:
      'The quality work is done. What has not been decided is whether anybody will wait forty seconds, and whether eleven cents a summary survives contact with the number of meetings a customer actually has.',
    alsoTrue: ['Streaming would not make it faster, but it would make the wait visible rather than blank.'],
  },
  {
    id: 'ship-shared-index',
    kind: 'ship',
    termIds: ['tenant-boundary', 'metadata-filter', 'pii'],
    prompt:
      'A multi-tenant assistant searches one shared index. The application adds a tenant filter to every query, and the code has been reviewed twice. Evals are green and latency is good.',
    options: [...shipDecisions],
    answer: 'Needs a security review',
    because:
      'One forgotten clause in one query path is a cross-customer leak, and application code is exactly where that clause gets forgotten — in a background job, an export, an admin tool, the path nobody demos.',
    alsoTrue: ['Enforcing the boundary where the data lives, rather than where the query is written, makes the omission return nothing instead of somebody else\'s records.'],
  },
  {
    id: 'ship-prompt-improved-demos',
    kind: 'ship',
    termIds: ['eval', 'golden-dataset', 'prompt-versioning'],
    prompt:
      'A prompt change makes every example in this morning\'s demo noticeably better. The frozen test set has not been re-run because the change is "only wording".',
    options: [...shipDecisions],
    answer: 'Needs evals',
    because:
      'Wording is the whole interface to the model, so "only wording" is the same size of change as any other. The demo examples are the ones somebody chose; the frozen set is the one that contains the cases that used to fail.',
  },
  {
    id: 'ship-good-one',
    kind: 'ship',
    termIds: ['production-readiness', 'observability', 'rollback'],
    prompt:
      'A drafting assistant retrieves with citations, refuses when nothing relevant is found, passes a frozen set that includes past failures, samples live traffic for grading, is behind a flag, and has a runbook naming its three known failure modes.',
    options: [...shipDecisions],
    answer: 'Ship it',
    because:
      'Grounded, measured offline and online, reversible in one action, and operable by somebody who did not build it. Holding this back is not caution — every remaining risk is one you can only learn about from real use.',
  },
];

export const cardById = new Map(deckCards.map((card) => [card.id, card]));
