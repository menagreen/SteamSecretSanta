# Feature: Cancel Draw (Cancelar Sorteo)

## Objective
Allow the exchange organizer (admin) to cancel an already-completed Secret Santa draw, deleting existing assignments and reopening registration so participants can adjust or re-draw.

## Problem and Why
Once a draw is completed (`drawnAt` is set and `registrationOpen` is `false`), there is currently no way to undo it if someone needs to join, leave, or re-run the draw.

## Scope & Constraints
- Admin-only action (`exchange.adminId === user.userId`).
- Only valid when `exchange.drawnAt` is not null (409 otherwise).
- Must execute atomically in `prisma.$transaction`: reset `drawnAt: null`, set `registrationOpen: true`, and delete all `Assignment` records for `exchange.id`.
- UI must require two-step confirmation in the Admin Panel before canceling.
- Strict TDD enabled by project `AGENTS.md`; exact runner: `npm test`.
- Engram mirror: pending (Engram MCP unavailable in this session).

## Tasks
- [x] **T1** — Add `DELETE /api/exchanges/[code]/draw` handler to atomically cancel a completed draw and reopen registration. *(Route: delegated direct; trigger: multi-file feature)*
- [x] **T2** — Add `"Cancelar sorteo"` button and two-step confirmation in the Admin Panel of `src/components/ExchangeClient.tsx`. *(Route: delegated direct; trigger: multi-file feature)*
- [x] **T3** — Verify (`npm test -- --run`, `npx tsc --noEmit`, `npm run lint`), update task file, and commit on `feat/cancel-draw`. *(Route: inline)*

## Progress
- Added `DELETE` handler in `src/app/api/exchanges/[code]/draw/route.ts` with atomic `prisma.$transaction` clearing `drawnAt`, setting `registrationOpen: true`, and deleting `Assignment` rows.
- Added `handleCancelDraw`, `confirmingCancelDraw`, and `"Cancelar sorteo"` UI with two-step confirmation in `src/components/ExchangeClient.tsx`.
- Verification: `npm test -- --run` passed (4 files, 34 tests); `npx tsc --noEmit` passed (exit code 0).

## Acceptance Criteria
- Unauthenticated users get 401; non-admin users get 403; missing exchange gets 404; undrawn exchange gets 409.
- Canceling a draw deletes all `Assignment` rows for that exchange, sets `drawnAt = null`, and sets `registrationOpen = true`.
- Admin sees a `"Cancelar sorteo"` button post-draw with confirmation, and after confirming, the exchange returns to pre-draw state.
- `npm test -- --run`, `npx tsc --noEmit`, and `npm run lint` pass with zero errors.
