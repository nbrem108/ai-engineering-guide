# Field Guide

An interactive trainer for the engineering vocabulary you need when you arrive
from the product side — 277 concepts, eight kinds of drill, and a spaced
repetition schedule so what you learn actually stays learned.

Everything runs in the browser. No account, no server, no network calls.

## What it does

**Today** — the landing view answers "what should I do right now": what is due
for review, which concepts you got wrong while feeling certain, and what you
have never seen. Plus a streak and a daily goal.

**Browse** — the dictionary. Search and filter 277 concepts by category, level,
and FDE track. Each card carries a definition, a real example, why it matters,
how it goes wrong, a step-by-step walkthrough where one helps, and connected
concepts you can click straight through to.

**Drill** — eight genuinely different question types, mixed and shuffled every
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

Every question also asks how sure you were, which is what separates a lucky
guess from real knowledge. For free recall you commit to a confidence before
the answer is revealed. A term's own name is blanked out of any prose shown
about it, so "Box Model" cannot be spotted as the only option mentioning a box.

**Map** — the catalog as territory, two ways. *Around one concept* puts a
concept at the centre with its direct connections on the inner ring and
two-hop concepts on the outer ring; every line drawn is a real link. *Whole
atlas* lays out all 277 concepts at once, clustered by category and coloured
by how well you know each one, so gaps are visible at a glance. Pan and zoom,
route between any two concepts, overlay a learning path, and drill whatever
neighbourhood you are looking at.

**Paths** — five curated routes for when you don't know what to learn next:
Product to engineering, Ship your first AI feature, Debug alongside engineers,
Frontend literacy, Enterprise readiness. Each stage can be drilled on its own.

**Progress** — average mastery, a 12-week activity grid, your weakest
categories and tracks ranked worst-first, and a list of confident misses.
Export or import your progress as JSON.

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

## Design

Plain tool. System font, near-white background, one accent colour, and
sections separated by rules rather than cards.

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
npm run test       # 97 tests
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
