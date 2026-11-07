import type { LearningPath } from './types';

/**
 * Curated routes through the catalog.
 *
 * Browsing 395 terms alphabetically tells you nothing about what to learn
 * first. A path is an opinionated order: each stage assumes the one before it.
 */
export const learningPaths: LearningPath[] = [
  {
    id: 'product-to-engineering',
    title: 'Product to engineering',
    blurb: 'The vocabulary engineers assume you already have when they skip the explanation.',
    outcome: 'Follow a technical design discussion without needing a translation afterwards.',
    stages: [
      {
        title: 'How code is organized',
        goal: 'Read a diff and know what you are looking at.',
        termIds: ['variable', 'constant', 'variable-scope', 'function', 'control-flow', 'edge-case', 'error-handling'],
      },
      {
        title: 'How systems talk',
        goal: 'Understand what an integration actually involves.',
        termIds: ['api', 'endpoint', 'schema', 'status-code', 'idempotency', 'pagination', 'cursor', 'rate-limit'],
      },
      {
        title: 'Where the data lives',
        goal: 'Know why a query is fast in demo and slow in production.',
        termIds: ['query', 'index', 'n-plus-one', 'normalization', 'denormalization', 'migration', 'backfill'],
      },
      {
        title: 'How it ships',
        goal: 'Speak credibly about release risk.',
        termIds: ['environment-variable', 'feature-flag', 'rollout-plan', 'rollback', 'observability', 'health-check'],
      },
    ],
  },
  {
    id: 'first-ai-feature',
    title: 'Ship your first AI feature',
    blurb: 'What actually decides whether an LLM feature survives contact with customers.',
    outcome: 'Scope, evaluate, and de-risk an AI feature without hand-waving.',
    stages: [
      {
        title: 'The model itself',
        goal: 'Know what you are and are not buying.',
        termIds: ['llm', 'prompt-engineering', 'token', 'context-window', 'structured-output', 'hallucination'],
      },
      {
        title: 'Giving it your data',
        goal: 'Understand why retrieval quality caps answer quality.',
        termIds: ['embedding', 'chunking', 'retrieval', 'vector-database', 'grounding', 'provenance'],
      },
      {
        title: 'Letting it act',
        goal: 'Decide where autonomy is acceptable.',
        termIds: ['agent', 'tool-calling', 'guardrail', 'human-in-the-loop', 'approval-workflow'],
      },
      {
        title: 'Knowing if it works',
        goal: 'Replace vibes with a measurement you can defend.',
        termIds: ['eval', 'golden-dataset', 'regression-test', 'observability', 'error-budget'],
      },
    ],
  },
  {
    id: 'debug-with-engineers',
    title: 'Debug alongside engineers',
    blurb: 'The concepts behind the questions engineers ask when something is broken in production.',
    outcome: 'Contribute usefully to an incident instead of waiting for the summary.',
    stages: [
      {
        title: 'Read the symptom',
        goal: 'Turn a customer report into a technical hypothesis.',
        termIds: ['status-code', 'latency', 'error-handling', 'race-condition', 'edge-case'],
      },
      {
        title: 'Find the layer',
        goal: 'Know which component to suspect.',
        termIds: ['reverse-proxy', 'load-balancer', 'api-gateway', 'health-check', 'restart-loop'],
      },
      {
        title: 'See inside',
        goal: 'Ask for the evidence that exists.',
        termIds: ['observability', 'distributed-tracing', 'correlation-id', 'structured-logs'],
      },
      {
        title: 'Stop the bleeding',
        goal: 'Understand the options on the table.',
        termIds: ['rollback', 'feature-flag', 'circuit-breaker', 'fallback-workflow', 'compensating-action'],
      },
    ],
  },
  {
    id: 'frontend-literacy',
    title: 'Frontend literacy',
    blurb: 'Why the interface behaves the way it does, from the DOM up.',
    outcome: 'Give precise UI feedback and understand why a change is or is not cheap.',
    stages: [
      {
        title: 'The page itself',
        goal: 'Know what the browser is actually holding.',
        termIds: ['dom', 'render-tree', 'virtual-dom', 'reconciliation', 'event-bubbling'],
      },
      {
        title: 'State',
        goal: 'Know who owns which value.',
        termIds: ['component-state', 'server-state', 'lifting-state', 'hook', 'closure', 'stale-closure'],
      },
      {
        title: 'Layout and style',
        goal: 'Diagnose a visual bug before escalating it.',
        termIds: ['box-model', 'layout', 'selector', 'specificity', 'cascade', 'positioning', 'z-index', 'stacking-context'],
      },
      {
        title: 'Making it usable',
        goal: 'Hold the bar enterprise buyers hold you to.',
        termIds: ['accessibility', 'accessibility-tree', 'focus-management', 'modal-dialog', 'responsive-design'],
      },
    ],
  },
  {
    id: 'enterprise-readiness',
    title: 'Enterprise readiness',
    blurb: 'The questions a security review or procurement team will ask you.',
    outcome: 'Answer a security questionnaire without escalating every line.',
    stages: [
      {
        title: 'Who is who',
        goal: 'Separate identity from permission.',
        termIds: ['authentication', 'authorization', 'session', 'access-control', 'least-privilege'],
      },
      {
        title: 'Keeping tenants apart',
        goal: 'Explain how one customer cannot see another.',
        termIds: ['tenant', 'organization', 'tenant-boundary', 'policy-decision-point'],
      },
      {
        title: 'Handling their data',
        goal: 'Know what you are promising about their records.',
        termIds: ['pii', 'lineage', 'audit-log', 'data-retention'],
      },
      {
        title: 'Standing behind it',
        goal: 'Commit to numbers you can actually meet.',
        termIds: ['sla-slo', 'error-budget', 'supply-chain', 'secret-management'],
      },
    ],
  },
  {
    id: 'llm-in-production',
    title: 'Run an LLM feature in production',
    blurb: 'What changes once the demo has customers, a bill, and a security review attached to it.',
    outcome: 'Operate an AI feature: control the call, ground it, bound it, measure it, and pay for it.',
    stages: [
      {
        title: 'Control the call',
        goal: 'Stop treating the model as a black box you talk to politely.',
        termIds: ['message-role', 'prompt-template', 'sampling-parameters', 'stop-sequence', 'structured-output', 'non-determinism'],
      },
      {
        title: 'Give it the right context',
        goal: 'Understand why retrieval quality, not model choice, is usually the ceiling.',
        termIds: ['document-parsing', 'chunking', 'query-rewriting', 'metadata-filter', 'top-k', 'index-freshness'],
      },
      {
        title: 'Let it act, within limits',
        goal: 'Know which of your controls survive a hostile input.',
        termIds: ['deterministic-workflow', 'task-decomposition', 'step-limit', 'tool-error-recovery', 'agent-permission-scope', 'indirect-injection'],
      },
      {
        title: 'Know whether it works',
        goal: 'Replace an argument about quality with a number two people would agree on.',
        termIds: ['failure-taxonomy', 'inter-rater-agreement', 'precision-and-recall', 'ab-test', 'quality-drift', 'online-evaluation'],
      },
      {
        title: 'Keep it affordable and alive',
        goal: 'Answer what it costs and what happens when the vendor changes something.',
        termIds: ['cost-per-request', 'model-routing', 'batch-inference', 'throughput', 'model-version-pinning', 'model-deprecation'],
      },
    ],
  },
  {
    id: 'service-fleet',
    title: 'Operate a service fleet',
    blurb: 'The concepts behind why a system split into services is harder to run than the thing it replaced.',
    outcome: 'Reason about a distributed system under load, under change, and under an incident.',
    stages: [
      {
        title: 'Draw the boundaries',
        goal: 'Tell a real split apart from one that only added network calls.',
        termIds: ['service-boundary', 'bounded-context', 'database-per-service', 'distributed-monolith', 'capability-map'],
      },
      {
        title: 'Move facts between them',
        goal: 'Know what a queue actually guarantees before you depend on it.',
        termIds: ['domain-event', 'pub-sub', 'at-least-once-delivery', 'idempotent-consumer', 'message-ordering', 'schema-registry'],
      },
      {
        title: 'Survive a bad afternoon',
        goal: 'Recognize the failures your own callers cause.',
        termIds: ['timeout-budget', 'bulkhead', 'retry-storm', 'backpressure', 'load-shedding', 'circuit-breaker'],
      },
      {
        title: 'Run it on a platform',
        goal: 'Understand what the platform does to your service without asking.',
        termIds: ['rolling-update', 'readiness-probe', 'resource-limits', 'namespace-isolation', 'network-policy', 'sticky-session'],
      },
      {
        title: 'Change it without an outage',
        goal: 'Ship a breaking change to a system nobody can stop.',
        termIds: ['contract-test', 'version-skew', 'backward-compatible-migration', 'anti-corruption-layer', 'strangler-fig'],
      },
    ],
  },
  {
    id: 'speak-design',
    title: 'Speak design',
    blurb: 'The words for what is on the screen, from naming a dropdown to owning a theme.',
    outcome: 'Give precise interface feedback, and understand what a design system is actually buying you.',
    stages: [
      {
        title: 'Name what is on the screen',
        goal: 'Point at something in a review and be understood.',
        termIds: ['panel', 'dropdown', 'menu', 'tooltip', 'toast', 'badge'],
      },
      {
        title: 'Structure and navigation',
        goal: 'Know which container suits which shape of content.',
        termIds: ['tabs', 'accordion', 'breadcrumb', 'drawer', 'popover', 'wizard'],
      },
      {
        title: 'The states nobody designs',
        goal: 'Cover the screens that only appear when something is empty, slow, or about to go wrong.',
        termIds: ['empty-state', 'skeleton-screen', 'interaction-state', 'inline-validation', 'confirmation-dialog', 'destructive-action'],
      },
      {
        title: 'Judgment, not components',
        goal: 'Say why a screen is hard to use, not just what is on it.',
        termIds: ['affordance', 'visual-hierarchy', 'progressive-disclosure', 'density', 'data-table', 'infinite-scroll'],
      },
      {
        title: 'Containers and scales',
        goal: 'Understand where spacing and size decisions should live.',
        termIds: ['layout-primitive', 'spacing-scale', 'type-scale', 'elevation', 'form-field', 'primary-action'],
      },
      {
        title: 'A system, not a pile of screens',
        goal: 'Explain what a design system costs and what it returns.',
        termIds: ['design-tokens', 'semantic-color', 'color-theme', 'dark-mode', 'contrast-ratio', 'design-system', 'component-api', 'composition-over-configuration'],
      },
    ],
  },
  {
    id: 'agentic-engineering',
    title: 'Agentic engineering',
    blurb: 'What it takes to build, run and trust software that decides its own next step.',
    outcome: 'Choose the simplest agent design that works, run it safely in a real codebase, and prove whether it does its job.',
    stages: [
      {
        title: 'Pick the simplest pattern that works',
        goal: 'Know which designs keep the control flow in code, and when handing it to the model is worth the cost.',
        termIds: ['deterministic-workflow', 'prompt-chaining', 'intent-router', 'parallel-fan-out', 'orchestrator-worker', 'evaluator-optimizer'],
      },
      {
        title: 'Shape how the loop reasons',
        goal: 'Make a run that reasons against what its tools actually return, and stops when it should.',
        termIds: ['react-pattern', 'plan-and-execute', 'self-critique', 'tool-error-recovery', 'step-limit'],
      },
      {
        title: 'Survive long and shared runs',
        goal: 'Keep state intact across restarts, waits for people, and transfers between roles.',
        termIds: ['durable-execution', 'checkpoint-resume', 'conversation-handoff', 'multi-agent-system', 'subagent'],
      },
      {
        title: 'Work inside a codebase',
        goal: 'Set up the runner, the project knowledge and the checks that make delegated coding reviewable.',
        termIds: ['coding-agent', 'agent-harness', 'context-file', 'packaged-skill', 'verification-loop', 'worktree-isolation', 'background-agent', 'spec-driven-development'],
      },
      {
        title: 'Bound what it can do',
        goal: 'Put limits where the runtime enforces them, and know the combinations that are dangerous.',
        termIds: ['permission-mode', 'plan-mode', 'lifecycle-hook', 'lethal-trifecta', 'tool-poisoning', 'confused-deputy'],
      },
      {
        title: 'Prove it works',
        goal: 'Grade what the run did to the world and how it got there, at a cost and reliability you can defend.',
        termIds: ['eval-environment', 'outcome-grading', 'trajectory-evaluation', 'pass-at-k', 'reward-hacking', 'transcript-review', 'cost-per-task'],
      },
    ],
  },
  {
    id: 'systems-thinking',
    title: 'Think in systems',
    blurb: 'How a whole behaves differently from its parts, and the numbers that let you predict it.',
    outcome: 'Predict how a change will ripple through a system, and back the prediction with arithmetic before anything is built.',
    stages: [
      {
        title: 'See the loops',
        goal: 'Draw the circular chains of cause and effect that drive behavior over time.',
        termIds: ['feedback-loop', 'reinforcing-loop', 'balancing-loop', 'feedback-delay', 'stock-and-flow'],
      },
      {
        title: 'Expect the consequences',
        goal: 'Ask "and then what?" before shipping, and recognize the patterns behind surprises.',
        termIds: ['second-order-effect', 'emergent-behaviour', 'goodharts-law', 'chestertons-fence', 'retry-storm', 'cascading-failure'],
      },
      {
        title: 'Change it where it counts',
        goal: 'Find the few places where effort actually moves the whole system.',
        termIds: ['bottleneck', 'leverage-point', 'conways-law', 'hyrums-law', 'galls-law'],
      },
      {
        title: 'Do the arithmetic',
        goal: 'Size a system and predict its waits from a handful of numbers.',
        termIds: ['back-of-envelope', 'littles-law', 'utilization', 'queueing-delay', 'amdahls-law'],
      },
      {
        title: 'Measure the slow end',
        goal: 'Judge a system by the requests users remember, and prove capacity before the peak.',
        termIds: ['percentile', 'tail-latency', 'coordinated-omission', 'load-test', 'headroom', 'capacity-planning'],
      },
    ],
  },
  {
    id: 'structure-an-application',
    title: 'Structure an application',
    blurb: 'Where code goes, how it reaches the database, and the handful of patterns worth knowing by name.',
    outcome: 'Read an unfamiliar codebase and say where a change belongs, and why it is there.',
    stages: [
      {
        title: 'Separate the parts',
        goal: 'Give every piece of code one job and an obvious home.',
        termIds: ['separation-of-concerns', 'single-responsibility', 'coupling-and-cohesion', 'layered-architecture', 'mvc'],
      },
      {
        title: 'Reach the database',
        goal: 'Know the ways code talks to storage, and what each one hides or exposes.',
        termIds: ['data-access-object', 'repository-pattern', 'orm', 'active-record', 'data-mapper', 'lazy-loading'],
      },
      {
        title: 'Keep operations whole',
        goal: 'Write each use case once, save it as one, and control what crosses the boundary.',
        termIds: ['service-layer', 'unit-of-work', 'transaction', 'dto', 'connection-pool'],
      },
      {
        title: 'Keep the core independent',
        goal: 'Make business logic testable and free of the frameworks around it.',
        termIds: ['dependency-inversion', 'dependency-injection', 'hexagonal-architecture', 'adapter-pattern', 'facade-pattern'],
      },
      {
        title: 'Use patterns deliberately',
        goal: 'Recognize the classic patterns, and know when each one is overkill.',
        termIds: ['factory-pattern', 'strategy-pattern', 'observer-pattern', 'decorator-pattern', 'builder-pattern', 'singleton-pattern', 'composition-over-inheritance'],
      },
    ],
  },
  {
    id: 'how-models-run',
    title: 'How models run',
    blurb: 'What happens between sending a prompt and the last token arriving, and what it costs in time and hardware.',
    outcome: 'Explain why a reply is slow or expensive, and which lever (prompt, model, hardware or serving stack) would fix it.',
    stages: [
      {
        title: 'What happens in a call',
        goal: 'Know what a model is and what running one involves.',
        termIds: ['inference', 'transformer', 'self-attention', 'parameter-count', 'autoregressive-generation'],
      },
      {
        title: 'Choosing the next token',
        goal: 'See how scores become words, and why output varies.',
        termIds: ['logits', 'greedy-decoding', 'temperature', 'sampling-parameters', 'non-determinism'],
      },
      {
        title: 'Where the time goes',
        goal: 'Separate the wait for the first word from the wait for the last.',
        termIds: ['prefill-and-decode', 'kv-cache', 'time-to-first-token', 'tokens-per-second', 'prompt-caching'],
      },
      {
        title: 'Fitting it on hardware',
        goal: 'Size the GPUs a model needs, and the ways to need fewer.',
        termIds: ['vram', 'quantization', 'mixture-of-experts', 'tensor-parallelism'],
      },
      {
        title: 'Serving it at scale',
        goal: 'Know what a serving stack does to turn one GPU into many users.',
        termIds: ['inference-server', 'continuous-batching', 'speculative-decoding', 'throughput', 'batch-inference', 'cost-per-request'],
      },
    ],
  },
];
