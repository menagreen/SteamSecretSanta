# Feature: "No me interesa" & Exchange-Wide Wishlist Exclusions for Sorpréndeme

## Objective
Allow users to dismiss individual "Sorpréndeme" recommendations with "No me interesa" so they are never recommended again, and exclude games already present in any participant's wishlist in the exchange.

## Problem and Why
Currently, "Sorpréndeme" only excludes the current user's own wishlist and has no way to permanently dismiss unwanted recommendations.

## Scope & Constraints
- Persist dismissed `appId`s per user in PostgreSQL via `DismissedRecommendation` (`@@unique([userId, appId])`).
- Exclude all `appId`s from all participants' wishlists in the exchange (while still using only the current user's wishlist + library for taste profiling).
- Add `POST /api/exchanges/[code]/surprise` to record `{ appId }` dismissals.
- Add `"No me interesa"` button on each card in `SurpriseMeSection.tsx`.
- Strict TDD enabled by project `AGENTS.md`; exact runner: `npm test`.
- Engram mirror: pending (Engram MCP unavailable in this session).

## Tasks
- [x] **T1** — Add `excludedAppIds` support in `src/lib/surprise-recommendations.ts` with strict TDD tests in `src/lib/__tests__/surprise-recommendations.test.ts`. *(Route: inline; strict TDD, runner `npm test`)*
- [x] **T2** — Add `DismissedRecommendation` to `prisma/schema.prisma`, run `npx prisma generate`, update `src/lib/steam.ts` and `src/app/api/exchanges/[code]/surprise/route.ts` (`GET` exclusions + `POST` dismiss). *(Route: inline)*
- [x] **T3** — Add `"No me interesa"` action to `src/components/SurpriseMeSection.tsx`. *(Route: inline)*
- [x] **T4** — Verify (`npm test -- --run`, `npx tsc --noEmit`), update task file, and commit on `feat/surprise-dismiss`. *(Route: inline)*

## Progress
- Added `excludedAppIds` to `selectSurpriseRecommendations` with strict TDD (RED -> GREEN, 4/4 tests).
- Added `DismissedRecommendation` model to `prisma/schema.prisma` (`npx prisma generate` succeeded).
- Updated `GET /api/exchanges/[code]/surprise` to exclude all exchange participants' wishlist `appId`s and the user's dismissed `appId`s, and added `POST /api/exchanges/[code]/surprise` to persist dismissals.
- Added `"No me interesa"` button with optimistic removal on `src/components/SurpriseMeSection.tsx`.
- Verification: `npm test -- --run` passed (5 files, 40 tests); `npx tsc --noEmit` passed (exit code 0).

## Acceptance Criteria
- Dismissed games are persisted per user and excluded from subsequent `GET /api/exchanges/[code]/surprise` responses.
- Games in any exchange participant's wishlist are excluded from recommendations.
- Clicking `"No me interesa"` removes the card immediately and persists the dismissal.
- `npm test -- --run` and `npx tsc --noEmit` pass with zero errors.
