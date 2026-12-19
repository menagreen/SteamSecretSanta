import { describe, expect, it } from "vitest";
import {
  getOwnerWishlistPage,
  getPaginationItems,
  getWishlistPage,
  shouldShowWishlistSuggestions,
} from "../wishlist-view";
import { buildWishlistSyncCreateData, shouldReplaceWishlistForStatus } from "../wishlist-sync-state";

const games = Array.from({ length: 25 }, (_, index) => ({
  id: index,
  eligible: index < 22,
  priceCents: 2500 - index * 50,
}));

describe("getWishlistPage", () => {
  it("hides out-of-budget games by default and sorts visible games by price", () => {
    const result = getWishlistPage(games, false, 1);

    expect(result.totalCount).toBe(22);
    expect(result.items).toHaveLength(10);
    expect(result.items.every((game) => game.eligible)).toBe(true);
    expect(result.items.map((game) => game.priceCents)).toEqual(
      [...result.items.map((game) => game.priceCents)].sort((a, b) => a - b),
    );
    expect(result.pageCount).toBe(3);
  });

  it("shows out-of-budget games when requested and clamps the page", () => {
    const result = getWishlistPage(games, true, 99);

    expect(result.totalCount).toBe(25);
    expect(result.page).toBe(3);
    expect(result.items).toHaveLength(5);
  });

  it("supports explicit descending price order", () => {
    const result = getWishlistPage(games, true, 1, 20, "desc");

    expect(result.items.map((game) => game.priceCents)).toEqual(
      [...result.items.map((game) => game.priceCents)].sort((a, b) => b - a),
    );
  });

  it("excludes hidden items unless the owner requests hidden items", () => {
    const items = [
      { id: "visible", eligible: true, priceCents: 100, isHidden: false },
      { id: "hidden", eligible: true, priceCents: 50, isHidden: true },
    ];

    expect(getWishlistPage(items, true, 1).items.map((item) => item.id)).toEqual([
      "visible",
    ]);
    expect(getWishlistPage(items, true, 1, 20, "asc", true).items.map((item) => item.id)).toEqual([
      "hidden",
      "visible",
    ]);
  });

  it("shows all hidden items in the owner restore view, including out-of-budget games", () => {
    const items = [
      { id: "visible", eligible: true, priceCents: 100, isHidden: false },
      { id: "hidden-out-of-budget", eligible: false, priceCents: 200, isHidden: true },
    ];

    expect(getOwnerWishlistPage(items, true, false, 1, "asc").items.map((item) => item.id)).toEqual([
      "hidden-out-of-budget",
    ]);
  });
});

describe("getPaginationItems", () => {
  it("returns all pages when pageCount is 7 or less", () => {
    expect(getPaginationItems(1, 1)).toEqual([1]);
    expect(getPaginationItems(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPaginationItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("uses ellipsis for larger page counts", () => {
    expect(getPaginationItems(1, 10)).toEqual([1, 2, "ellipsis", 10]);
    expect(getPaginationItems(5, 10)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
    expect(getPaginationItems(10, 10)).toEqual([1, "ellipsis", 9, 10]);
  });
});

describe("shouldShowWishlistSuggestions", () => {
  it("shows suggestions only when the target has no wishlist games", () => {
    expect(shouldShowWishlistSuggestions([])).toBe(true);
    expect(shouldShowWishlistSuggestions([{ id: "one" }])).toBe(false);
  });
});

describe("buildWishlistSyncCreateData", () => {
  it("includes preserved favorite and hidden flags in createMany data", () => {
    const rows = buildWishlistSyncCreateData(
      "participant-1",
      [{
        appId: 10,
        name: "Game",
        headerImage: null,
        priceCents: 1000,
        currency: "MXN",
        formattedPrice: "$10.00",
        discountPercent: 0,
        eligible: true,
        storeUrl: "https://store.steampowered.com/app/10",
      }],
      [{ appId: 10, isFavorite: true, isHidden: true }],
    );

    expect(rows).toEqual([expect.objectContaining({
      participantId: "participant-1",
      appId: 10,
      isFavorite: true,
      isHidden: true,
    })]);
  });
});

describe("shouldReplaceWishlistForStatus", () => {
  it.each(["SYNCED", "EMPTY"] as const)("replaces rows for %s", (status) => {
    expect(shouldReplaceWishlistForStatus(status)).toBe(true);
  });

  it.each(["PRIVATE", "ERROR"] as const)("preserves rows for %s", (status) => {
    expect(shouldReplaceWishlistForStatus(status)).toBe(false);
  });
});
