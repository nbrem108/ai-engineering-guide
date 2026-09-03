import type { LearningPath } from './types';

/**
 * Curated routes through the catalog.
 *
 * Browsing 255 terms alphabetically tells you nothing about what to learn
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
        title: 'How code is organised',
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
];
