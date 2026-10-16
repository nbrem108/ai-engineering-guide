# Field Guide

An interactive trainer for the engineering vocabulary you need when you arrive
from the product side — 463 concepts, twelve kinds of drill, 352 typed links
between them, and a spaced repetition schedule so what you learn actually
stays learned.

Everything runs in the browser. No account, no server, no network calls. That
holds for the parts that read your own material and record your voice too:
nothing you paste or say leaves the tab.

## What it does

Everything lives under four sections — **Library** (Concepts, Paths, Map,
Scan), **Today** (Overview, Daily deck), **Practice** (Drill, Screens, Loops)
and **Progress** (Mastery, Role readiness). The app opens on the Library.
Switching sections returns you to whichever view you last had open there.

**Library** — the reference, and where the app opens. Search every concept by
name or by the situation it describes, narrow by subject, level or track, and
open any concept as a full page: definition, the situation it shows up in, an
example, why it matters, how it goes wrong, a step-by-step walkthrough where one
helps, and connected concepts you can click straight through to. Previous and
next (or the arrow keys, or a swipe on a phone) step through the list you came
from.

**Today** — the daily review: a goal ring, the daily deck as the one main
action, and cards for confident misses, what is due, a path to continue, a loop
to trace and a mastery grid of every concept.

**Drill** — twelve genuinely different question types, mixed and shuffled every
session:

| Type | What it asks |
| --- | --- |
| Definition | Read a definition, name the concept |
| Reverse | Given the concept, pick the definition that matches |
| In the wild | A concrete snippet of real usage — name what you're looking at |
| Failure mode | Given a concept, identify how teams get it wrong |
| Field call | A customer-language situation — translate it to the concept |
| Odd one out | Three concepts share a category; find the outlier |
| Sequence | Put the steps of a real pipeline back in order |
| Free recall | No options. Explain it yourself, then grade yourself |
| Spot the false claim | Four statements about one concept. Three true. Find the fourth |
| Translate | Given the engineering definition, pick the customer-language version |
| Relationship | Two concepts and a link. Say what one does to the other |
| Order of magnitude | Rank four things by latency, cost or blast radius |

The first eight all do the same thing underneath — match one field of a term to
its title. The last four do not, which is the point of them. Spot the false
claim trains catching a plausible-but-wrong statement. Relationship questions
test the edges rather than the nodes, because "idempotency is what makes
retrying safe" is where understanding actually lives. Order of magnitude cannot
be memorised at all: it asks whether you know how big things are.

Every question also asks how sure you were, which is what separates a lucky
guess from real knowledge. For free recall you commit to a confidence before
the answer is revealed. A term's own name is blanked out of any prose shown
about it, so "Box Model" cannot be spotted as the only option mentioning a box.

**Daily deck** — a phone-first way through the same catalog, under Today. Swipe right for "I know
this", left for "teach me", up for "needs practice", down to skip; every gesture
has a button doing the identical thing, because the buttons are the control and
the gesture is only the shortcut.

Half the deck asks for a judgement rather than a definition, which is the point
of it: a myth to call true or false, two defensible approaches to choose
between, a production symptom to diagnose, or an implementation to accept or
refuse. Those grade like any other answer and move every concept they touch. A
concept card is self-reported instead — and reveals its answer the moment you
claim to know it, so an over-confident swipe can be taken back. Skipping records
nothing at all.

Three decks: the daily mix, decisions only, and a rescue deck of concepts you
answered right at least once and have not seen since they came due.

**Screens** — eight mock interfaces with their parts numbered, and a bank of
names to place on them. Knowing the definition of a popover and picking one out
of a screen sitting beside a dropdown are different abilities, and only the
second is any use in a design review. One screen is built specifically to
separate the four things that float — tooltip, popover, dropdown, menu — from
each other and from an ordinary input.

The screens are authored geometry rather than pictures: boxes in a fixed
coordinate space, drawn as SVG from the same design tokens as the rest of the
app, so they are legible in every theme and correct in dark mode with no second
asset. Nothing here is a separate score. Every part you name updates that
concept's review schedule exactly as a drill answer would, and the count beside
each screen is read back out of those same records — so it tells you whether you
could name the parts *today*, not whether you once did.

**Scan** — paste something you are actually working on: a pull request
description, a ticket, an incident write-up, a stack trace, a job posting. The
app finds the catalog concepts inside it and offers to drill them, so a session
can be about the thing on your screen this afternoon instead of a generic
curriculum. Matching is local string work — no network call, nothing uploaded.
Words that are both concept names and ordinary engineering prose land in a
separate list you opt into: the scan proposes, you decide.

**Map** — the catalog as territory, two ways. *Around one concept* puts a
concept at the centre with its direct connections on the inner ring and
two-hop concepts on the outer ring; every line drawn is a real link. *Whole
atlas* lays out all 463 concepts at once, clustered by category and coloured
by how well you know each one, so gaps are visible at a glance. Pan and zoom,
route between any two concepts, overlay a learning path, and drill whatever
neighbourhood you are looking at.

**Paths** — eight curated routes for when you don't know what to learn next:
Product to engineering, Ship your first AI feature, Debug alongside engineers,
Frontend literacy, Enterprise readiness, Run an LLM feature in production,
Operate a service fleet, Speak design. Each stage can be drilled on its own.

