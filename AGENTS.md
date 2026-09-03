# Field guide — agent notes

## What this is

A browser-only spaced-repetition trainer over an engineering concept catalog.
Content-driven: `src/data/catalog/*.ts` is the source, everything else derives
from it.

## Non-negotiables

These exist because earlier versions broke them, and each has a test that fails
loudly if it happens again.

1. **No unseeded randomness, and no deterministic drills.** All random choices
   go through `src/lib/rng.ts` with an explicit seed. A drill must vary between
   sessions, reach deep into the catalog, and never park the correct answer in a
   predictable slot.
2. **A generator that cannot honestly build a question returns nothing.** Never
   fall back to a different term set while keeping a prompt template — that is
   how `Field scenario: undefined` used to reach the screen. `canBuild` is the
   gate; add to it when adding a mode.
3. **Every `related` id must resolve to a real term.** The concept map and the
   Browse card both navigate on it. Dangling references are a test failure, not
   a cosmetic issue.
4. **Progress must survive a refresh, and must degrade rather than throw when
   storage is unavailable** (private mode, blocked cookies).
5. **Confidence is part of the grade.** Wrong-while-certain is scheduled and
   surfaced differently from wrong-while-unsure. Do not collapse them.

## Layout

| Path | Role |
| --- | --- |
| `src/data/types.ts` | `Term`, `LearningPath`, and friends |
| `src/data/catalog/*.ts` | The concepts, split by domain |
| `src/data/terms.ts` | Combines catalogs, derives indexes |
| `src/data/paths.ts` | Curated learning routes |
| `src/lib/*` | Pure engine: rng, quiz, srs, storage, graph, progress |
| `src/hooks/useStudy.ts` | Sole owner of persisted state |
| `src/components/*` | One file per view |

Keep `src/lib` free of React and of I/O beyond `localStorage` in `storage.ts`.
That is what lets the tests run against the real catalog.

## Adding content

Add a `Term` to the catalog file matching its domain. Required fields are
enforced by `src/data/terms.test.ts`. Optional `scenario` and `visual` unlock
the Field call and Sequence drill types respectively — only add them when you
have written real content, never a placeholder.

## Adding a drill type

1. Extend `QuizMode` and `quizModeCopy` in `src/lib/quiz.ts`.
2. Add its case to `canBuild` — be strict about what the term must carry.
3. Add its case to `buildForMode`.
4. Render it in `src/components/DrillView.tsx`.
5. The "supports every declared mode" and mode-balance tests will pick it up
   automatically; make sure both still pass.

## Design conventions

The theme is a field manual, defined entirely by tokens at the top of
`src/styles.css`. If you are adding UI:

- Prose uses `--serif`. Labels, numerals, and controls use `--mono`. There is
  no third family and no web font — keep it that way, the app works offline.
- Separate things with a hairline in `--rule`, not a shadow. There are no
  `box-shadow` drop shadows in the sheet; the one use of `box-shadow` is an
  inset marker bar on selected rows.
- Cap prose containers at `--measure` (68ch).
- `--attention` (vermillion) means exactly one thing: a confident miss. Do not
  reuse it for general emphasis. `--bad` is for a wrong answer.
- The five `--band-*` colours are the shared mastery key. Any new surface that
  shows mastery must use them rather than inventing its own scale.
- Both themes must be checked. Dark mode is a token override block, so a
  hardcoded colour anywhere in a rule is a bug.

## Scope

No auth, database, or backend service. Progress is local and exportable; keep
it that way unless sync becomes a real requirement.

## Verification gate

```bash
npm run test && npm run typecheck && npm run build
```
