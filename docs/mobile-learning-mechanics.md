# Mobile learning mechanics backlog

These are additive product directions for making the Field Guide feel more phone-native, habit-forming, and useful for maintaining AI engineering judgment. They should be built as new learning features alongside the current browse, drill, scan, map, paths, progress, spaced repetition, and teach-back flows.

## Product thesis

Most sessions will happen on a phone. The next experience should not feel like a smaller desktop course. It should feel like a fast decision trainer:

> Swipe through AI engineering decisions. Build production instincts one card at a time.

The retention hook is not a generic streak. It is the feeling that the learner made a sharper engineering decision today and can prove it.

## Backlog links

| Issue | Mechanic | Goal |
| --- | --- | --- |
| [#3](https://github.com/nbrem108/ai-engineering-guide/issues/3) | Mobile swipe deck | Tinder-like card navigation for concepts, myths, tradeoffs, debugging prompts, and shipping decisions. |
| [#4](https://github.com/nbrem108/ai-engineering-guide/issues/4) | Would You Ship It? | Train production-readiness judgment for AI features. |
| [#5](https://github.com/nbrem108/ai-engineering-guide/issues/5) | Trace Swipe | Debug short RAG, agent, tool-call, citation, and eval traces one step at a time. |
| [#6](https://github.com/nbrem108/ai-engineering-guide/issues/6) | Review Deck / knowledge decay | Resurface weak or aging concepts through applied mobile scenarios. |
| [#7](https://github.com/nbrem108/ai-engineering-guide/issues/7) | Boss Fights | Larger scenario challenges that prove multi-concept mastery. |

## 1. Ship Sense mobile swipe deck

A phone-first deck where each card asks the learner to make a small judgment.

Suggested gestures:

- Swipe right: `I know this` or `I would ship it`.
- Swipe left: `Teach me` or `I would not ship it`.
- Swipe up: `Apply it` or `Needs evals / hands-on practice`.
- Swipe down: `Review later`.
- Long press or explicit save button: `Add to toolkit`.

Initial card types:

- **Concept card:** short definition, tiny visual, example, and related concepts.
- **Myth card:** true/false misconception breaker.
- **Tradeoff card:** compare approaches such as RAG vs fine-tuning, top-k vs precision, or small vs large context.
- **Debug card:** identify why a system failed.
- **Would You Ship It card:** judge whether an implementation is production-ready.

Guardrails:

- Keep fallback buttons for accessibility and non-touch devices.
- Keep the current local-first/no-server posture.
- Reuse existing terms, relations, SRS records, and mastery bands where possible.
- Avoid shallow flashcards. Cards should teach decisions and tradeoffs, not only vocabulary.

## 2. Would You Ship It?

A daily decision mode for production readiness.

Example prompt:

> An internal HR policy bot answers from uploaded PDFs. It performs well in demos, but has no citations, no regression eval set, and no refusal behavior when evidence is missing.

Useful answer choices:

- Ship it.
- Do not ship it.
- Needs evals.
- Needs citations / grounding.
- Needs human review.
- Needs cost / latency check.
- Needs security / tenant-boundary review.

Feedback should include:

- recommended decision,
- why,
- missed risks,
- production checklist,
- linked concepts to review.

## 3. Trace Swipe

A debugging game where a learner inspects a short AI workflow trace and marks where the failure happened.

Trace steps can include:

1. user request,
2. routing or planning decision,
3. retrieval or tool call,
4. tool/result payload,
5. model response,
6. eval or observed failure.

Failure labels:

- retrieval missed required evidence,
- retrieved context was correct but generation ignored it,
- citation does not support the claim,
- tool schema was ambiguous,
- agent lacked a stop condition,
- prompt injection was not isolated,
- structured output contract was not enforced,
- eval coverage missed the edge case.

Keep traces short and visual. This should feel like finding the bug, not reading logs.

## 4. Review Deck / knowledge decay

A maintenance loop that resurfaces concepts the learner is likely to forget.

Review prompts should be applied, not generic:

- recall a concept in one sentence,
- apply it to a field problem,
- identify a related failure mode,
- contrast two approaches,
- name what must be verified before shipping.

The tone should be useful rather than guilt-based: rescue concepts from decay.

## 5. Boss Fights

Larger scenario challenges unlocked after related practice.

Seed ideas:

- **RAG Grounding:** fix a support bot making unsupported claims.
- **Agent Loop:** diagnose an agent that repeats tool calls without stopping.
- **Eval Regression:** design an eval set after a prompt change improves demos but breaks edge cases.
- **Structured Output Rescue:** repair an extraction flow with invalid JSON and ambiguous schema.
- **Cost / Latency Cut:** reduce workflow cost without failing quality checks.

Each boss fight should produce useful feedback and a saved learning artifact or summary.

## Suggested implementation order

1. Add the shared card/deck data model for swipe cards and production-decision scenarios.
2. Build a mobile-first swipe deck shell with button fallbacks.
3. Seed 20 cards across Prompting, RAG, Evals, Agents, Structured Outputs, and Production Safety.
4. Add Would You Ship It as the first scenario-heavy card subtype.
5. Connect swipes to local mastery/review metadata.
6. Add Trace Swipe once the card shell and scenario model are proven.
7. Add Review Deck scheduling and Boss Fights as the progression layer.

## Definition of done for first slice

- The learner can start a daily swipe deck on a phone-sized viewport.
- At least 20 real cards exist, no placeholders.
- Every gesture has an accessible button equivalent.
- Swipes produce immediate feedback and update local mastery/review state.
- Existing browse, drill, scan, map, paths, and progress flows still work.
- `npm run test && npm run typecheck && npm run build` passes.
