# AI Engineering Field Guide

An interactive study guide and quiz app for engineering terminology across APIs, hooks, LLMs, RAG, context engineering, evals, observability, deployment, and agentic systems.

## First slice

- Browse terms by category and difficulty.
- Search by title, definition, tags, or examples.
- Study cards with definitions, examples, common pitfalls, and related terms.
- Quiz mode with instant feedback and scoring.
- Content is data-driven in `src/data/terms.ts` so new terminology can be added without touching UI logic.

## Local development

```bash
npm install
npm run dev
```

## Verification

```bash
npm run test
npm run typecheck
npm run build
```

## Product direction

Next useful slices:

1. Add spaced repetition and saved progress.
2. Add scenario quizzes: “What would you use here?” instead of only definitions.
3. Add diagrams for API flows, RAG pipelines, agent loops, context windows, and evaluation harnesses.
4. Add an authoring script to generate new term cards from Markdown.
5. Add GitHub Pages or Vercel deployment.
