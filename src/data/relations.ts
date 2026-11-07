import { termById } from './terms';

/**
 * Typed edges: what one concept *does* to another.
 *
 * The catalog already carried a graph — every term lists `related` ids, and the
 * map draws them — but an untyped edge only says "these two go together",
 * which is the least interesting thing about a pair of concepts. Understanding
 * lives in the verb: idempotency is not merely near retries, it is the thing
 * that makes retrying safe.
 *
 * These are authored separately rather than folded into each `Term` so that
 * typing an edge is additive. An untyped `related` link stays perfectly valid
 * and keeps working everywhere; a typed edge is an annotation on top, and only
 * typed ones can become relationship questions.
 *
 * Direction matters: an edge reads `from` verb `to`, and reversing it is a
 * different (usually wrong) claim.
 */
export type RelationKind =
  | 'enables'
  | 'prevents'
  | 'part-of'
  | 'kind-of'
  | 'precedes'
  | 'trades-off'
  | 'measures'
  | 'amplifies'
  | 'dampens';

export type TypedEdge = { from: string; to: string; rel: RelationKind };

export const relationKinds: RelationKind[] = [
  'enables',
  'prevents',
  'part-of',
  'kind-of',
  'precedes',
  'trades-off',
  'measures',
  'amplifies',
  'dampens',
];

export const relationCopy: Record<RelationKind, { label: string; sentence: (from: string, to: string) => string }> = {
  enables: { label: 'enables', sentence: (a, b) => `${a} is what makes ${b} possible.` },
  prevents: { label: 'prevents', sentence: (a, b) => `${a} is how you stop ${b}.` },
  'part-of': { label: 'is part of', sentence: (a, b) => `${a} is one part of ${b}.` },
  'kind-of': { label: 'is a kind of', sentence: (a, b) => `${a} is a specific kind of ${b}.` },
  precedes: { label: 'comes before', sentence: (a, b) => `${a} happens before ${b} in the same flow.` },
  'trades-off': { label: 'trades off against', sentence: (a, b) => `Choosing ${a} costs you ${b}.` },
  measures: { label: 'measures', sentence: (a, b) => `${a} is how you measure ${b}.` },
  // The two feedback verbs are about quantities, not capabilities: they say
  // which way one level moves when another rises, which is what a causal loop
  // is drawn from. Phrased as co-movement so they never read as "enables" or
  // "prevents", which are claims about whether something can happen at all.
  amplifies: { label: 'amplifies', sentence: (a, b) => `As ${a} rises, ${b} rises with it.` },
  dampens: { label: 'dampens', sentence: (a, b) => `As ${a} rises, ${b} falls.` },
};

const edge = (from: string, rel: RelationKind, to: string): TypedEdge => ({ from, rel, to });

/**
 * Authored edges. Every one is a claim somebody should be willing to defend in
 * a code review, which is why they are hand-written rather than inferred from
 * `related` — the untyped list says two things are adjacent, and adjacency does
 * not tell you which way the verb points.
 */
