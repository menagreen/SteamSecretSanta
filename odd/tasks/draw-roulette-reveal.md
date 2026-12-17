# Feature: Full-Screen Draw Roulette Reveal & Draw Verification

## Objective
Verify Codex's recent changes and the Secret Santa draw invariants, and add a full-screen roulette reveal animation that plays the first time a participant opens the exchange after the draw to reveal their assigned Secret Santa.

## Problem and Why
When the draw is completed, participants currently see their assigned receiver immediately as a static card. Adding a full-screen roulette animation cycling through all exchange participants before landing on the assigned receiver creates a memorable reveal moment on first view, while preserving one-to-one Secret Santa invariants (everyone gives to one person and receives from one person, with no one left out).

## Scope & Constraints
- Verify existing tests, TypeScript, lint, and draw invariants (`src/lib/draw.ts`, `src/app/api/exchanges/[code]/draw/route.ts`).
- Do not change draw assignment semantics: every confirmed participant gives to exactly one other participant and receives from exactly one other participant.
- Trigger the full-screen roulette automatically only on the player's first view of a completed draw (persisted per exchange/assignment/draw timestamp in `localStorage`), with a skip control and an optional replay button.
- Respect `prefers-reduced-motion` and existing CSS theme tokens (`--bg`, `--surface`, `--forest`, `--crimson`, `--gold`, `--gold-on-dark`, `--reveal-bg`).
- Strict TDD enabled by project `AGENTS.md`; exact runner: `npm test`.
- Engram mirror: pending (Engram MCP unavailable in this session).

## Tasks
- [x] **T1** — Verify Codex's recent changes (`npm test`, `npx tsc --noEmit`, `npm run lint`) and audit draw logic invariants. *(Route: inline)*
- [x] **T2** — Add pure roulette reel & reveal-storage helpers in `src/lib/draw-roulette.ts` with strict TDD unit tests in `src/lib/__tests__/draw-roulette.test.ts`. *(Route: inline; strict TDD, runner `npm test`)*
- [x] **T3** — Build `src/components/DrawRouletteOverlay.tsx` and integrate first-view trigger + replay button in `src/components/ExchangeClient.tsx`. *(Route: delegated direct; trigger: multi-file UI/integration)*
- [x] **T4** — Run full verification (`npm test`, `npx tsc --noEmit`, `npm run lint`), update task progress, and commit work unit(s). *(Route: inline)*

## Progress
- Verified existing Codex changes: `npm test -- --run` (27/27 before new tests), `npx tsc --noEmit` (pass), and `src/lib/draw.ts` + `src/app/api/exchanges/[code]/draw/route.ts` single-cycle derangement (each confirmed participant gives once and receives once, no self-assignments, no participant left out).
- Implemented `src/lib/draw-roulette.ts` and `src/lib/__tests__/draw-roulette.test.ts` with strict TDD (RED -> GREEN, 7/7 tests).
- Implemented `src/components/DrawRouletteOverlay.tsx` and integrated first-view `localStorage` reveal + `"Ver ruleta de nuevo"` replay button in `src/components/ExchangeClient.tsx`.
- Final verification: `npm test -- --run` (4 files, 34/34 tests passed), `npx tsc --noEmit` (pass), `npm run lint` (0 errors, pre-existing warnings only).

## Acceptance Criteria
- Existing 27 tests, TypeScript, and ESLint pass.
- Draw logic guarantees every confirmed participant gives once and receives once, with no self-assignments and no participant left out.
- On first visit after `drawnAt` with `myAssignment`, a full-screen roulette animates across all confirmed participants and lands on the assigned receiver.
- Subsequent reloads do not auto-replay the roulette; users can skip during the spin or replay it manually.
- `prefers-reduced-motion` is respected.
