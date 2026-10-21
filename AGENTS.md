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
3. **Every `related` id must resolve to a real term, and every term needs at
   least three links.** The concept map and the Browse card both navigate on
   it. Dangling references and thin nodes are test failures, not cosmetic
   issues: a two-link concept is a dead end on the map.
4. **Progress must survive a refresh, and must degrade rather than throw when
   storage is unavailable** (private mode, blocked cookies).
6. **A question never contains its own answer.** Prose shown for a term has
   that term's name blanked out (`hideTitle` in `quiz.ts`); a test scans every
   mode for leaks. Do not bypass it when adding a mode.
7. **A set of statements about one term is never blanked.** `hideTitle` is
   right for a single prompt and wrong for a list: if only the true statements
   carry `____`, the blank *is* the answer. Statement-set modes (`false-claim`,
   `translate`) use `plainProse`, which only accepts prose that never needed
   blanking, and `canBuild` refuses the term otherwise.
8. **One verb per concept pair, in one direction.** A pair typed twice in
   `data/relations.ts` makes the relationship question unanswerable, because
   two options are right and only one is scored. A test fails on it.
5. **Confidence is part of the grade.** Wrong-while-certain is scheduled and
   surfaced differently from wrong-while-unsure. Do not collapse them.

## Layout

| Path | Role |
| --- | --- |
| `src/data/types.ts` | `Term`, `LearningPath`, and friends |
| `src/data/catalog/*.ts` | The concepts, split by domain |
| `src/data/terms.ts` | Combines catalogs, derives indexes |
| `src/data/paths.ts` | Curated learning routes |
| `src/data/profiles.ts` | Role success profiles: competency areas over catalog terms |
| `src/data/relations.ts` | Typed edges: what one concept does to another |
| `src/data/rankings.ts` | Authored ordered sets for the `ranking` drill |
| `src/data/screens.ts` | Mock screen geometry for the Screens section |
| `src/data/cards.ts` | Authored judgement cards for the swipe deck |
| `src/data/loops.ts` | Authored causal loops for the Loops section |
| `src/lib/*` | Pure engine: rng, quiz, srs, graph, atlas, progress, calibration, scan, gaps, challenge, readiness, labelling, deck, loops, library |
| `src/lib/storage.ts` | localStorage persistence — one of two I/O modules |
| `src/lib/recordings.ts` | IndexedDB for teach-back audio — the other |
| `src/hooks/useStudy.ts` | Sole owner of persisted state |
| `src/components/*` | One file per view |

Keep `src/lib` free of React, and free of I/O outside the two modules that own
it: `storage.ts` (localStorage) and `recordings.ts` (IndexedDB, because audio is
far too large for localStorage). Both degrade to a no-op rather than throwing
when their store is unavailable, and both keep their decision-making in pure
functions — `prune` in `recordings.ts` is tested without a database. That is
what lets the tests run against the real catalog.

## Adding content

Add a `Term` to the catalog file matching its domain. Required fields are
enforced by `src/data/terms.test.ts`. Optional `scenario` and `visual` unlock
the Field call and Sequence drill types respectively — only add them when you
have written real content, never a placeholder.

Typed edges and ranking sets are authored separately, in `data/relations.ts`
and `data/rankings.ts`, and are additive: an untyped `related` link stays valid
everywhere, and a term with no ranking set simply never draws that mode. Both
are hand-written rather than inferred, because adjacency does not tell you which
way a verb points and no catalog field tells you how big things are.

`amplifies` and `dampens` are the feedback verbs, and they are claims about
*quantities*: as one level rises, the other rises or falls. Use them only
between things that have a level (utilization, queueing delay, retry volume),
never as a stronger `enables` or a softer `prevents`. They are rendered as
co-movement on purpose, so a capability edge offered them as distractors reads
as plainly wrong rather than arguably right.

When a category is mostly *named things* rather than mechanisms — `UI Patterns
& Design` is the case — check `lib/scan.ts` as well. Short common words like
panel, menu, badge and drawer are correctly demoted to `possible` by the length
rule, but an unmistakable one under eight characters (`tooltip`, `popover`)
needs adding to `DISTINCTIVE` or it matches weakly forever.

The classic design patterns are named after ordinary words (strategy, factory,
builder, adapter, observer), and a bare title would make Scan flag every
sentence that uses them. Their titles carry "Pattern" for that reason, so the
alias is the phrase people write when they mean the pattern.

**A curated alias can be invalidated by a new term.** `blast radius` was
curated onto `partial-failure`; the day a `blast-radius` term was added, two
concepts claimed the key, the ambiguity rule dropped it, and the phrase
silently matched nothing at all. A test now enumerates `CURATED` and fails if
any entry has stopped resolving — check it after adding a term whose name is a
phrase somebody already writes.