export const typedEdges: TypedEdge[] = [
  // --- Reliability and failure -------------------------------------------
  edge('idempotency', 'enables', 'retry-policy'),
  edge('circuit-breaker', 'prevents', 'cascading-failure'),
  edge('graceful-degradation', 'prevents', 'cascading-failure'),
  edge('rate-limit', 'prevents', 'cascading-failure'),
  edge('dead-letter-queue', 'prevents', 'restart-loop'),
  edge('transaction', 'prevents', 'partial-failure'),
  edge('readiness-probe', 'prevents', 'partial-failure'),
  edge('compensating-action', 'prevents', 'partial-failure'),
  edge('readiness-probe', 'kind-of', 'health-check'),
  edge('liveness-probe', 'kind-of', 'health-check'),
  edge('readiness-probe', 'precedes', 'load-balancer'),
  edge('idempotent-consumer', 'kind-of', 'idempotency'),
  edge('outbox-pattern', 'enables', 'domain-event'),
  edge('compensating-action', 'part-of', 'saga'),

  // --- Service topology ---------------------------------------------------
  edge('api-gateway', 'kind-of', 'reverse-proxy'),
  edge('ingress', 'kind-of', 'reverse-proxy'),
  edge('service-discovery', 'enables', 'load-balancer'),
  edge('container', 'part-of', 'pod'),
  edge('sidecar', 'part-of', 'pod'),
  edge('sidecar', 'enables', 'service-mesh'),
  edge('service-mesh', 'enables', 'mtls'),
  edge('service-identity', 'enables', 'mtls'),
  edge('policy-decision-point', 'enables', 'policy-enforcement-point'),
  edge('horizontal-pod-autoscaler', 'enables', 'horizontal-scaling'),
  edge('stateless-service', 'enables', 'horizontal-scaling'),
  edge('horizontal-scaling', 'trades-off', 'vertical-scaling'),
  edge('bounded-context', 'enables', 'service-boundary'),
  edge('microservice', 'trades-off', 'transaction'),
  edge('choreography', 'trades-off', 'orchestration'),

  // --- Observability ------------------------------------------------------
  edge('correlation-id', 'enables', 'distributed-tracing'),
  edge('trace-id', 'part-of', 'distributed-tracing'),
  edge('structured-logs', 'enables', 'observability'),
  edge('golden-signals', 'measures', 'observability'),
  edge('distributed-tracing', 'measures', 'latency'),
  edge('error-budget', 'measures', 'sla-slo'),
  edge('postmortem', 'part-of', 'incident'),

  // --- Delivery -----------------------------------------------------------
  edge('feature-flag', 'enables', 'canary-release'),
  edge('feature-flag', 'enables', 'rollback'),
  edge('canary-release', 'kind-of', 'rollout-plan'),
  edge('blue-green-deployment', 'kind-of', 'rollout-plan'),
  edge('canary-release', 'trades-off', 'blue-green-deployment'),
  edge('shadow-mode', 'precedes', 'canary-release'),
  edge('contract-test', 'prevents', 'version-skew'),
  edge('backward-compatibility', 'prevents', 'version-skew'),
  edge('backward-compatible-migration', 'prevents', 'version-skew'),
  edge('contract-test', 'measures', 'integration-contract'),
  edge('runbook', 'part-of', 'change-management'),
  edge('rollout-plan', 'part-of', 'change-management'),
  edge('e2e-test', 'kind-of', 'integration-test'),

  // --- APIs and backend ---------------------------------------------------
  edge('endpoint', 'part-of', 'api'),
  edge('webhook', 'kind-of', 'api'),
  edge('middleware', 'part-of', 'request-response'),
  edge('route-handler', 'part-of', 'route'),
  edge('middleware', 'precedes', 'route-handler'),
  edge('validation', 'precedes', 'route-handler'),
  edge('authentication', 'precedes', 'authorization'),
  edge('rbac', 'kind-of', 'access-control'),
  edge('least-privilege', 'prevents', 'supply-chain'),
  edge('validation', 'prevents', 'command-injection'),
  edge('sandbox', 'prevents', 'command-injection'),
  edge('queue', 'enables', 'background-job'),

  // --- Data ---------------------------------------------------------------
  edge('foreign-key', 'enables', 'referential-integrity'),
  edge('denormalization', 'trades-off', 'referential-integrity'),
  edge('normalization', 'trades-off', 'denormalization'),
  edge('migration', 'precedes', 'backfill'),
  edge('eventual-consistency', 'trades-off', 'transaction'),
  edge('canonical-data-model', 'enables', 'data-mapping'),
  edge('etl-elt', 'enables', 'lineage'),
  edge('cursor', 'enables', 'pagination'),

  // --- Frontend -----------------------------------------------------------
  edge('virtual-dom', 'enables', 'reconciliation'),
  edge('key-prop', 'enables', 'reconciliation'),
  edge('referential-equality', 'enables', 'memoization'),
  edge('use-effect-dependency', 'prevents', 'stale-closure'),
  edge('semantic-html', 'enables', 'accessibility-tree'),
  edge('accessibility-tree', 'part-of', 'accessibility'),
  edge('aria', 'part-of', 'accessibility'),
  edge('dom', 'precedes', 'render-tree'),
  edge('cssom', 'precedes', 'render-tree'),
  edge('hydration', 'part-of', 'server-side-rendering'),
  edge('client-side-rendering', 'trades-off', 'server-side-rendering'),
  edge('optimistic-rollback', 'part-of', 'optimistic-update'),
  edge('query-cache', 'part-of', 'server-state'),
  edge('mutation-lifecycle', 'part-of', 'mutation'),
  edge('controlled-input', 'part-of', 'form-state'),
  edge('event-bubbling', 'enables', 'event-delegation'),
  edge('lifting-state', 'enables', 'state-ownership'),

  // --- CSS ----------------------------------------------------------------
  edge('box-model', 'part-of', 'layout'),
  edge('specificity', 'part-of', 'cascade'),
  edge('cascade-layer', 'part-of', 'cascade'),
  edge('z-index', 'part-of', 'stacking-context'),
  edge('positioning', 'enables', 'stacking-context'),
  edge('css-custom-properties', 'enables', 'design-tokens'),
  edge('design-tokens', 'enables', 'component-library'),
  edge('media-query', 'enables', 'responsive-design'),
  edge('container-query', 'enables', 'responsive-design'),
  edge('containing-block', 'enables', 'positioning'),

  // --- TypeScript ---------------------------------------------------------
  edge('type-guard', 'enables', 'type-narrowing'),
  edge('discriminated-union', 'enables', 'exhaustive-check'),
  edge('discriminated-union', 'kind-of', 'typescript-union'),
  edge('exhaustive-check', 'prevents', 'edge-case'),
  edge('mapped-type', 'kind-of', 'utility-type'),
  edge('keyof', 'enables', 'indexed-access-type'),
  edge('as-const', 'enables', 'literal-type'),
  edge('never-type', 'enables', 'exhaustive-check'),

  // --- Coding fundamentals ------------------------------------------------
  edge('pure-function', 'prevents', 'side-effect'),
  edge('immutability', 'prevents', 'race-condition'),
  edge('dependency-injection', 'enables', 'mock'),
  edge('variable-scope', 'enables', 'closure'),
  edge('interface', 'enables', 'dependency-injection'),

  // --- AI systems ---------------------------------------------------------
  edge('chunking', 'precedes', 'embedding'),
  edge('embedding', 'precedes', 'retrieval'),
  edge('embedding', 'enables', 'vector-database'),
  edge('embedding', 'enables', 'semantic-cache'),
  edge('retrieval', 'precedes', 'reranking'),
  edge('retrieval', 'enables', 'rag'),
  edge('ingestion-pipeline', 'precedes', 'retrieval'),
  edge('reranking', 'enables', 'grounding'),
  edge('grounding', 'prevents', 'hallucination'),
  edge('rag', 'prevents', 'hallucination'),
  edge('confidence-threshold', 'prevents', 'hallucination'),
  edge('eval', 'measures', 'hallucination'),
  edge('golden-dataset', 'enables', 'eval'),
  edge('llm-as-judge', 'kind-of', 'eval'),
  edge('model-evaluation-rubric', 'part-of', 'eval'),
  edge('llm-as-judge', 'enables', 'online-evaluation'),
  edge('token', 'part-of', 'context-window'),
  edge('context-window', 'part-of', 'llm'),
  edge('context-window', 'trades-off', 'latency'),
  edge('token-budget', 'trades-off', 'grounding'),
  edge('semantic-cache', 'kind-of', 'prompt-caching'),
  edge('hybrid-search', 'kind-of', 'retrieval'),
  edge('system-prompt', 'part-of', 'prompt-engineering'),
  edge('few-shot-prompting', 'kind-of', 'prompt-engineering'),
  edge('chain-of-thought', 'kind-of', 'prompt-engineering'),
  edge('fine-tuning', 'trades-off', 'few-shot-prompting'),
  edge('temperature', 'trades-off', 'structured-output'),
  edge('streaming', 'trades-off', 'structured-output'),
  edge('time-to-first-token', 'measures', 'latency'),
  edge('tool-schema', 'enables', 'tool-calling'),
  edge('tool-calling', 'enables', 'agent-loop'),
  edge('agent-loop', 'part-of', 'agent'),
  edge('agent-memory', 'part-of', 'agent'),
  edge('guardrail', 'prevents', 'jailbreak'),
  edge('model-data-boundary', 'prevents', 'prompt-injection'),
  edge('sandbox', 'prevents', 'prompt-injection'),
  edge('guardrail', 'trades-off', 'latency'),
  edge('human-in-the-loop', 'trades-off', 'latency'),
  edge('approval-workflow', 'enables', 'human-in-the-loop'),

  // --- Version control ----------------------------------------------------
  edge('working-tree', 'part-of', 'repository'),
  edge('staging-area', 'part-of', 'repository'),
  edge('staging-area', 'precedes', 'commit-vcs'),
  edge('staging-area', 'enables', 'atomic-commit'),
  edge('commit-vcs', 'precedes', 'push'),
  edge('fetch', 'precedes', 'merge'),
  edge('push', 'precedes', 'pull-request'),
  edge('pull-request', 'precedes', 'merge'),
  edge('branch', 'enables', 'pull-request'),
  edge('fast-forward', 'kind-of', 'merge'),
  edge('three-way-merge', 'kind-of', 'merge'),
  edge('rebase', 'trades-off', 'merge'),
  edge('interactive-rebase', 'kind-of', 'rebase'),
  edge('revert', 'trades-off', 'reset'),
  edge('trunk-based-development', 'trades-off', 'branch'),
  edge('stash', 'enables', 'clean-working-tree'),

  // --- Terminal and shell -------------------------------------------------
  edge('quoting', 'prevents', 'shell-expansion'),
  edge('glob', 'kind-of', 'shell-expansion'),
  edge('command-substitution', 'kind-of', 'shell-expansion'),
  edge('here-document', 'kind-of', 'redirection'),
  edge('path-variable', 'kind-of', 'environment-variables-shell'),
  edge('grep-search', 'kind-of', 'text-processing'),
  edge('regular-expression', 'enables', 'grep-search'),
  edge('standard-streams', 'enables', 'pipe'),
  edge('standard-streams', 'part-of', 'process'),
  edge('exit-code', 'part-of', 'process'),
  edge('pipe', 'enables', 'text-processing'),
  edge('set-euo-pipefail', 'enables', 'exit-on-first-error'),
  edge('exit-code', 'enables', 'exit-on-first-error'),
  edge('file-permissions', 'enables', 'least-privilege'),

  // --- FDE practice -------------------------------------------------------
  edge('jobs-to-be-done', 'precedes', 'user-journey'),
  edge('user-journey', 'precedes', 'service-blueprint'),
  edge('stakeholder-map', 'precedes', 'workflow-mapping'),
  edge('acceptance-criteria', 'precedes', 'definition-of-done'),
  edge('fallback-workflow', 'prevents', 'incident'),
  // --- LLM mechanics ------------------------------------------------------
  edge('message-role', 'enables', 'system-prompt'),
  edge('prompt-template', 'enables', 'prompt-versioning'),
  edge('sampling-parameters', 'part-of', 'non-determinism'),
  edge('temperature', 'part-of', 'sampling-parameters'),
  edge('stop-sequence', 'prevents', 'token-budget'),
  edge('extended-thinking', 'kind-of', 'chain-of-thought'),
  edge('extended-thinking', 'trades-off', 'time-to-first-token'),
  edge('non-determinism', 'prevents', 'regression-test'),
  edge('multimodal-input', 'enables', 'document-parsing'),
  edge('prompt-versioning', 'measures', 'prompt-engineering'),

  // --- Retrieval ----------------------------------------------------------
  edge('document-parsing', 'precedes', 'chunking'),
  edge('query-rewriting', 'precedes', 'retrieval'),
  edge('metadata-filter', 'precedes', 'reranking'),
  edge('metadata-filter', 'enables', 'tenant-boundary'),
  edge('top-k', 'precedes', 'reranking'),
  edge('top-k', 'trades-off', 'token-budget'),
  edge('index-freshness', 'measures', 'ingestion-pipeline'),
  edge('context-compaction', 'prevents', 'context-window'),
  edge('context-compaction', 'part-of', 'context-engineering'),
  edge('context-engineering', 'enables', 'rag'),
  edge('provenance', 'prevents', 'hallucination'),

  // --- Agents -------------------------------------------------------------
  edge('task-decomposition', 'precedes', 'agent-loop'),
  edge('subagent', 'prevents', 'context-window'),
  edge('step-limit', 'prevents', 'agent-loop'),
  edge('tool-error-recovery', 'part-of', 'agent-loop'),
  edge('agent-permission-scope', 'prevents', 'jailbreak'),
  edge('agent-permission-scope', 'kind-of', 'least-privilege'),
  edge('deterministic-workflow', 'trades-off', 'agent'),
  edge('mcp', 'enables', 'tool-calling'),

  // --- Evaluation ---------------------------------------------------------
  edge('failure-taxonomy', 'precedes', 'golden-dataset'),
  edge('inter-rater-agreement', 'measures', 'model-evaluation-rubric'),
  edge('model-evaluation-rubric', 'enables', 'llm-as-judge'),
  edge('ab-test', 'kind-of', 'online-evaluation'),
  edge('ab-test', 'measures', 'canary-release'),
  edge('precision-and-recall', 'measures', 'confidence-threshold'),
  edge('quality-drift', 'measures', 'index-freshness'),
  edge('online-evaluation', 'prevents', 'quality-drift'),
  edge('llm-tracing', 'kind-of', 'distributed-tracing'),
  edge('llm-tracing', 'measures', 'agent-loop'),

  // --- Serving ------------------------------------------------------------
  edge('model-version-pinning', 'prevents', 'quality-drift'),
  edge('model-deprecation', 'precedes', 'model-version-pinning'),
  edge('batch-inference', 'trades-off', 'latency'),
  edge('throughput', 'trades-off', 'cost-per-request'),
  edge('model-routing', 'enables', 'cost-per-request'),
  edge('fallback-model', 'enables', 'graceful-degradation'),
  edge('backoff', 'part-of', 'retry-policy'),
  edge('semantic-cache', 'prevents', 'throughput'),

  // --- AI security --------------------------------------------------------
  edge('indirect-injection', 'kind-of', 'prompt-injection'),
  edge('pii-redaction', 'enables', 'model-data-boundary'),
  edge('model-supply-chain', 'part-of', 'supply-chain'),

  // --- Service decomposition ----------------------------------------------
  edge('database-per-service', 'enables', 'microservice'),
  edge('database-per-service', 'prevents', 'distributed-monolith'),
  edge('anti-corruption-layer', 'part-of', 'bounded-context'),
  edge('anti-corruption-layer', 'enables', 'strangler-fig'),
  edge('strangler-fig', 'kind-of', 'rollout-plan'),
  edge('cqrs', 'enables', 'denormalization'),
  edge('event-sourcing', 'enables', 'cqrs'),
  edge('event-sourcing', 'kind-of', 'audit-log'),
  edge('capability-map', 'precedes', 'service-boundary'),
  edge('service-owner', 'part-of', 'capability-map'),

  // --- Messaging ----------------------------------------------------------
  edge('pub-sub', 'enables', 'choreography'),
  edge('event-bus', 'part-of', 'pub-sub'),
  edge('domain-event', 'precedes', 'event-bus'),
  edge('at-least-once-delivery', 'precedes', 'idempotent-consumer'),
  edge('consumer-group', 'enables', 'throughput'),
  edge('message-ordering', 'prevents', 'race-condition'),
  edge('consumer-group', 'trades-off', 'message-ordering'),
  edge('backpressure', 'prevents', 'cascading-failure'),
  edge('schema-registry', 'prevents', 'version-skew'),
  edge('schema-registry', 'measures', 'backward-compatibility'),

  // --- Distributed resilience ---------------------------------------------
  edge('bulkhead', 'prevents', 'cascading-failure'),
  edge('timeout-budget', 'prevents', 'retry-storm'),
  edge('retry-policy', 'trades-off', 'retry-storm'),
  edge('load-shedding', 'kind-of', 'graceful-degradation'),
  edge('load-shedding', 'prevents', 'backpressure'),
  edge('timeout-budget', 'measures', 'latency'),

  // --- Platform -----------------------------------------------------------
  edge('rolling-update', 'kind-of', 'rollout-plan'),
  edge('rolling-update', 'precedes', 'version-skew'),
  edge('replica', 'part-of', 'horizontal-scaling'),
  edge('resource-limits', 'prevents', 'restart-loop'),
  edge('configmap', 'kind-of', 'environment-variable'),
  edge('namespace-isolation', 'enables', 'tenant-boundary'),
  edge('network-policy', 'part-of', 'namespace-isolation'),
  edge('network-policy', 'kind-of', 'least-privilege'),
  edge('sticky-session', 'trades-off', 'stateless-service'),
  edge('sticky-session', 'part-of', 'load-balancer'),
  // --- Code quality -------------------------------------------------------
  edge('continuous-integration', 'prevents', 'merge-conflict'),
  edge('flaky-test', 'prevents', 'continuous-integration'),
  edge('test-fixture', 'part-of', 'unit-test'),
  edge('test-coverage', 'measures', 'unit-test'),
  edge('code-review', 'part-of', 'pull-request'),
  edge('refactor', 'prevents', 'technical-debt'),
  edge('regression-test', 'enables', 'refactor'),
  edge('technical-debt', 'trades-off', 'acceptance-criteria'),
  // --- Role craft ---------------------------------------------------------
  edge('paved-road', 'prevents', 'bespoke-solution'),
  edge('productization', 'prevents', 'bespoke-solution'),
  edge('reusable-pattern', 'precedes', 'productization'),
  edge('configuration-over-code', 'prevents', 'technical-debt'),
  edge('internal-developer-platform', 'enables', 'paved-road'),
  edge('scaffold', 'part-of', 'internal-developer-platform'),
  edge('self-service-platform', 'kind-of', 'internal-developer-platform'),
  edge('deprecation-policy', 'part-of', 'change-management'),
  edge('deprecation-policy', 'enables', 'api-versioning'),

  edge('discovery-spike', 'precedes', 'estimation'),
  edge('risk-retirement', 'prevents', 'unknown-unknown'),
  edge('proof-of-concept', 'kind-of', 'discovery-spike'),
  edge('proof-of-concept', 'trades-off', 'production-readiness'),
  edge('blast-radius', 'measures', 'rollout-plan'),
  edge('blast-radius', 'precedes', 'canary-release'),

  edge('backlog-grooming', 'precedes', 'sequencing'),
  edge('estimation', 'part-of', 'forecast'),
  edge('sequencing', 'enables', 'risk-retirement'),
  edge('increment', 'enables', 'adoption'),
  edge('acceptance-criteria', 'measures', 'increment'),

  edge('cycle-time', 'measures', 'increment'),
  edge('defect-escape-rate', 'measures', 'test-coverage'),
  edge('adoption', 'measures', 'jobs-to-be-done'),
  edge('telemetry', 'enables', 'adoption'),
  edge('telemetry', 'part-of', 'observability'),

  edge('production-readiness', 'precedes', 'support-readiness'),
  edge('runbook', 'part-of', 'production-readiness'),
  edge('support-readiness', 'enables', 'first-line-diagnosis'),
  edge('first-line-diagnosis', 'precedes', 'escalation-path'),
  edge('release-notes', 'part-of', 'support-readiness'),
  edge('handoff', 'kind-of', 'escalation-path'),
  edge('ai-assisted-development', 'trades-off', 'code-review'),
  edge('data-pipeline', 'kind-of', 'ingestion-pipeline'),
  edge('data-pipeline', 'enables', 'backfill'),
  // --- Interface patterns -------------------------------------------------
  // Enough of these connect two UI concepts directly, rather than reaching out
  // to CSS, that a drill filtered to this category can still build the
  // relationship mode — which needs both ends inside the pool.
  edge('dropdown', 'kind-of', 'popover'),
  edge('menu', 'kind-of', 'popover'),
  edge('tooltip', 'kind-of', 'popover'),
  edge('drawer', 'kind-of', 'panel'),
  edge('drawer', 'trades-off', 'modal-dialog'),
  edge('confirmation-dialog', 'kind-of', 'modal-dialog'),
  edge('confirmation-dialog', 'prevents', 'destructive-action'),
  edge('toast', 'trades-off', 'confirmation-dialog'),
  edge('interaction-state', 'part-of', 'affordance'),
  edge('primary-action', 'part-of', 'visual-hierarchy'),
  edge('panel', 'part-of', 'layout-primitive'),
  edge('elevation', 'part-of', 'visual-hierarchy'),
  edge('accordion', 'kind-of', 'progressive-disclosure'),
  edge('wizard', 'kind-of', 'progressive-disclosure'),
  edge('tabs', 'trades-off', 'accordion'),
  edge('progressive-disclosure', 'enables', 'density'),
  edge('skeleton-screen', 'precedes', 'data-table'),
  edge('empty-state', 'precedes', 'data-table'),
  edge('badge', 'part-of', 'data-table'),
  edge('density', 'trades-off', 'data-table'),
  edge('infinite-scroll', 'trades-off', 'pagination'),
  edge('inline-validation', 'part-of', 'form-field'),
  edge('form-field', 'part-of', 'form-state'),
  edge('url-state', 'enables', 'breadcrumb'),
  edge('affordance', 'enables', 'primary-action'),
  edge('semantic-html', 'enables', 'affordance'),
  edge('focus-management', 'part-of', 'interaction-state'),

  // --- Design systems -----------------------------------------------------
  edge('semantic-color', 'kind-of', 'design-tokens'),
  edge('semantic-color', 'enables', 'color-theme'),
  edge('dark-mode', 'kind-of', 'color-theme'),
  edge('color-theme', 'part-of', 'design-system'),
  edge('contrast-ratio', 'measures', 'accessibility'),
  edge('contrast-ratio', 'prevents', 'dark-mode'),
  edge('spacing-scale', 'part-of', 'design-system'),
  edge('type-scale', 'part-of', 'design-system'),
  edge('type-scale', 'enables', 'visual-hierarchy'),
  edge('spacing-scale', 'enables', 'layout-primitive'),
  edge('layout-primitive', 'enables', 'responsive-design'),
  edge('component-library', 'part-of', 'design-system'),
  edge('component-api', 'part-of', 'component-library'),
  edge('composition-over-configuration', 'trades-off', 'component-api'),

  // --- Agent architecture -------------------------------------------------
  edge('prompt-chaining', 'kind-of', 'deterministic-workflow'),
  edge('intent-router', 'precedes', 'prompt-chaining'),
  edge('orchestrator-worker', 'kind-of', 'multi-agent-system'),
  edge('conversation-handoff', 'part-of', 'multi-agent-system'),
  edge('parallel-fan-out', 'trades-off', 'throughput'),
  edge('llm-as-judge', 'part-of', 'evaluator-optimizer'),
  edge('evaluator-optimizer', 'trades-off', 'latency'),
  edge('react-pattern', 'kind-of', 'agent-loop'),
  edge('react-pattern', 'trades-off', 'plan-and-execute'),
  edge('task-decomposition', 'part-of', 'plan-and-execute'),
  edge('multi-agent-system', 'trades-off', 'token-budget'),
  edge('durable-execution', 'enables', 'checkpoint-resume'),
  edge('durable-execution', 'prevents', 'partial-failure'),
  edge('checkpoint-resume', 'enables', 'human-in-the-loop'),

  // --- Agentic coding -----------------------------------------------------
  edge('coding-agent', 'kind-of', 'agent'),
  edge('agent-harness', 'enables', 'coding-agent'),
  edge('background-agent', 'kind-of', 'coding-agent'),
  edge('context-file', 'part-of', 'context-engineering'),
  edge('lifecycle-hook', 'kind-of', 'policy-enforcement-point'),
  edge('lifecycle-hook', 'part-of', 'agent-harness'),
  edge('permission-mode', 'part-of', 'agent-harness'),
  edge('plan-mode', 'kind-of', 'permission-mode'),
  edge('worktree-isolation', 'enables', 'background-agent'),
  edge('verification-loop', 'precedes', 'pull-request'),
  edge('acceptance-criteria', 'part-of', 'spec-driven-development'),
  edge('computer-use', 'kind-of', 'tool-calling'),

  // --- Agent evaluation ---------------------------------------------------
  edge('trajectory-evaluation', 'kind-of', 'eval'),
  edge('outcome-grading', 'measures', 'task-success-rate'),
  edge('eval-environment', 'enables', 'outcome-grading'),
  edge('simulated-user', 'part-of', 'eval-environment'),
  edge('tool-call-accuracy', 'measures', 'tool-schema'),
  edge('pass-at-k', 'measures', 'non-determinism'),
  edge('golden-dataset', 'prevents', 'benchmark-contamination'),
  edge('transcript-review', 'precedes', 'failure-taxonomy'),
  edge('transcript-review', 'prevents', 'reward-hacking'),
  edge('step-limit', 'trades-off', 'task-success-rate'),
  edge('cost-per-request', 'part-of', 'cost-per-task'),
  edge('task-success-rate', 'trades-off', 'cost-per-task'),

  // --- Agent security -----------------------------------------------------
  edge('tool-poisoning', 'kind-of', 'indirect-injection'),
  edge('agent-permission-scope', 'prevents', 'lethal-trifecta'),
  edge('authorization', 'prevents', 'confused-deputy'),

  // --- Systems thinking ---------------------------------------------------
  edge('reinforcing-loop', 'kind-of', 'feedback-loop'),
  edge('balancing-loop', 'kind-of', 'feedback-loop'),
  edge('feedback-delay', 'part-of', 'balancing-loop'),
  edge('retry-storm', 'kind-of', 'reinforcing-loop'),
  edge('horizontal-pod-autoscaler', 'kind-of', 'balancing-loop'),
  edge('cascading-failure', 'kind-of', 'emergent-behaviour'),
  edge('bottleneck', 'kind-of', 'leverage-point'),
  edge('reward-hacking', 'kind-of', 'goodharts-law'),
  edge('chestertons-fence', 'prevents', 'second-order-effect'),
  edge('technical-debt', 'amplifies', 'cycle-time'),

  // --- Capacity and performance -------------------------------------------
  edge('utilization', 'amplifies', 'queueing-delay'),
  edge('queueing-delay', 'amplifies', 'tail-latency'),
  edge('parallel-fan-out', 'amplifies', 'tail-latency'),
  edge('retry-storm', 'amplifies', 'utilization'),
  edge('headroom', 'dampens', 'queueing-delay'),
  edge('backpressure', 'dampens', 'queueing-delay'),
  edge('load-shedding', 'dampens', 'utilization'),
  edge('horizontal-scaling', 'dampens', 'utilization'),
  edge('backoff', 'dampens', 'retry-storm'),
  edge('percentile', 'measures', 'tail-latency'),
  edge('littles-law', 'part-of', 'capacity-planning'),
  edge('back-of-envelope', 'precedes', 'capacity-planning'),
  edge('load-test', 'precedes', 'capacity-planning'),
  edge('headroom', 'part-of', 'capacity-planning'),
  // --- Application architecture -------------------------------------------
  edge('orm', 'enables', 'lazy-loading'),
  edge('active-record', 'kind-of', 'orm'),
  edge('data-mapper', 'kind-of', 'orm'),
  edge('active-record', 'trades-off', 'data-mapper'),
  edge('transaction', 'part-of', 'unit-of-work'),
  edge('data-access-object', 'part-of', 'layered-architecture'),
  edge('service-layer', 'part-of', 'layered-architecture'),
  edge('repository-pattern', 'enables', 'unit-test'),
  edge('dto', 'enables', 'backward-compatibility'),
  edge('littles-law', 'measures', 'connection-pool'),
  edge('mvc', 'kind-of', 'separation-of-concerns'),
  edge('dependency-inversion', 'enables', 'hexagonal-architecture'),

  // --- Design patterns ----------------------------------------------------
  edge('single-responsibility', 'kind-of', 'separation-of-concerns'),
  edge('coupling-and-cohesion', 'measures', 'separation-of-concerns'),
  edge('factory-pattern', 'precedes', 'strategy-pattern'),
  edge('composition-over-inheritance', 'enables', 'decorator-pattern'),
  edge('adapter-pattern', 'part-of', 'anti-corruption-layer'),
  edge('middleware', 'kind-of', 'decorator-pattern'),
  edge('dependency-injection', 'enables', 'dependency-inversion'),
  edge('builder-pattern', 'enables', 'immutability'),
  // --- LLM inference ------------------------------------------------------
  edge('self-attention', 'part-of', 'transformer'),
  edge('transformer', 'enables', 'llm'),
  edge('parameter-count', 'amplifies', 'vram'),
  edge('kv-cache', 'trades-off', 'vram'),
  edge('mixture-of-experts', 'trades-off', 'vram'),
  edge('kv-cache', 'enables', 'prompt-caching'),
  edge('autoregressive-generation', 'enables', 'streaming'),
  edge('autoregressive-generation', 'part-of', 'inference'),
  edge('logits', 'precedes', 'greedy-decoding'),
  edge('tokens-per-second', 'measures', 'prefill-and-decode'),
  edge('continuous-batching', 'part-of', 'inference-server'),
  edge('tensor-parallelism', 'part-of', 'inference-server'),
];

