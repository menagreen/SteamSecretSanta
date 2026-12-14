# Fix: Wishlist Sync Feedback and Safe Failure Handling

## Objective
Make wishlist sync outcomes visible to participants and prevent Steam `PRIVATE` or `ERROR` responses from deleting previously synchronized wishlist data.

## Problem and Why
A participant reported that sync appears to do nothing although POST returns HTTP 200. The endpoint returns HTTP 200 for domain outcomes (`SYNCED`, `EMPTY`, `PRIVATE`, `ERROR`), but `ExchangeClient.handleSync` only checks `response.ok` and ignores `data.status`. `syncParticipantWishlist` currently deletes all existing rows before handling empty result items, including transient fetch errors and private wishlists.

## Scope and Constraints
- Change the sync persistence behavior and participant-facing feedback only; do not change Steam account privacy settings or remote data.
- Preserve existing wishlist rows on `PRIVATE` and `ERROR`; allow an authoritative `EMPTY` result to clear them; replace rows on `SYNCED`.
- Expose distinct messages/counts for the returned sync status, including actionable Steam privacy guidance.
- Strict TDD is enabled by project `AGENTS.md`; exact runner: `npm test`.
- Do not run a local production build with `DATABASE_URL` set because the build script executes `prisma db push`.
- Engram project `steamsecretsanta` is not present in the MCP store; mirror is pending if write fails.

## Tasks
- [x] **T1** — Retain persisted wishlist data on `PRIVATE`/`ERROR` and test the sync persistence decision. *(Route: delegated direct; trigger: multi-file behavior; strict TDD, runner `npm test`)*
- [x] **T2** — Show sync outcome and useful next action in the UI based on the POST body's domain status, not only HTTP status. *(Route: delegated direct; strict TDD, runner `npm test`)*

## Acceptance Criteria
- `PRIVATE` and `ERROR` never delete existing wishlist rows.
- `EMPTY` and `SYNCED` retain their existing authoritative replacement semantics.
- Participant can distinguish successful sync, genuinely empty list, private Steam settings, and temporary Steam/API failure.
- Tests, TypeScript, and lint pass; failures/warnings are reported honestly.

## Progress
- Worktree branch: `fix/wishlist-sync-feedback` based on `main`.
- Implemented `shouldReplaceWishlistForStatus`: `SYNCED`/`EMPTY` replace rows; `PRIVATE`/`ERROR` preserve them. The sync transaction still records the returned status and sync timestamp.
- `ExchangeClient.handleSync` now reads `participant.wishlistStatus`, renders success counts or the empty state, and gives privacy-setting guidance or a retryable temporary-error message. HTTP non-2xx handling remains unchanged.
- Strict TDD evidence: focused tests were added first; `npm test -- --run src/lib/__tests__/wishlist-view.test.ts` failed with 4 expected missing-helper failures (7 passed), then implementation was added.
- Verification: `npm test` — PASS (3 files, 27 tests); `npx tsc --noEmit` — PASS; `npm run lint` — PASS with 5 existing warnings (unused `_rawParticipants` in `src/app/api/exchanges/[code]/route.ts`; `<img>` warnings in `ExchangeClient.tsx` and `Navbar.tsx`).
- Work-unit commit: `f789e32` (`fix(wishlist): surface sync results and preserve data on failure`). Parent spot-check `npm test` also passed 27/27.
- Delivery: feature branch `fix/wishlist-sync-feedback` pushed to `origin`; `main` fast-forwarded and pushed to commit `5202bba`. Production deployment `dpl_BLxcGghb6cXFiFbc4V7LEHTGuyZd` is READY and aliased to `https://steam-secret-santa-seven.vercel.app`. Build logs confirm TypeScript completed and the database is in sync; authenticated `vercel curl` returned the site successfully.
- Engram mirror remains pending: project `steamsecretsanta` is unavailable in the MCP store and the session has no registered writable identity.

## Relevant Files
- `src/lib/wishlist-sync.ts` — persists results returned by Steam fetch.
- `src/components/ExchangeClient.tsx` — participant sync action and feedback.
- `src/lib/steam.ts` — result status contract (`SYNCED`, `EMPTY`, `PRIVATE`, `ERROR`).
