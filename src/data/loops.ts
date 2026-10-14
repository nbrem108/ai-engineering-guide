/**
 * Causal loops: circles of cause and effect, traced one link at a time.
 *
 * The typed edges in `relations.ts` say what one concept does to another, but
 * a single edge never shows the thing systems thinking is about — a change
 * that travels round a circle and comes back to act on itself. These are
 * authored circles, each a few quantities long, drawn from situations the
 * catalog already describes.
 *
 * `links[i]` runs from `nodes[i]` to `nodes[i + 1]`, and the last link closes
 * the circle back to `nodes[0]`. Each link says whether the next quantity
 * rises or falls when the previous one rises; the loop's kind is *derived*
 * from those, never authored, so it cannot disagree with them. An even number
 * of falling links cancels out and the circle amplifies; an odd number makes it
 * push back toward a level.
 *
 * Every link names the concept it exercises, because tracing that link is
 * what the learner is graded on. The kind answer grades the loop concept
 * itself. Nothing here is a separate score.
 *
 * What the learner sees before committing — title, setting, node labels — must
 * not say which kind of loop it is. `loops.test.ts` scans for the giveaways.
 */
export type LoopEffect = 'rises' | 'falls';
export type LoopKind = 'reinforcing' | 'balancing';

export type LoopNode = {
  /** A quantity, something that can go up or down. Never a direction. */
  label: string;
  /** The concept this quantity is, when there is one. Used to check the link against typed edges. */
  termId?: string;
};

export type LoopLink = {
  effect: LoopEffect;
  /** The mechanism, shown after committing. */
  why: string;
  /** The concept tracing this link exercises. Graded. */
  termId: string;
};

export type LoopLever = {
  termId: string;
  /** Which link it weakens or cuts, and why. */
  note: string;
};

export type CausalLoop = {
  id: string;
  title: string;
  /** The situation, in plain language, before any tracing. */
  setting: string;
  nodes: LoopNode[];
  links: LoopLink[];
  /** Where you would intervene, shown after committing. */
  levers: LoopLever[];
  /** What the circle means once it has been traced. */
  note: string;
};

/** The concept each kind of loop is an instance of; the kind answer grades it. */
export const loopKindTermId: Record<LoopKind, string> = {
  reinforcing: 'reinforcing-loop',
  balancing: 'balancing-loop',
};

export const loopKindCopy: Record<LoopKind, { label: string; meaning: string }> = {
  reinforcing: { label: 'Reinforcing', meaning: 'Any change that enters it comes back bigger.' },
  balancing: { label: 'Balancing', meaning: 'Any change that enters it is pushed back toward a level.' },
};

export function fallingLinks(loop: CausalLoop): number {
  return loop.links.filter((link) => link.effect === 'falls').length;
}

/** Derived, never authored: an even number of inversions cancels out. */
export function kindOf(loop: CausalLoop): LoopKind {
  return fallingLinks(loop) % 2 === 0 ? 'reinforcing' : 'balancing';
}