**A category has to carry a whole drill on its own.** The Drill view filters by
category, so a thin one degenerates into the same definition question every
session — which is what "LLMs & Prompting" did while it held nine terms, no
`visual`, and no ranking set. Two tests in `lib/quiz.test.ts` enforce the floor:
every category must be able to build, and actually draw, all ten modes that do
not structurally require a second category. Adding a category, or a term to a
thin one, means adding the `visual` and the ranking set that go with it.
(`odd-one-out` and `false-claim` are the two exempt modes: both need a term from
a *different* category, so neither can be built inside a single-category
filter. That is a genuine hole in a filtered drill, not a content gap.)

## Role readiness

`data/profiles.ts` describes what a role is judged on, as competency areas over
real catalog terms; `lib/readiness.ts` scores those areas from the same review
records everything else uses. There is no separate quiz score to keep, which is
the point — readiness cannot be claimed without having answered questions.

Three decisions carry the honesty of the number, and each has a test in
`lib/readiness.test.ts`. Do not "fix" any of them into a friendlier score:

- **An unreviewed term counts as zero, not as absent.** Averaging only what the
  learner has studied would report 90% readiness to somebody who answered four
  questions. `coverage` is reported next to the score so a low number can be
  read as *untested* rather than *wrong*.
- **The verdict is capped by the weakest area, not lifted by the average.** A
  role is a set of things you must be able to do; an average is precisely the
  statistic that hides a hole in one of them. The cap is `developing` rather
  than `early`, because telling somebody with six solid areas that they are
  "early" is its own kind of dishonesty.
- **Every applicable reason is reported, not just the binding one.** `limits`
  collects a sentence per cap. Recording only the lowest would hide a real
  problem behind a worse one, and both have to be fixed.

Areas count equally whatever their size, and no term appears twice inside one
profile — an area's score has to mean something on its own for the weakest-area
verdict to be readable. `profiles.test.ts` enforces both, plus that every area
can actually build a drill: an area that cannot produce questions is a score
nobody could ever move.

A profile's `basis` says whether it was transcribed from a supplied role
document or assembled from how those documents describe a neighbouring role.
The UI shows the difference. Do not quietly promote an inferred profile.

## Scanning pasted text

`src/lib/scan.ts` matches the catalog against material the learner brings.
Two rules carry the quality, and both have tests:

- **Longest match wins and consumes its span.** Otherwise "dead letter queue"
  also registers as "queue" and the generic concept buries the specific one the
  text is about.
- **An alias two concepts both claim is dropped.** A hit the learner cannot
  trust is worse than a concept the scan missed. Words that are both concept
  names and ordinary engineering prose (`AMBIENT`) match as `possible` rather
  than `strong`, and the UI leaves those unchecked.

Adding to `CURATED` means asserting that a surface form really does mean that
concept. A wrong entry there is a wrong concept in somebody's drill.

## Challenge codes

`src/lib/challenge.ts` encodes a drill as a short string. Growing the catalog
must never change what an existing code means, so modes carry a stable
per-mode character (`quizModeToken`) rather than a bitmask over an array whose
order is free to change, and a category is stored as a hash of its name rather
than an index into a derived list. Bump `CHALLENGE_PREFIX` if that ever stops
being true. Challenge drills are built without `records`, since weighting by one
learner's history is exactly what would stop a code meaning the same thing
elsewhere.

## The map

`src/lib/atlas.ts` is the only place `d3-force` is used, and only for layout:
rendering stays in plain SVG so it follows the design tokens. The simulation
is synchronous, seeded through `rng.ts`, and runs a fixed tick count, so the
layout is deterministic and `atlas.test.ts` can assert on it. Do not add
d3-selection, d3-zoom, or a graph framework; pan and zoom are a viewBox
transform in `AtlasMap.tsx`.

## Adding a drill type

1. Extend `QuizMode` and `quizModeCopy` in `src/lib/quiz.ts`.
2. Add its case to `canBuild` — be strict about what the term must carry.
3. Add its case to `buildForMode`.
4. Give it a stable character in `quizModeToken`; never reuse one.
5. Render it in `src/components/DrillView.tsx`.
6. The "supports every declared mode" and mode-balance tests will pick it up
   automatically; make sure both still pass.
7. If it cannot be built inside a single-category drill, add it to
   `structurallyExempt` in `quiz.test.ts` **and** write a test proving it works
   in the category it does belong to. The exemption list is a claim that needs
   an argument, not a place to put a mode that is merely short of content.

