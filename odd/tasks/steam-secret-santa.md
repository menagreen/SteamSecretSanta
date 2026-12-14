# Feature: Steam Secret Santa (Intercambio Navideño en Steam)

## Objective
Build a full-stack web application deployable on Vercel for organizing a Steam Secret Santa gift exchange, where participants sign in with Steam, their public wishlist is fetched and filtered by the exchange's price range, and only the exchange admin can run the draw and see all pairings.

## Scope & Constraints
- **Stack**: Next.js (App Router, TypeScript, Tailwind CSS), Prisma ORM, PostgreSQL (Neon/Supabase compatible for Vercel).
- **Auth**: Steam OpenID 2.0 + signed HTTP-only JWT session cookie (`jose`).
- **Steam Data**: `IWishlistService/GetWishlist/v1` (or store wishlist fallback), `ISteamUser/GetPlayerSummaries/v2`, and `store.steampowered.com/api/appdetails` filtered by exchange currency and `[minPrice, maxPrice]`.
- **Privacy**: Participants only see their own Secret Santa target and their target's filtered wishlist. Only the exchange admin sees all pairings.
- **TDD / Verification**: Functional checks (`npm run lint`, `npx tsc --noEmit`, `npm run build`, and unit tests for the draw/derangement & price-filtering logic).
- **Engram Mirror**: Pending (Engram MCP unavailable in this session).
- **Delivery**: Forecast ~1200+ authored lines across ~15 files; strategy `ask-on-risk` (local work-unit commits on feature branch; GitHub push pending user repo confirmation).

## Tasks
- [x] **T1** — Initialize git repo, feature branch, Next.js App Router + Tailwind + dependencies (`prisma`, `@prisma/client`, `jose`, `lucide-react`, `vitest`). *(Route: inline; commit `f715508`)*
- [x] **T2** — Define Prisma PostgreSQL schema (`User`, `Exchange`, `Participant`, `WishlistItem`, `Assignment`) and database client singleton. *(Route: inline; commit `f715508`)*
- [x] **T3** — Implement Steam OpenID 2.0 login/callback/logout routes, JWT session helpers, and Steam Web API / Store wishlist+price fetcher with unit tests. *(Route: delegated writer; commit `b14fdec`; 7/7 tests)*
- [x] **T4** — Implement Exchange CRUD, participant registration/wishlist sync, Secret Santa derangement draw algorithm + unit tests, and role-based visibility API routes. *(Route: delegated writer; commit `5bd987c`; 9/9 tests)*
- [x] **T5** — Build UI pages (Home/Create Exchange, Exchange Dashboard for Admin & Participants, Login/Header, Wishlist display) in clean festive theme. *(Route: delegated writer using `gemini-frontend-design`)*
- [x] **T6** — Verify TypeScript, lint, Vitest unit tests (`16/16`), Next.js production build (`prisma generate && next build`), `.env.example`, and README with Vercel setup instructions. *(Route: inline)*

## Addendum: Favorites, Gift Scheduled Status & Dark Mode
- [x] **T7** — Add `WishlistItem.isFavorite` and `Assignment.giftScheduled`/`giftScheduledAt`, preserve favorites on sync, add wishlist favorite & gift-status APIs, and expose in exchange GET/SSR without leaking giver identity. *(Route: delegated writer; backend commit `5799e11`; independent authorization readback)*
- [x] **T8** — Add Dark Mode theme tokens + toggle in Navbar, favorite star toggle & highlight in wishlist views, and giver/receiver gift-scheduled controls & notice. *(Route: delegated writer; branding/theme commit `32c22f5`; wishlist UI pending commit)*
- [x] **T9** — Run functional checks, push the approved feature-branch chain to `origin`, and deploy the linked Vercel project to production. *(Route: inline; 19/19 tests, TypeScript pass, lint pass with five warnings; local build unavailable due network/sandbox, Vercel production build READY; no push or merge to `main`)*
- [x] **T10** — Default target wishlist view to in-budget games, allow the giver to toggle out-of-budget games, sort by price, and paginate 20 games per page. *(Route: delegated direct; trigger: multi-file behavior; strict TDD enabled, runner `npm test`; RED: missing `wishlist-view` module, GREEN: `npm test` passed 19/19)*
- [x] **T11** — When the target has no wishlist games, show suggestions from the existing exchange suggestions API; never show suggestions alongside wishlist games. *(Route: delegated direct; trigger: multi-file behavior; strict TDD enabled, runner `npm test`; verified with empty/non-empty wishlist helper tests)*

## Current Local Completion
- **Pagination assumption**: “20 items per page” means 20 target wishlist games per page, not exchange participants or suggestion results.
- **Authorized scope**: local implementation, work-unit commits, push to the configured `origin`, and production deployment to the locally linked Vercel project using the user's terminal sessions. Preserve pre-existing uncommitted Antigravity work.
- **Delivery strategy**: `ask-on-risk`; user selected `feature-branch-chain`. Backend and frontend commits will use dependent branches; no pull request or merge is authorized.
- **TDD**: Strict TDD enabled by project instructions; runner is `npm test`. Capture failing focused tests before implementation and passing tests afterward.
- **Checks**: `npm test`, `npx tsc --noEmit`, `npm run lint`; local build attempted only with `DATABASE_URL` unset to prevent database mutation. Production build completed on Vercel.
- **Progress**: T10/T11 implemented in `src/components/ExchangeClient.tsx` with pure logic in `src/lib/wishlist-view.ts`; added `src/lib/__tests__/wishlist-view.test.ts`. Follow-up correction removed synchronous state updates from the suggestions effect by deriving visible data from assignment-keyed async results. Reproduced and fixed `react-hooks/set-state-in-effect`; lint now has zero errors (five warnings). `npm test` passed 19/19 and `npx tsc --noEmit` passed. Edit-exchange save/validation flow and existing Navbar/Logo branding were inspected. Engram mirror remains pending: writes returned `unknown_session` for an unavailable session identity, so no session was invented.
- **Independent verification**: With `DATABASE_URL` unset, `npm run build` could not download Prisma's engine (`ECONNREFUSED`); direct `npx next build` compiled but then hit sandbox `spawn EPERM`. No database push occurred.
- **Chain boundaries**: `feat/steam-secret-santa-backend` (`5799e11`, 437 authored changed lines) → `feat/steam-secret-santa-branding` (`32c22f5`, 132 lines) → `feat/steam-secret-santa-wishlist` (`5ab022d`, 856 lines). All three branches were pushed to `origin`. The wishlist component is one cohesive UI behavior larger than the ~400-line review target; no PR or size exception has been requested yet. No merge authorized.
- **Production deployment**: Vercel deployment `dpl_5ZiAJTRHoB3kUZpS1NyGZngEbeCR` reached READY and was aliased to `https://steam-secret-santa-seven.vercel.app`. Authenticated `vercel curl` returned the home page with the expected title and SVG icon. Deployment protection includes Vercel authentication. Receipt-driven development is globally off; delivery is disabled/unmanaged, not reviewed.
