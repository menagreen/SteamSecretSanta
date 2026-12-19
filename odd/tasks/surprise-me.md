# Feature: "Sorpréndeme" Personalized Game Recommendations

## Objective
Add a "Sorpréndeme" section where logged-in participants can discover popular, well-rated Steam games within the exchange budget, tailored to their Steam library and wishlist, with a direct link to open each game on Steam to add to their wishlist and a quick sync action.

## Problem and Why
Participants often want inspiration for games to add to their Steam wishlist that fit the exchange budget and match their tastes. Steam OpenID 2.0 does not grant write permissions to add items directly to a user's Steam wishlist via API, so opening the Steam store page directly paired with one-click wishlist sync provides the smoothest supported workflow.

## Scope & Constraints
- Read user's owned games via `IPlayerService/GetOwnedGames/v1` when `STEAM_API_KEY` is configured and profile game details are public; degrade gracefully to wishlist-only or general popular games when private/unavailable.
- Exclude games already in the user's library or wishlist.
- Filter recommendations by the exchange's `[minPriceCents, maxPriceCents]` budget and prioritize well-rated (`>= 70%` positive when available) and tag-matched popular games.
- Load recommendations on demand via `GET /api/exchanges/[code]/surprise` (authenticated).
- Strict TDD enabled by project `AGENTS.md`; exact runner: `npm test`.
- Engram mirror: pending (Engram MCP unavailable in this session).

## Tasks
- [x] **T1** — Implement pure tag-extraction, scoring, filtering, and sampling helpers in `src/lib/surprise-recommendations.ts` with strict TDD tests in `src/lib/__tests__/surprise-recommendations.test.ts`. *(Route: inline; strict TDD, runner `npm test`)*
- [x] **T2** — Add Steam library & StoreBrowse metadata fetchers in `src/lib/steam.ts` and `GET /api/exchanges/[code]/surprise/route.ts`. *(Route: inline)*
- [x] **T3** — Build `src/components/SurpriseMeSection.tsx` and integrate into `src/components/ExchangeClient.tsx`. *(Route: delegated direct; trigger: multi-file UI/integration)*
- [x] **T4** — Verify (`npm test -- --run`, `npx tsc --noEmit`), update task file, and commit on `feat/surprise-me`. *(Route: inline)*

## Progress
- Implemented `src/lib/surprise-recommendations.ts` and `src/lib/__tests__/surprise-recommendations.test.ts` with strict TDD (RED -> GREEN, 4/4 tests).
- Added `fetchSteamOwnedGames` and `fetchSurpriseGamesForUser` in `src/lib/steam.ts` using `IPlayerService/GetOwnedGames/v1`, `featuredcategories`, `IStoreBrowseService/GetItems/v1`, and `tagdata/populartags/spanish`, plus `GET /api/exchanges/[code]/surprise/route.ts`.
- Built `src/components/SurpriseMeSection.tsx` and integrated it into `src/components/ExchangeClient.tsx` with `"Añadir en Steam"` links and `"Sincronizar wishlist"` action.
- Verification: `npm test -- --run` passed (5 files, 40 tests); `npx tsc --noEmit` passed (exit code 0).

## Acceptance Criteria
- Unauthenticated requests to `GET /api/exchanges/[code]/surprise` return 401.
- Owned and already-wishlisted `appId`s are excluded from recommendations.
- Out-of-budget games are excluded.
- Private Steam library or missing `STEAM_API_KEY` degrades gracefully without errors.
- `npm test -- --run` and `npx tsc --noEmit` pass with zero errors.
