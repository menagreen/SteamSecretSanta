import { describe, expect, it } from "vitest";
import {
  extractTopTags,
  selectSurpriseRecommendations,
  type SurpriseCandidate,
} from "../surprise-recommendations";

describe("extractTopTags", () => {
  it("aggregates weighted tags and returns the top tags in descending order", () => {
    const seeds = [
      { tags: ["Roguelike", "Indie", "Action"], weight: 10 },
      { tags: ["Roguelike", "Deckbuilder"], weight: 5 },
      { tags: ["RPG", "Strategy"], weight: 3 },
    ];

    expect(extractTopTags(seeds, 3)).toEqual([
      "Roguelike",
      "Indie",
      "Action",
    ]);
  });

  it("handles empty seeds", () => {
    expect(extractTopTags([], 3)).toEqual([]);
  });
});

describe("selectSurpriseRecommendations", () => {
  const baseCandidates: SurpriseCandidate[] = [
    {
      appId: 101,
      name: "Owned Game",
      headerImage: "https://example.com/101.jpg",
      priceCents: 1500,
      currency: "MXN",
      discountPercent: 0,
      storeUrl: "https://store.steampowered.com/app/101",
      tags: ["Roguelike", "Indie"],
      reviewScorePercent: 95,
      reviewDesc: "Extremadamente positivos",
      popularityRank: 1,
    },
    {
      appId: 102,
      name: "Wishlisted Game",
      headerImage: "https://example.com/102.jpg",
      priceCents: 1500,
      currency: "MXN",
      discountPercent: 0,
      storeUrl: "https://store.steampowered.com/app/102",
      tags: ["Roguelike"],
      reviewScorePercent: 92,
      reviewDesc: "Muy positivos",
      popularityRank: 2,
    },
    {
      appId: 103,
      name: "Too Expensive",
      headerImage: "https://example.com/103.jpg",
      priceCents: 9900,
      currency: "MXN",
      discountPercent: 0,
      storeUrl: "https://store.steampowered.com/app/103",
      tags: ["Roguelike"],
      reviewScorePercent: 96,
      reviewDesc: "Extremadamente positivos",
      popularityRank: 3,
    },
    {
      appId: 104,
      name: "Poorly Rated",
      headerImage: "https://example.com/104.jpg",
      priceCents: 1500,
      currency: "MXN",
      discountPercent: 0,
      storeUrl: "https://store.steampowered.com/app/104",
      tags: ["Roguelike"],
      reviewScorePercent: 45,
      reviewDesc: "Variados",
      popularityRank: 4,
    },
    {
      appId: 105,
      name: "Great Tag Match",
      headerImage: "https://example.com/105.jpg",
      priceCents: 1800,
      currency: "MXN",
      discountPercent: 20,
      storeUrl: "https://store.steampowered.com/app/105",
      tags: ["Roguelike", "Indie"],
      reviewScorePercent: 94,
      reviewDesc: "Muy positivos",
      popularityRank: 6,
    },
    {
      appId: 106,
      name: "Popular Unmatched",
      headerImage: "https://example.com/106.jpg",
      priceCents: 1200,
      currency: "MXN",
      discountPercent: 0,
      storeUrl: "https://store.steampowered.com/app/106",
      tags: ["Racing"],
      reviewScorePercent: 85,
      reviewDesc: "Muy positivos",
      popularityRank: 5,
    },
  ];

  it("excludes owned, wishlisted, excludedAppIds, out-of-budget, and low-rated games", () => {
    const result = selectSurpriseRecommendations({
      candidates: baseCandidates,
      ownedAppIds: new Set([101]),
      wishlistAppIds: new Set([102]),
      excludedAppIds: new Set([106]),
      topTags: ["Roguelike", "Indie"],
      minPriceCents: 1000,
      maxPriceCents: 3000,
      limit: 6,
      shuffle: false,
    });

    expect(result.map((g) => g.appId)).toEqual([105]);
    expect(result[0].matchedTags).toEqual(["Roguelike", "Indie"]);
  });

  it("respects the limit parameter", () => {
    const result = selectSurpriseRecommendations({
      candidates: baseCandidates,
      ownedAppIds: new Set([101]),
      wishlistAppIds: new Set([102]),
      topTags: ["Roguelike"],
      minPriceCents: 1000,
      maxPriceCents: 3000,
      limit: 1,
      shuffle: false,
    });

    expect(result).toHaveLength(1);
    expect(result[0].appId).toBe(105);
  });
});