export const causalLoops: CausalLoop[] = [
  {
    id: 'timeouts-under-load',
    title: 'Timeouts under load',
    setting: 'A downstream service slows during a traffic peak. Its clients give up after two seconds and immediately try again.',
    nodes: [
      { label: 'Response time', termId: 'latency' },
      { label: 'Client timeouts' },
      { label: 'Retry volume', termId: 'retry-storm' },
      { label: 'Server utilization', termId: 'utilization' },
    ],
    links: [
      { effect: 'rises', why: 'Slower responses cross the client\'s deadline more often.', termId: 'timeout-budget' },
      { effect: 'rises', why: 'Every timeout becomes another request.', termId: 'retry-policy' },
      { effect: 'rises', why: 'Retries are extra work on a server that was already struggling.', termId: 'retry-storm' },
      { effect: 'rises', why: 'A busier server makes each request wait longer before work on it starts.', termId: 'queueing-delay' },
    ],
    levers: [
      { termId: 'backoff', note: 'Spacing retries out weakens the link from timeouts to load.' },
      { termId: 'circuit-breaker', note: 'Stops calling a failing dependency at all, which cuts the circle open.' },
      { termId: 'load-shedding', note: 'Caps how busy the server can get, so the last link stops climbing.' },
    ],
    note: 'No link inverts, so a small slowdown feeds itself until something outside the circle breaks it.',
  },
  {
    id: 'holding-a-fleet-at-target',
    title: 'Holding a fleet at target',
    setting: 'An autoscaler watches CPU across a fleet and adds or removes servers to keep it near 60% busy.',
    nodes: [
      { label: 'Per-server utilization', termId: 'utilization' },
      { label: 'Servers requested', termId: 'horizontal-pod-autoscaler' },
      { label: 'Servers taking traffic', termId: 'horizontal-scaling' },
    ],
    links: [
      { effect: 'rises', why: 'Above target, the autoscaler asks for more servers.', termId: 'horizontal-pod-autoscaler' },
      { effect: 'rises', why: 'New servers take traffic once they pass their readiness check, minutes later.', termId: 'readiness-probe' },
      { effect: 'falls', why: 'The same traffic spread over more servers keeps each one less busy.', termId: 'horizontal-scaling' },
    ],
    levers: [
      { termId: 'feedback-delay', note: 'Shortening the gap between asking for servers and serving on them reduces overshoot.' },
      { termId: 'headroom', note: 'Running below the limit leaves room for the minutes the circle takes to respond.' },
    ],
    note: 'One link inverts, so the circle pushes back toward its target. The minutes before new servers take traffic are why it overshoots.',
  },
  {
    id: 'never-time-to-clean-up',
    title: 'Never time to clean up',
    setting: 'Changes to an old codebase take longer every quarter, and the roadmap keeps promising a cleanup sprint next quarter.',
    nodes: [
      { label: 'Technical debt', termId: 'technical-debt' },
      { label: 'Time to ship a change', termId: 'cycle-time' },
      { label: 'Deadline pressure' },
      { label: 'Time spent cleaning up', termId: 'refactor' },
    ],
    links: [
      { effect: 'rises', why: 'Tangled code makes every change slower to write, review and test.', termId: 'cycle-time' },
      { effect: 'rises', why: 'Slipping dates leave less room in every plan.', termId: 'forecast' },
      { effect: 'falls', why: 'Under pressure, cleanup is the first work cut.', termId: 'refactor' },
      { effect: 'falls', why: 'Cleanup is what pays debt down, so less of it lets debt keep growing.', termId: 'technical-debt' },
    ],
    levers: [
      { termId: 'definition-of-done', note: 'Making cleanup part of finished work stops pressure from cutting it.' },
      { termId: 'refactor', note: 'Protecting a fixed share of every sprint weakens the link from pressure to cleanup.' },
    ],
    note: 'Two links invert, and two inversions cancel: debt slows delivery, which squeezes out the cleanup that would reduce debt.',
  },
  {
    id: 'a-slow-consumer',
    title: 'A slow consumer',
    setting: 'A worker drains a queue more slowly than producers fill it, and the queue tells producers when it is getting full.',
    nodes: [
      { label: 'Queue depth', termId: 'queue' },
      { label: 'Pushback to producers', termId: 'backpressure' },
      { label: 'Producer send rate' },
    ],
    links: [
      { effect: 'rises', why: 'A fuller queue signals producers harder.', termId: 'backpressure' },
      { effect: 'falls', why: 'Producers that are told to slow down send less.', termId: 'rate-limit' },
      { effect: 'rises', why: 'Whatever arrives faster than the worker drains it accumulates.', termId: 'stock-and-flow' },
    ],
    levers: [
      { termId: 'horizontal-scaling', note: 'More workers raise the drain rate, so the queue settles lower.' },
      { termId: 'dead-letter-queue', note: 'Moving poison messages aside stops one bad item holding the level up.' },
    ],
    note: 'One link inverts, so the queue settles at a level instead of growing without bound.',
  },
  {
    id: 'turning-work-away',
    title: 'Turning work away',
    setting: 'When a server gets too busy, it rejects low-priority requests with a fast error instead of queueing them.',
    nodes: [
      { label: 'Server utilization', termId: 'utilization' },
      { label: 'Requests rejected', termId: 'load-shedding' },
    ],
    links: [
      { effect: 'rises', why: 'Rejection starts once utilization crosses a threshold, and grows with it.', termId: 'load-shedding' },
      { effect: 'falls', why: 'A rejected request costs almost nothing, so the remaining load is lighter.', termId: 'utilization' },
    ],
    levers: [
      { termId: 'headroom', note: 'More spare capacity means the threshold is reached less often.' },
      { termId: 'graceful-degradation', note: 'Rejecting the least important work first keeps the circle from costing anything users need.' },
    ],
    note: 'One link inverts, so the server holds itself just below saturation instead of falling over.',
  },
  {
    id: 'the-support-backlog',
    title: 'The support backlog',
    setting: 'A support team answers tickets in order. Customers who wait long enough open a second ticket about the same problem.',
    nodes: [
      { label: 'Wait for a reply' },
      { label: 'Duplicate tickets opened' },
      { label: 'Open tickets in the queue' },
    ],
    links: [
      { effect: 'rises', why: 'The longer people wait, the more of them chase with a new ticket.', termId: 'second-order-effect' },
      { effect: 'rises', why: 'Duplicates arrive on top of real work and accumulate like it.', termId: 'stock-and-flow' },
      { effect: 'rises', why: 'With the same team, more tickets in the queue means each one waits longer.', termId: 'littles-law' },
    ],
    levers: [
      { termId: 'bottleneck', note: 'Adding people anywhere except the step tickets wait on changes nothing.' },
      { termId: 'stock-and-flow', note: 'Merging duplicates on arrival removes the inflow the wait itself creates.' },
    ],
    note: 'No link inverts, so waiting creates the work that makes waiting longer.',
  },
  {
    id: 'too-many-alerts',
    title: 'Too many alerts',
    setting: 'The on-call rotation receives forty pages a night, most of them for conditions that resolve on their own.',
    nodes: [
      { label: 'Noisy alerts' },
      { label: 'Attention given to each alert' },
      { label: 'Alerts fixed or tuned' },
    ],
    links: [
      { effect: 'falls', why: 'The more pages arrive, the less carefully each one is read.', termId: 'observability' },
      { effect: 'rises', why: 'Alerts nobody looks at closely never get tuned.', termId: 'incident' },
      { effect: 'falls', why: 'Every alert tuned or deleted is one fewer source of noise.', termId: 'golden-signals' },
    ],
    levers: [
      { termId: 'golden-signals', note: 'Paging only on user-facing symptoms removes most noise at the source.' },
      { termId: 'sla-slo', note: 'Alerting on how fast the error budget burns ties every page to something that matters.' },
    ],
    note: 'Two links invert and cancel: noise erodes attention, which stops the tuning that would reduce noise.',
  },
  {
    id: 'building-on-the-platform',
    title: 'Building on the platform',
    setting: 'An internal platform team is funded in proportion to how many product teams build on it.',
    nodes: [
      { label: 'Teams on the platform', termId: 'adoption' },
      { label: 'Investment in the platform', termId: 'internal-developer-platform' },
      { label: 'Platform quality', termId: 'paved-road' },
    ],
    links: [
      { effect: 'rises', why: 'More teams on it earns the platform more funding.', termId: 'adoption' },
      { effect: 'rises', why: 'Funding pays for the features and fixes teams ask for.', termId: 'internal-developer-platform' },
      { effect: 'rises', why: 'A better supported path draws more teams onto it.', termId: 'paved-road' },
    ],
    levers: [
      { termId: 'self-service-platform', note: 'Self-serve onboarding starts the circle turning without anyone having to sell it.' },
      { termId: 'scaffold', note: 'A generator that produces a working service on the platform makes the first step nearly free.' },
    ],
    note: 'No link inverts. The same circle runs in reverse just as readily, which is why an early exodus is so hard to stop.',
  },
  {
    id: 'spending-reliability',
    title: 'Spending reliability',
    setting: 'A team ships features until its monthly error allowance runs low, then freezes releases to work on reliability.',
    nodes: [
      { label: 'Production errors' },
      { label: 'Error budget burned', termId: 'error-budget' },
      { label: 'Release pace' },
    ],
    links: [
      { effect: 'rises', why: 'Each failed request spends part of the month\'s allowance.', termId: 'sla-slo' },
      { effect: 'falls', why: 'A nearly spent budget triggers a release freeze.', termId: 'error-budget' },
      { effect: 'rises', why: 'Most production errors arrive with changes, so fewer releases means fewer new failures.', termId: 'canary-release' },
    ],
    levers: [
      { termId: 'canary-release', note: 'Smaller, staged releases spend less budget per change, so the circle settles at a faster pace.' },
      { termId: 'feature-flag', note: 'Turning a change off without a deploy shortens how long each failure burns budget.' },
    ],
    note: 'One link inverts, so reliability is held near the agreed level rather than traded away indefinitely.',
  },
  {
    id: 'a-grader-sending-work-back',
    title: 'A grader sending work back',
    setting: 'One model drafts a translation and a second grades it against a written checklist, returning notes until it is accepted.',
    nodes: [
      { label: 'Gap between draft and checklist' },
      { label: 'Notes sent back' },
      { label: 'Revisions made' },
    ],
    links: [
      { effect: 'rises', why: 'A draft further from the checklist draws more notes.', termId: 'model-evaluation-rubric' },
      { effect: 'rises', why: 'Each note asks for a change.', termId: 'evaluator-optimizer' },
      { effect: 'falls', why: 'Revisions that address the notes close part of the gap.', termId: 'llm-as-judge' },
    ],
    levers: [
      { termId: 'step-limit', note: 'Caps the circle for the cases where the gap never closes, which some will not.' },
      { termId: 'model-evaluation-rubric', note: 'Specific criteria are what make each round of notes actually close the gap.' },
    ],
    note: 'One link inverts, so the draft converges on the checklist, provided the notes are specific enough to act on.',
  },
];

export const loopById = new Map(causalLoops.map((loop) => [loop.id, loop]));

/** Every concept a loop names, as a node, a link or a lever. */
export function loopTermIds(loop: CausalLoop): string[] {
  const ids = [
    ...loop.links.map((link) => link.termId),
    ...loop.nodes.flatMap((node) => (node.termId ? [node.termId] : [])),
    ...loop.levers.map((lever) => lever.termId),
    loopKindTermId[kindOf(loop)],
  ];
  return [...new Set(ids)];
}
