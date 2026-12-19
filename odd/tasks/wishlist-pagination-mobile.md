# Feature: Wishlist 10-Item Pagination, Page Numbers & Mobile Collapsible Layout

## Objective
Reduce wishlist vertical footprint by setting page size to 10 items, displaying numbered page buttons below the list, making wishlist sections collapsible, and compacting row layout on mobile.

## Problem and Why
With 20 items per page and full-size rows, wishlists create excessive vertical scrolling on both desktop and mobile. Showing 10 items per page with direct page-number navigation, collapsible sections, and tighter mobile rows keeps the exchange dashboard scannable.

## Scope & Constraints
- Default page size becomes `10` in `getWishlistPage`, `getOwnerWishlistPage`, and `ExchangeClient.tsx`.
- Add `getPaginationItems(currentPage, pageCount)` in `src/lib/wishlist-view.ts` with unit tests.
- Add numbered pagination bar below both owner and receiver wishlists.
- Make owner and receiver wishlist sections collapsible (`aria-expanded`), defaulting owner wishlist to collapsed on mobile (`< 640px`).
- Compact `WishlistGameRow` spacing and thumbnail size on mobile.
- Strict TDD enabled by project `AGENTS.md`; exact runner: `npm test`.
- Engram mirror: pending (Engram MCP unavailable in this session).

## Tasks
- [x] **T1** — Update default `pageSize` to `10` and add `getPaginationItems` in `src/lib/wishlist-view.ts` with strict TDD tests in `src/lib/__tests__/wishlist-view.test.ts`. *(Route: inline; strict TDD, runner `npm test`)*
- [x] **T2** — Add numbered pagination bar, collapsible wishlist sections, and compact mobile row layout in `src/components/ExchangeClient.tsx`. *(Route: inline / single-file UI update)*
- [x] **T3** — Verify (`npm test -- --run`, `npx tsc --noEmit`), update task file, and commit on `feat/wishlist-pagination-mobile`. *(Route: inline)*

## Progress
- Updated default `pageSize` to `10` in `src/lib/wishlist-view.ts` and added `getPaginationItems` with strict TDD (4 RED failures observed before implementation, 13/13 GREEN after).
- Updated `src/components/ExchangeClient.tsx` with `WishlistPagination` (numbered pages + ellipsis), collapsible receiver & owner wishlists (`Tu wishlist` auto-collapsed on mobile `< 640px`), and compact mobile `WishlistGameRow` spacing/thumbnails.
- Verification: `npm test -- --run` passed (4 files, 36 tests); `npx tsc --noEmit` passed (exit code 0).

## Acceptance Criteria
- Both owner and receiver wishlists display at most 10 items per page.
- Numbered page buttons (`1`, `2`, ..., with ellipsis when needed) appear below multi-page wishlists.
- Both wishlists can be collapsed/expanded, and owner wishlist starts collapsed on mobile (`< 640px`).
- `npm test -- --run` and `npx tsc --noEmit` pass with zero errors.
