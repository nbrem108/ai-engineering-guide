# AI Engineering Field Guide agent notes

- Keep the app content-driven: add/edit terms in `src/data/terms.ts` first.
- Preserve fast study flow: search, category filters, and quiz should stay usable on mobile and desktop.
- Do not add auth, database, or runtime services until saved progress or collaboration requires it.
- Verification gate before PRs: `npm run test && npm run typecheck && npm run build`.