Above them sit *routes out of your own gaps*, built from your record rather than
an author's plan: the shortest way through the concept graph from something you
already hold to something you keep missing. Every step is a link the catalog
actually claims.

**Readiness** — "how ready am I for this role?", answered from your own review
record rather than a self-assessment. Four success profiles (AI Product
Builder, Forward Deployed Engineer, Harness Engineer, AI Engineer) are each
broken into competency areas over real catalog concepts, so readiness is
something you demonstrate by answering questions rather than something you
claim. It is built to refuse to flatter: a concept you have never been asked
about counts as zero rather than being dropped from the average, every area
counts the same regardless of size, and the verdict is capped by your *weakest*
area — being strong in six of seven is not readiness for a role judged on all
seven. The reasons the verdict is not higher are shown as sentences, not
averaged out of sight. From there you can take the whole check as a drill, drill
one area, or go straight at the concepts you got wrong while certain.

**Progress** — average mastery, a 12-week activity grid, your weakest
categories and tracks ranked worst-first, and a list of confident misses.
Export or import your progress as JSON.

It also reports **calibration**: how often each stated confidence level turns
out to be right, with a Brier score. Knowing a concept and knowing whether you
know it are different skills, and the second one decides whether you speak up in
a real conversation. The claim and the outcome sit on one track so the gap is a
shape rather than a subtraction, and overconfidence is called out first because
it is the failure that costs you in the field.

## Product backlog

The next product direction is captured in [`docs/mobile-learning-mechanics.md`](docs/mobile-learning-mechanics.md): additive mobile-first learning mechanics for swipe decks, production-readiness decisions, trace debugging, knowledge decay review, and boss fights.

## How review scheduling works

SM-2 spaced repetition, graded on correctness *and* stated confidence:

| Outcome | Effect |
| --- | --- |
| Correct, certain | Longest interval — you know it |
| Correct, unsure | Short interval — probably a lucky guess |
| Wrong, unsure | An ordinary gap; back tomorrow |
| **Wrong, certain** | **Interval resets to zero and it is flagged as a misconception** |

That last row is the point. A confident wrong answer is more dangerous than an
admitted gap, and the app treats it that way — those concepts get their own
queue on Today and their own panel on Progress.

Drill selection is weighted by how weak you are on each concept, so practice
concentrates where it helps without ever making a concept unreachable.

## Two things that need no server

**Challenge codes.** The drill builder is seeded and deterministic, so a seed
*is* a drill. `FG1-3K9Z-DFLK-0-A` reproduces the same questions in the same
order in anyone's browser, with no account and nothing to sync. Selection is
normally weighted by your review history, so a challenge switches that off —
otherwise the code would mean something different in every browser.

**Teach-back.** On a free recall question you can record yourself explaining the
concept. Nothing is transcribed, scored or uploaded. The next time that concept
comes round, you hear what you actually said last time next to what the
definition actually says — a harsher referee than grading yourself, and it needs
no model to work. Clips live in IndexedDB, capped at two per concept, and
Progress tells you how many are on disk with a button to delete them.

## Design

**Night Shift**: one dark theme, defined entirely by tokens in `src/styles.css`.
Lime is the one thing to press, sky is selection and information, and coral
means a confident miss.

- **No web fonts.** The system stack renders offline and makes no network
  request.
- **Colour means something.** Red is reserved for a wrong answer and, in
  particular, a confident miss. The five mastery colours are the same
  everywhere mastery appears: list markers, path chips, and map nodes.
- **Prose is capped at 70 characters** so long definitions stay readable.
- Large screens gain a second column of answer options and a wider reading
  pane rather than stretched whitespace.

Four named themes (brutalist, paper, manual, terminal) live as token blocks
in `src/styles.css` and are picked from the header. Every theme uses fonts
that ship with the operating system; nothing is downloaded. Dark mode for
`manual` is a token override, not a second stylesheet.

## Local development

```bash
npm install
npm run dev
```

## Verification

```bash
npm run test       # 228 tests
npm run typecheck
npm run build
```

## Adding content

Concepts live in `src/data/catalog/`, split by domain so no single file is
unmanageable:

| File | Holds |
| --- | --- |
| `foundations.ts` | Coding fundamentals, APIs, architecture |
| `essentials.ts` | The concepts everything else assumes you know |
| `frontend.ts` | Frontend, CSS, TypeScript |
| `backend.ts` | Backend, databases, security, testing |
| `microservices.ts` | Service infrastructure |
| `ai.ts` | LLMs, RAG, agents, evals, deployment |
| `practice.ts` | FDE delivery practice |

Add a `Term` to any of them and it flows into search, drills, the graph, and
progress automatically. `npm run test` enforces the invariants that keep the
app honest: unique ids and titles, no `related` pointing at a concept that
does not exist, every concept linked to at least three others so the map has
somewhere to go, and every field the drill engine depends on actually present.

Two optional fields unlock extra drill types:

- `scenario` — a situation in customer language. Enables **Field call**.
- `visual` — an ordered walkthrough with 3+ steps. Renders on the card and
  enables **Sequence**.

Curated routes live in `src/data/paths.ts`.

## Architecture

```
src/data/       types, per-domain catalogs, curated paths
src/lib/        rng, quiz, srs, storage, graph, atlas, progress: all pure, all tested
src/hooks/      useStudy: the single owner of persisted state
src/components/ one file per view
```

The engine layer has no React in it and no I/O, which is why it can be tested
directly against the real catalog rather than against fixtures.
