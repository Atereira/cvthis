# job-agent

AI job-search agent: fetches remote jobs daily, scores fit per user with AI, shows a dashboard, tailors a CV on request. Multi-user (owner + a few friends).

**Never** auto-apply to jobs. **Never** scrape LinkedIn.

## Layout
- `backend/`: TypeScript, Node 22+, runs as AWS Lambda later. Postgres on Supabase via Drizzle.
- `frontend/`: web dashboard (later).
- `infra/`: AWS CDK (later).
- `docs/`: private notes, git-ignored. Not part of the project.

## Commands (from `backend/`)
- `npm run typecheck`
- `npm run db:generate -- --name=<what_changed>`: writes a migration (safe, DB untouched). Read the SQL before migrating.
- `npm run db:migrate`: applies migrations to the database.
- `npm run fetch:jobs`: fetches all sources and saves new jobs.

## Database
- Migrations: session pooler (`DATABASE_URL`, port 5432). App code: transaction pooler (`DATABASE_URL_APP`, port 6543, `prepare: false`).
- Never edit an applied migration; add a new one. Triggers/functions go in custom SQL migrations (`--custom`).
- Job dedupe: unique `(source, source_job_id)` + `onConflictDoNothing`, so fetching is idempotent.

## Conventions
1. **Config is validated at startup.** All env vars are read and checked with Zod in `src/env.ts`. Never read `process.env` anywhere else (only exception: `drizzle.config.ts`, which is tooling and needs only `DATABASE_URL`). Error messages name the variable, never print its value.
2. **Tests use saved sample data.** Vitest (`npm test`). Tests live in `backend/tests/`, mirroring `src/` (e.g. `tests/sources/core/clean.test.ts`). Store real API replies as fixture files and test cleaning/adapters against them, with no network.
3. **Structured logs.** Log JSON objects (`{ event, source, saved, skipped }`), not sentences.
4. **Pure logic separate from input/output.** Converting/validating functions (e.g. `toJob`) never fetch or save; fetching and saving live elsewhere.
5. **Every user query is scoped by `userId`** taken from the verified JWT. No query on user data without it.
6. **API handlers use one error wrapper.** Every API Lambda handler is wrapped (e.g. `withErrors(handler)`): it catches anything thrown, logs it as structured JSON, and returns `{ error: "CODE" }` with the right status. Handlers just throw; no try/catch boilerplate in each one. Recover locally only where the code knows how (e.g. keep earlier pages when a later page fails).

Also:
- **Codes, not sentences**, for machine-readable outcomes (skip/stop/error reasons). Codes live in `sources/core/codes.ts`; an optional `detail` carries debug info. User-facing text is translated in the frontend, never hard-coded in the backend.
- **Settings in `config.ts`** (e.g. `sources/config.ts`): base URLs, query params, categories, countries, limits, page caps, timeouts. No magic numbers or URLs in logic files.
- **Folders by feature** (`sources/`, `db/`, `jobs/`): each feature keeps its own types and settings. Inside a feature, the top level holds what changes often (e.g. `sources/`: `index.ts`, `config.ts`, one file per source) and `core/` holds the machinery (pipeline, filters, cleaning, types, codes). `src/utils/helpers.ts` holds only generic helpers that know nothing about the app (e.g. `fetchJson`, `sleep`); settings are passed in by the caller.
- **`type`, not `interface`.**
- **Imports use `.ts` extensions** (Node runs TypeScript directly).
- **Outside data is untrusted**: validate the shape with Zod, clean the content with `sources/core/clean.ts` (plain text, capped lengths, `https:`-only URLs).
- **Job sources are declarative adapters** on one shared pipeline (`sources/core/pipeline.ts`). Each source file calls `defineSource({ fetchPage, schema, filters, toJob, ... })` and is registered in `sources/index.ts`. The pipeline does paging (pause, page cap, keep earlier pages if a later one fails) and runs every job through: Zod schema → filters in order (`sources/core/filters.ts`, each with an ignore code) → `toJob` (clean + convert, or skip with a code). Filter at the API (query params) whenever the API supports it; keep our own filters as a safety net.
- **Minimal comments** in code.
- **Readable over clever, no packed one-liners:**
  - Every `if` / `for` / `else` has braces, with the body on its own line.
  - No `await` inside another call or a loop header: save the result in a named variable first (`const reports = await suggestJobs();` then loop).
  - No one-letter names (`r`, `s`, `t`, `p`): use real words (`report`, `skippedJob`, `table`, `place`).
  - Long ternaries and chains become named steps (`let location = "Worldwide"; if (...) { ... }`). Short ternaries are fine.
