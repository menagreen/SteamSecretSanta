import { describe, expect, it } from "vitest";
import { getWishlistPage, shouldShowWishlistSuggestions } from "../wishlist-view";

const games = Array.from({ length: 25 }, (_, index) => ({
  id: index,
  eligible: index < 22,
  priceCents: 2500 - index * 50,
}));

describe("getWishlistPage", () => {
  it("hides out-of-budget games by default and sorts visible games by price", () => {
    const result = getWishlistPage(games, false, 1);

    expect(result.totalCount).toBe(22);
    expect(result.items).toHaveLength(20);
    expect(result.items.every((game) => game.eligible)).toBe(true);
    expect(result.items.map((game) => game.priceCents)).toEqual(
      [...result.items.map((game) => game.priceCents)].sort((a, b) => a - b),
    );
    expect(result.pageCount).toBe(2);
  });

  it("shows out-of-budget games when requested and clamps the page", () => {
    const result = getWishlistPage(games, true, 99);

    expect(result.totalCount).toBe(25);
    expect(result.page).toBe(2);
    expect(result.items).toHaveLength(5);
  });
});

describe("shouldShowWishlistSuggestions", () => {
  it("shows suggestions only when the target has no wishlist games", () => {
    expect(shouldShowWishlistSuggestions([])).toBe(true);
    expect(shouldShowWishlistSuggestions([{ id: "one" }])).toBe(false);
  });
});