**A drill question grades exactly one concept.** That is what lets `isCorrect`,
the score, the verdict and the schedule all agree. Screen labelling was briefly
a thirteenth mode and had to grade six at once; that is why it is a section
instead. If a new idea needs to move several records per answer, it probably
wants its own view too.

## The swipe deck

`data/cards.ts` holds the authored judgement cards; `lib/deck.ts` builds and
grades a deck; `DeckView.tsx` owns the gestures. Concept cards are derived from
`Term` and need no authoring, which is what gives the deck the whole catalog to
draw on.

Three rules, each with a test:

- **A skip records nothing.** `gradeOf('later')` returns null on purpose. If it
  wrote a record, mastery could be built by flicking through a deck without
  reading anything.
- **A self-report is not a demonstration.** "I know this" grades at medium
  confidence, never high, and the answer is revealed the instant it is claimed
  so an over-confident swipe can be taken back — the same contract free recall
  runs on. A judgement card is picked from options, so that one grades at full
  confidence in both directions.
- **Admitting ignorance is not a confident miss.** "Teach me" grades low, so it
  does not attract the punishment the scheduler reserves for wrong-while-certain.

A judgement card moves every concept it names. That is why the deck is a
section and not a drill mode — see the note under "Adding a drill type".

**The buttons are the control; the gesture is the shortcut.** Every swipe has a
button doing the identical thing, and dragging must never be the only route.
Watch for `setPointerCapture`: capturing the pointer on the card steals events
from everything inside it, which silently killed every fallback button until
the drag was gated on the target not being one. `touch-action: none` belongs
only on the draggable card, or a taller card cannot be scrolled on a phone.

## Mock screens

The Screens section, not a drill mode. `lib/labelling.ts` builds and grades a
puzzle; `ScreensView.tsx` owns the interaction. A screen grades every one of its
parts separately — naming a popover as a dropdown has to move both records — and
the standing shown against each screen is read back out of those same records
rather than from a "solved" flag, so it says whether you could name the parts
today rather than whether you once could.

`data/screens.ts` is authored geometry, not artwork: boxes in a fixed 320 x 200
space, each tagged with the concept it *is*. `ScreenFigure.tsx` draws them from
design tokens in three passes — shapes largest-first so a container never
paints over its contents, then every label so no surface can cover text, then
the markers on top. A single pass loses things; a dialog used to swallow the
help line printed inside it.

A numbered marker on the figure and the numbered slot beside it are one thing
in two places, so they are drawn to match: `.slotMarker` deliberately mirrors
the SVG marker's shape and state colours, and pointing at either end highlights
the other. Without that a placed name is a number with nothing to attach it to
— which is exactly how the first version read.

**Illustrative data is invented, never borrowed.** A settings screen once
shipped showing the author's own email address and their employer's name,
because those were the values in front of whoever wrote the card. Names,
companies and addresses in any authored content have to be obviously fictional,
and addresses use the `example.com` domain reserved for exactly this.
`content.test.ts` scans every authored string in the catalog, cards, screens,
loops, rankings, paths and profiles for an address or link outside those reserved
domains. The fictional-name half is a judgement no test can make — make it
anyway.

Two content rules have tests. A region's drawn text never contains its own
concept's name — the `hideTitle` rule applied to pixels, since a dropdown
labelled "Dropdown" is an answer key. And no concept appears twice on one
screen, or the puzzle cannot be graded.

## Causal loops

The Loops section, not a drill mode, for the same reason as Screens: one
attempt grades several concepts. `data/loops.ts` holds authored circles of
quantities; `lib/loops.ts` builds and grades them; `LoopsView.tsx` owns the
interaction and `LoopFigure.tsx` draws the circle.

The learner traces each link (as this rises, does the next rise or fall?) and
then classifies the whole circle. Each link grades the concept it names, and
the classification grades `reinforcing-loop` or `balancing-loop`. A concept on
two links is right only if both are. Four rules, each with a test:

- **The kind is derived, never authored.** An even number of falling links is
  reinforcing and an odd number is balancing, computed by `kindOf`. A hand-typed
  kind could disagree with its own links.
- **Nothing shown before committing gives the kind away.** Titles, settings and
  node labels are scanned for words like "spiral" or "self-correcting". Node
  labels are quantities, never directions.
- **Reinforcing loops with falling links have to exist.** Without them,
  "any fall means balancing" scores perfectly without counting anything.
- **A loop agrees with the typed edges.** Where both ends of a link are
  concepts joined by `amplifies` or `dampens`, the link's direction must match.

Where tracing starts on the circle is seeded per attempt, so a retry is not a
memorised sequence of answers.

