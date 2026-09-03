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
  | 'measures';

export type TypedEdge = { from: string; to: string; rel: RelationKind };

export const relationKinds: RelationKind[] = [
  'enables',
  'prevents',
  'part-of',
  'kind-of',
  'precedes',
  'trades-off',
  'measures',
];

export const relationCopy: Record<RelationKind, { label: string; sentence: (from: string, to: string) => string }> = {
  enables: { label: 'enables', sentence: (a, b) => `${a} is what makes ${b} possible.` },
  prevents: { label: 'prevents', sentence: (a, b) => `${a} is how you stop ${b}.` },
  'part-of': { label: 'is part of', sentence: (a, b) => `${a} is one part of ${b}.` },
  'kind-of': { label: 'is a kind of', sentence: (a, b) => `${a} is a specific kind of ${b}.` },
  precedes: { label: 'comes before', sentence: (a, b) => `${a} happens before ${b} in the same flow.` },
  'trades-off': { label: 'trades off against', sentence: (a, b) => `Choosing ${a} costs you ${b}.` },
  measures: { label: 'measures', sentence: (a, b) => `${a} is how you measure ${b}.` },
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
 * sitting on the *neighbour*.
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