/** Every typed edge touching a term, in either direction. */
export const edgesByTerm = (() => {
  const index = new Map<string, TypedEdge[]>();
  for (const item of typedEdges) {
    for (const id of [item.from, item.to]) {
      const list = index.get(id) ?? [];
      list.push(item);
      index.set(id, list);
    }
  }
  return index;
})();

export function relationsFor(termId: string): TypedEdge[] {
  return edgesByTerm.get(termId) ?? [];
}

/** The authored verb between two concepts, if one has been written down. */
export function relationBetween(a: string, b: string): TypedEdge | undefined {
  return relationsFor(a).find((item) => (item.from === a && item.to === b) || (item.from === b && item.to === a));
}

/** Render an edge as the sentence it claims, using real titles. */
export function relationSentence(item: TypedEdge, rel: RelationKind = item.rel): string {
  const from = termById.get(item.from)?.title ?? item.from;
  const to = termById.get(item.to)?.title ?? item.to;
  return relationCopy[rel].sentence(from, to);
}

/**
 * How a connected concept relates to the one being read, phrased for a chip
 * sitting on the *neighbor*.
 *
 * Direction is the whole content of a typed edge and it is easy to render
 * backwards, so it lives here with a test rather than inline in a component.
 * An edge pointing away from the concept on screen reads "this <verb> it"; one
 * pointing at it reads "<verb> this".
 */
export function relationLabelFor(termId: string, neighbourId: string): string | null {
  const item = relationBetween(termId, neighbourId);
  if (!item) return null;
  const verb = relationCopy[item.rel].label;
  return item.from === termId ? `this ${verb} it` : `${verb} this`;
}
