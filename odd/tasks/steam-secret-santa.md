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