## Navigation

Four sections — Library, Today, Practice, Progress — each holding one or more
views, declared in `App.tsx`. The order is the order of purpose: this is first
a place to look things up and read them properly, so the app opens on the
Library. Today is the daily review, which is why the swipe deck lives there
rather than among the tests. Practice is the deeper self-testing. Ten flat items wrapped to two rows on a phone and
spent a tenth of the screen saying where you could go; the group names also
carry meaning the flat list did not, because practising, looking something up
and seeing where you stand are different intentions.

Two rules worth keeping. A section with a single view renders no second row, so
Today is not given a sub-nav of one. And switching sections returns you to
whichever view you last had open there — `lastInSection` in `App.tsx` — because
a section is a place, not a menu.

**The Library is two states, never both.** The list is for finding (search
first, then subject chips, with each definition's first lines showing). Opening
a concept replaces the list with the whole concept on one page, and previous /
next step through the list it was opened from (`positionIn` in
`lib/library.ts`). Back returns to the list where you left it. `openTerm` in
`App.tsx` opens that page from anywhere in the app. A split list-and-pane layout
was tried first and failed on both sizes: on a desktop the pane scrolled
separately, and on a phone the concept sat below the whole list.

Adding a view means putting it in a section. If it does not fit one, that is
worth a conversation before it becomes a fifth.

## How long a screen should be

Some views are meant to scroll: Browse is a catalog, Mastery is a report. A
view that asks you to *do* something is not, and the Drill was the offender —
it rendered all ten questions in one column, eight and a half phone screens
deep. It now shows one at a time with a stepper and a review at the end, the
same shape the Deck already had.

Rough budget, measured at 390x844: anything the learner acts on should fit in
one or two screenfuls, and a report can run to five. If a new view drifts past
that, the fix is usually pagination rather than smaller type.

## Design conventions

The look is **Night Shift**: dark, focused, and built to make momentum visible.
It replaced a plain light tool with four colour themes, which tested as
"boring enough that I don't want to be on this page", even though the learning
underneath was good. The whole look is defined by tokens at the top of
`src/styles.css`; component rules read tokens and never name a colour. If you
are adding UI:

- **One theme, no picker.** The four earlier themes and the theme selector were
  removed on purpose. A second theme would be a new token block, and it needs a
  reason beyond variety.
- Fonts are system stacks only: `--font` for text, `--mono` for numbers that
  matter (counts, scores, streaks, progress). No web fonts and no `@font-face`;
  the app works offline.
- Three surface planes, no shadows. The page is `--bg`; a card resting on it
  (a Today card, the question card, a sidebar) is `--surface-1` with
  `--radius-lg`; a block inside a card (a term tile, an option) is
  `--surface-2`. Depth comes from tone, never from `box-shadow`.
- **One thing to press per view.** `--accent` (lime) is the primary action and
  forward progress: the main button, a filled goal ring, a finished stage. A
  view with two lime buttons has not decided what it wants. Secondary actions
  are outlined pills.
- `--info` (sky) is information and selection: the current step, the chosen
  option before it is graded, the active sub-view. It is never an action.
- `--attention` (coral) means exactly one thing: a confident miss. `--bad` is a
  wrong answer. Do not reuse either for emphasis.
- `--accent-text` is lime at text contrast, for links and accent-coloured text.
- The five `--band-*` colours are the shared mastery key. Any new surface that
  shows mastery must use them rather than inventing its own scale.
- Today leads with one card that says where to start and how far today has
  got (the goal ring), with the daily deck as its one primary action, then
  smaller cards in order of value: confident misses, due, a path to continue, a
  loop to trace, mastery, never studied.
- Navigation is a pill bar in the header on a wide screen and a tab bar along
  the bottom on a phone (620px and below). Anything fixed to the bottom of the
  screen has to leave room for it.
- Settings a learner chooses once (question types, drill length) fold away
  behind a button, so they never sit between the learner and the question.
- Once an answer is locked in, a one-line verdict says how it graded,
  confidence included (`answerVerdict` in `quiz.ts`), and a run of right
  answers is counted (`currentRun`). On a phone the verdict and Next slide up as
  a sheet above the tab bar, so the way forward is under the thumb even when the
  question card is taller than the screen.
- A view that pairs a list with a puzzle (Screens, Loops) puts the puzzle first
  on a narrow screen, with a picker above it; the list moves below.
- Cap prose containers at `--measure` (70ch). Touch targets are at least 40px.

## Scope

No auth, database, or backend service. Progress is local and exportable; keep
it that way unless sync becomes a real requirement.

## Verification gate

```bash
npm run test && npm run typecheck && npm run build
```
