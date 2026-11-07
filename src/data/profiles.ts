import type { SuccessProfile } from './types';

/**
 * Role readiness, expressed in the catalog's own vocabulary.
 *
 * A success profile describes what a role is judged on. This file turns each
 * one into something measurable by naming, per competency area, the concepts
 * somebody holding that role is expected to actually have. Readiness is then
 * computed from the same review records everything else uses — there is no
 * separate quiz score, and no way to be "ready" without having answered
 * questions about the material.
 *
 * Two rules the scoring depends on, both enforced by `profiles.test.ts`:
 *
 *  1. **Areas are competencies, not term counts.** Every area counts equally
 *     toward the headline, whatever its size, because a role is a set of
 *     things you must be able to do rather than a pile of vocabulary. A
 *     six-term area is not half as important as a twelve-term one.
 *  2. **No term appears twice inside one profile.** An area's score has to
 *     mean something on its own, and a term counted in two areas would move
 *     both, making the weakest-area verdict unreadable.
 *
 * `basis` records where a profile came from. Two are transcribed from supplied
 * role documents; four are assembled from how those documents describe the
 * neighboring roles, and say so rather than implying an authority they do not
 * have.
 */
export const successProfiles: SuccessProfile[] = [
  {
    id: 'product-builder',
    title: 'AI Product Builder',
    basis: 'profile-document',
    blurb: 'Rapidly improves solutions inside established product and architecture patterns, turning intent into validated increments.',
    successLooksLike:
      'Shorter cycle time, measurable stakeholder outcomes, adoption of what you ship, and a low defect-escape rate.',
    notSuccess: [
      'Shipping outside approved patterns.',
      'Treating prototypes as production without tests, observability, and rollback.',
      'Measuring output handed off instead of outcomes adopted.',
    ],
    areas: [
      {
        id: 'shape-the-problem',
        title: 'Shape the problem',
        expectation: 'Sit with operators and turn a messy process into a clear journey and criteria somebody can build against.',
        termIds: ['jobs-to-be-done', 'user-journey', 'workflow-mapping', 'service-blueprint', 'stakeholder-map', 'acceptance-criteria', 'edge-case'],
      },
      {
        id: 'plan-work-others-trust',
        title: 'Plan work others can trust',
        expectation: 'Turn allocated outcomes into a queue, estimates, an order and a projection other people can plan around.',
        termIds: ['backlog-grooming', 'estimation', 'sequencing', 'forecast', 'increment', 'dependency', 'definition-of-done'],
      },
      {
        id: 'build-inside-the-pattern',
        title: 'Build inside the pattern',
        expectation: 'Read, change and test an existing multi-service codebase without inventing new platform patterns.',
        termIds: ['paved-road', 'configuration-over-code', 'refactor', 'technical-debt', 'code-review', 'interface', 'error-handling'],
      },
      {
        id: 'build-the-interface',
        title: 'Build the interface',
        expectation: 'Produce screens that look like the rest of the product and hold up for the people who live in them all day.',
        termIds: ['design-system', 'component-api', 'interaction-state', 'empty-state', 'form-field', 'data-table', 'accessibility'],
      },
      {
        id: 'ai-as-execution-tool',
        title: 'Use AI as an execution tool',
        expectation: 'Specify problem, constraints and success criteria clearly enough that tools and teammates can act on them.',
        termIds: ['ai-assisted-development', 'prompt-engineering', 'prompt-template', 'structured-output', 'non-determinism'],
      },
      {
        id: 'validate-against-real-work',
        title: 'Validate against real workflows',
        expectation: 'Prove it works for users, rather than proving that it works.',
        termIds: ['eval', 'golden-dataset', 'unit-test', 'integration-test', 'regression-test', 'test-coverage', 'flaky-test', 'defect-escape-rate'],
      },
      {
        id: 'ship-and-support',
        title: 'Ship it and answer for it',
        expectation: 'Demonstrate working increments, release them safely, and hold the first line for what you own.',
        termIds: ['rollout-plan', 'feature-flag', 'rollback', 'observability', 'telemetry', 'release-notes', 'first-line-diagnosis', 'cycle-time', 'adoption'],
      },
      {
        id: 'know-when-to-hand-off',
        title: 'Know when to hand off',
        expectation: 'Route work that needs new architecture, a new integration or data model, or a shared platform change.',
        termIds: ['handoff', 'escalation-path', 'service-boundary', 'solution-architecture', 'integration-contract', 'blast-radius'],
      },
    ],
  },

  {
    id: 'forward-deployed-engineer',
    title: 'Forward Deployed Engineer',
    basis: 'profile-document',
    blurb: 'Turns ambiguous customer problems into reliable production solutions, and turns the ones that repeat into patterns.',
    successLooksLike:
      'Shorter time to a validated solution, technical risk retired with evidence, patterns others can adopt, and systems that hold up in production.',
    notSuccess: [
      'Endless bespoke builds that never productize.',
      'Expanding the shared platform without alignment from the team that owns it.',
      'Treating AI speed as permission to skip architecture, security, or production readiness.',
      'Accumulating unsupported customer-specific code.',
    ],
    areas: [
      {
        id: 'ambiguous-discovery',
        title: 'Ambiguous technical discovery',
        expectation: 'Find the real problem in incomplete information, and lock it down with evidence rather than opinion.',
        termIds: ['unknown-unknown', 'discovery-spike', 'proof-of-concept', 'risk-retirement', 'workflow-mapping', 'stakeholder-map'],
      },
      {
        id: 'design-under-constraint',
        title: 'Design under real constraints',
        expectation: 'Reason about reach, data sensitivity and operational load before choosing a design.',
        termIds: ['blast-radius', 'solution-architecture', 'tenant-boundary', 'pii', 'least-privilege', 'eventual-consistency'],
      },
      {
        id: 'build-in-the-field',
        title: 'Build production-quality in the field',
        expectation: 'Use APIs and platform capabilities before inventing anything, and build what is left to production standards.',
        termIds: ['data-pipeline', 'integration-contract', 'api', 'webhook', 'idempotency', 'backfill', 'configuration-over-code', 'error-handling'],
      },
      {
        id: 'retire-risk-with-evidence',
        title: 'Retire risk with evidence',
        expectation: 'Convert unknowns into tested, observable, reversible behavior that reaches successful production use.',
        termIds: ['contract-test', 'canary-release', 'shadow-mode', 'rollback', 'feature-flag', 'observability', 'distributed-tracing'],
      },
      {
        id: 'productize-what-repeats',
        title: 'Productize what repeats',
        expectation: 'Notice repeating structure and push it toward a reusable capability instead of copying one-off code.',
        termIds: ['bespoke-solution', 'productization', 'reusable-pattern', 'paved-road', 'api-versioning', 'backward-compatibility'],
      },
      {
        id: 'production-and-support',
        title: 'Make it operable by somebody else',
        expectation: 'Provide the test, observability and rollback evidence a release needs, and the means to support it afterwards.',
        termIds: ['production-readiness', 'support-readiness', 'runbook', 'escalation-path', 'first-line-diagnosis', 'incident', 'postmortem', 'sla-slo'],
      },
      {
        id: 'technical-bridge',
        title: 'Serve as the technical bridge',
        expectation: 'Say clearly whether the answer is configuration, implementation, product work, or a change in customer process.',
        termIds: ['handoff', 'release-notes', 'forecast', 'adoption', 'change-management', 'service-owner'],
      },
    ],
  },

  {
    id: 'harness-engineer',
    title: 'Harness Engineer',
    basis: 'inferred',
    blurb:
      'Owns the shared platform patterns and core services, so that the supported way to build something is also the easy way.',
    successLooksLike:
      'Proven patterns become paved-road capabilities other teams adopt without asking you, and shared changes land without breaking their callers.',
    notSuccess: [
      'A platform only the team that built it can use.',
      'A breaking change to something shared, shipped without a migration path.',
      'A review queue standing in for a guardrail the system could enforce itself.',
    ],
    areas: [
      {
        id: 'own-the-paved-road',
        title: 'Own the paved road',
        expectation: 'Make the supported path the fastest one, so nobody has to be persuaded onto it.',
        termIds: ['internal-developer-platform', 'paved-road', 'scaffold', 'self-service-platform', 'reusable-pattern'],
      },
      {
        id: 'core-service-design',
        title: 'Design the shared services',
        expectation: 'Draw boundaries that let other teams ship without coordinating with you.',
        termIds: ['service-boundary', 'bounded-context', 'database-per-service', 'distributed-monolith', 'api-gateway', 'idempotency'],
      },
      {
        id: 'version-and-deprecate',
        title: 'Version and deprecate safely',
        expectation: 'Change something with callers you have never met, without breaking any of them.',
        termIds: ['backward-compatibility', 'api-versioning', 'deprecation-policy', 'contract-test', 'version-skew', 'backward-compatible-migration', 'schema-registry'],
      },
      {
        id: 'guardrails-as-code',
        title: 'Make the guardrails enforced',
        expectation: 'Put the rule where the system applies it, rather than where a person has to remember it.',
        termIds: ['policy-enforcement-point', 'policy-decision-point', 'least-privilege', 'network-policy', 'namespace-isolation', 'secret-management'],
      },
      {
        id: 'operate-what-you-publish',
        title: 'Operate what you publish',
        expectation: 'Hold a commitment to the teams depending on you, and know when you are burning it.',
        termIds: ['sla-slo', 'error-budget', 'golden-signals', 'observability', 'telemetry', 'incident', 'runbook'],
      },
      {
        id: 'platform-adoption',
        title: 'Earn adoption',
        expectation: 'Treat the platform as a product with users who can, and will, go around it.',
        termIds: ['adoption', 'release-notes', 'handoff', 'code-review', 'technical-debt'],
      },
    ],
  },

  {
    id: 'ai-engineer',
    title: 'AI Engineer',
    basis: 'inferred',
    blurb: 'Builds features on top of models and is answerable for what they cost, what they leak, and whether they actually work.',
    successLooksLike:
      'An AI feature that survives real traffic, a security review, and a bill — with a measurement you would defend in front of the customer.',
    notSuccess: [
      'A demo that has never been measured against anything but its author.',
      'Enforcing in the prompt what only a credential can enforce.',
      'Pricing the visible generation and none of the calls around it.',
    ],
    areas: [
      {
        id: 'model-and-the-call',
        title: 'Control the call',
        expectation: 'Stop treating the model as a black box you talk to politely.',
        termIds: ['llm', 'token', 'message-role', 'prompt-template', 'sampling-parameters', 'structured-output', 'non-determinism', 'extended-thinking'],
      },
      {
        id: 'grounding-and-context',
        title: 'Ground it in real material',
        expectation: 'Know why retrieval quality, not model choice, is usually what caps answer quality.',
        termIds: ['rag', 'document-parsing', 'chunking', 'embedding', 'query-rewriting', 'metadata-filter', 'top-k', 'index-freshness', 'context-compaction'],
      },
      {
        id: 'agency-with-limits',
        title: 'Let it act, within limits',
        expectation: 'Know which of your controls survive a hostile input, and which are only advice.',
        termIds: ['agent', 'agent-loop', 'tool-schema', 'task-decomposition', 'step-limit', 'tool-error-recovery', 'agent-permission-scope', 'deterministic-workflow'],
      },
      {
        id: 'evaluation-you-can-defend',
        title: 'Measure it defensibly',
        expectation: 'Replace an argument about quality with a number two people would independently agree on.',
        termIds: ['eval', 'golden-dataset', 'failure-taxonomy', 'model-evaluation-rubric', 'llm-as-judge', 'inter-rater-agreement', 'precision-and-recall', 'ab-test', 'quality-drift'],
      },
      {
        id: 'how-inference-runs',
        title: 'Know how inference runs',
        expectation: 'Say where the time and the GPU memory go in a request, and which serving choices change them.',
        termIds: ['prefill-and-decode', 'kv-cache', 'tokens-per-second', 'vram', 'quantization', 'continuous-batching'],
      },
      {
        id: 'cost-latency-capacity',
        title: 'Answer for cost and latency',
        expectation: 'Say what one answer costs and how long the user waits, including everything around the generation.',
        termIds: ['cost-per-request', 'token-budget', 'prompt-caching', 'model-routing', 'batch-inference', 'throughput', 'time-to-first-token', 'latency'],
      },
      {
        id: 'ai-security-and-compliance',
        title: 'Pass the security review',
        expectation: 'Answer where customer data goes and what stops a hostile input from acting through the model.',
        termIds: ['prompt-injection', 'indirect-injection', 'jailbreak', 'guardrail', 'pii-redaction', 'model-data-boundary', 'model-supply-chain'],
      },
      {
        id: 'run-it-in-production',
        title: 'Run it once it is live',
        expectation: 'Keep it working when the vendor, the corpus and the traffic all change underneath it.',
        termIds: ['model-version-pinning', 'model-deprecation', 'online-evaluation', 'llm-tracing', 'shadow-mode', 'fallback-model', 'human-in-the-loop'],
      },
    ],
  },

  {
    id: 'agentic-engineer',
    title: 'Agentic Engineer',
    basis: 'inferred',
    blurb: 'Builds and runs systems where the model chooses its own next step, and is answerable for what those steps do.',
    successLooksLike:
      'An autonomous workflow with enforced limits, a reproducible evaluation of both its outcomes and its path, and a cost per completed task the business has signed off.',
    notSuccess: [
      'Reaching for several cooperating agents where a fixed sequence of calls would have done.',
      'Trusting a run\'s own report of success instead of checking the state it left behind.',
      'Enforcing a safety rule with an instruction when a hook or a credential could enforce it.',
    ],
    areas: [
      {
        id: 'choose-the-architecture',
        title: 'Choose the architecture',
        expectation: 'Pick the least autonomous design that solves the problem, and say what the extra autonomy buys when you need it.',
        termIds: ['deterministic-workflow', 'prompt-chaining', 'intent-router', 'parallel-fan-out', 'orchestrator-worker', 'evaluator-optimizer', 'multi-agent-system'],
      },
      {
        id: 'design-the-loop',
        title: 'Design the loop',
        expectation: 'Build a run that reasons against real observations, recovers from failed calls, and stops.',
        termIds: ['agent-loop', 'react-pattern', 'plan-and-execute', 'self-critique', 'task-decomposition', 'tool-error-recovery', 'step-limit'],
      },
      {
        id: 'keep-long-runs-alive',
        title: 'Keep long runs alive',
        expectation: 'Carry state across crashes, human waits and transfers without repeating side effects.',
        termIds: ['durable-execution', 'checkpoint-resume', 'conversation-handoff', 'subagent', 'agent-memory', 'context-compaction'],
      },
      {
        id: 'build-the-harness',
        title: 'Build the harness',
        expectation: 'Own the layer around the model: its tools, the knowledge it starts with, and what runs automatically.',
        termIds: ['agent-harness', 'tool-schema', 'mcp', 'context-file', 'packaged-skill', 'lifecycle-hook', 'computer-use'],
      },
      {
        id: 'delegate-coding-work',
        title: 'Delegate coding work',
        expectation: 'Hand a coding task to an assistant and get back something you can review and trust.',
        termIds: ['coding-agent', 'background-agent', 'spec-driven-development', 'plan-mode', 'worktree-isolation', 'verification-loop'],
      },
      {
        id: 'autonomy-within-limits',
        title: 'Grant autonomy within limits',
        expectation: 'Know which combinations of access are dangerous, and enforce limits where the model cannot talk past them.',
        termIds: ['permission-mode', 'agent-permission-scope', 'sandbox', 'lethal-trifecta', 'tool-poisoning', 'confused-deputy', 'indirect-injection'],
      },
      {
        id: 'measure-agents',
        title: 'Measure what it does',
        expectation: 'Grade outcomes and paths in a reproducible environment, and keep the suite hard enough to mean something.',
        termIds: ['eval-environment', 'outcome-grading', 'trajectory-evaluation', 'tool-call-accuracy', 'simulated-user', 'reward-hacking', 'transcript-review', 'benchmark-contamination', 'eval-saturation'],
      },
      {
        id: 'answer-for-reliability-and-cost',
        title: 'Answer for reliability and cost',
        expectation: 'Say how often it succeeds on the first try, and what a completed task costs end to end.',
        termIds: ['task-success-rate', 'pass-at-k', 'cost-per-task', 'token-budget', 'model-routing', 'prompt-caching'],
      },
    ],
  },

  {
    id: 'systems-thinker',
    title: 'Systems Thinker',
    basis: 'inferred',
    blurb: 'Reasons about how parts interact over time, and predicts how a change will ripple before it ships.',
    successLooksLike:
      'Design reviews where the second-order effects were named in advance, capacity was sized with arithmetic, and the fix went to the constraint rather than the most visible symptom.',
    notSuccess: [
      'Hunting for the one broken component behind behavior that only exists between components.',
      'Optimizing whatever is easiest to change while the real constraint sets the pace.',
      'Judging a system by its averages while users live in its slowest requests.',
    ],
    areas: [
      {
        id: 'read-the-dynamics',
        title: 'Read the dynamics',
        expectation: 'Draw the loops, accumulations and lags that make a system behave the way it does over time.',
        termIds: ['feedback-loop', 'reinforcing-loop', 'balancing-loop', 'feedback-delay', 'stock-and-flow', 'backpressure'],
      },
      {
        id: 'anticipate-consequences',
        title: 'Anticipate consequences',
        expectation: 'Name what people and systems will do in response to a change, not only what the change does.',
        termIds: ['second-order-effect', 'emergent-behaviour', 'goodharts-law', 'chestertons-fence', 'cascading-failure', 'retry-storm'],
      },
      {
        id: 'intervene-where-it-counts',
        title: 'Intervene where it counts',
        expectation: 'Find the constraint and the lever, and know when the organization is part of the architecture.',
        termIds: ['bottleneck', 'leverage-point', 'conways-law', 'hyrums-law', 'galls-law', 'blast-radius'],
      },
      {
        id: 'reason-with-numbers',
        title: 'Reason with numbers',
        expectation: 'Turn users and actions into load, and load into waits, before anything is built.',
        termIds: ['back-of-envelope', 'littles-law', 'utilization', 'queueing-delay', 'amdahls-law', 'throughput'],
      },
      {
        id: 'measure-honestly',
        title: 'Measure the experience honestly',
        expectation: 'Report the slow end of the distribution, and know when the measurement itself is lying.',
        termIds: ['percentile', 'tail-latency', 'coordinated-omission', 'golden-signals', 'sla-slo', 'observability'],
      },
      {
        id: 'prepare-for-the-peak',
        title: 'Prepare for the peak',
        expectation: 'Prove capacity on your own schedule and keep the margin that absorbs a bad day.',
        termIds: ['capacity-planning', 'load-test', 'headroom', 'horizontal-scaling', 'load-shedding', 'graceful-degradation'],
      },
    ],
  },
];

export const profileById = new Map(successProfiles.map((profile) => [profile.id, profile]));

/** Every term any profile is scored against, deduplicated. */
export const profileTermIds = new Set(
  successProfiles.flatMap((profile) => profile.areas.flatMap((area) => area.termIds)),
);
