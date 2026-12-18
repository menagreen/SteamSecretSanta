# Feature: Delete Exchange (Eliminar Intercambio)

## Objective
Allow the exchange organizer (admin) to permanently delete an exchange they created, closing it permanently and cascading deletion of participants, wishlists, and assignments.

## Problem and Why
Organizers currently have no way to delete an exchange if it was created by mistake, cancelled, or finished and they want to close it permanently.

## Scope & Constraints
- Admin-only action (`exchange.adminId === user.userId`).
- Available in the Admin Panel regardless of whether the draw has been completed.
- Must require two-step inline confirmation in the UI before executing.
- On successful deletion, redirect the organizer to `/` (`router.push("/")` + `router.refresh()`).
- Strict TDD enabled by project `AGENTS.md`; exact runner: `npm test`.
- Engram mirror: pending (Engram MCP unavailable in this session).

## Tasks
- [x] **T1** — Add `DELETE /api/exchanges/[code]` handler in `src/app/api/exchanges/[code]/route.ts` (admin-only, permanent cascade delete). *(Route: delegated direct; trigger: multi-file feature)*
- [x] **T2** — Add `"Eliminar intercambio"` button, two-step confirmation, and redirect to `/` in `src/components/ExchangeClient.tsx`. *(Route: delegated direct; trigger: multi-file feature)*
- [x] **T3** — Verify (`npm test -- --run`, `npx tsc --noEmit`), update task file, and commit on `feat/delete-exchange`. *(Route: inline)*

## Progress
- Added `DELETE /api/exchanges/[code]` handler in `src/app/api/exchanges/[code]/route.ts` (admin-only, permanent delete cascading participants, wishlists, and assignments).
- Added `handleDeleteExchange`, `confirmingDeleteExchange`, and `"Eliminar intercambio"` danger-zone confirmation UI with redirect to `/` in `src/components/ExchangeClient.tsx`.
- Verification: `npm test -- --run` passed (4 files, 34 tests); `npx tsc --noEmit` passed (exit code 0).

## Acceptance Criteria
- Unauthenticated users get 401; non-admin users get 403; missing exchange gets 404.
- `DELETE /api/exchanges/[code]` permanently deletes the exchange (cascading participants, wishlists, and assignments).
- Admin sees `"Eliminar intercambio"` in the Admin Panel with two-step confirmation and is redirected to `/` on success.
- `npm test -- --run` and `npx tsc --noEmit` pass with zero errors.
