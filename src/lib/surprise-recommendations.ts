import { filterWishlistItemByPrice } from "./steam";

export interface TagSeed {
  tags: string[];
  weight: number;
}

export interface SurpriseCandidate {
  appId: number;
  name: string;
  headerImage: string;
  priceCents: number;
  currency: string;
  discountPercent: number;
  storeUrl: string;
  tags: string[];
  reviewScorePercent: number | null;
  reviewDesc: string | null;
  popularityRank: number;
}

export interface SurpriseRecommendation extends SurpriseCandidate {
  matchedTags: string[];
  score: number;
}

const MIN_REVIEW_PERCENT = 70;

export function extractTopTags(seeds: readonly TagSeed[], limit = 3): string[] {
  if (limit <= 0 || seeds.length === 0) return [];

  const weights = new Map<string, number>();
  for (const seed of seeds) {
    const safeWeight = Number.isFinite(seed.weight) && seed.weight > 0 ? seed.weight : 1;
    for (const rawTag of seed.tags) {
      const tag = rawTag.trim();
      if (!tag) continue;
      weights.set(tag, (weights.get(tag) ?? 0) + safeWeight);
    }
  }

  return Array.from(weights.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag]) => tag);
}

export function selectSurpriseRecommendations(params: {
  candidates: readonly SurpriseCandidate[];
  ownedAppIds: ReadonlySet<number>;
  wishlistAppIds: ReadonlySet<number>;
  excludedAppIds?: ReadonlySet<number>;
  topTags: readonly string[];
  minPriceCents: number;
  maxPriceCents: number;
  limit?: number;
  shuffle?: boolean;
}): SurpriseRecommendation[] {
  const {
    candidates,
    ownedAppIds,
    wishlistAppIds,
    excludedAppIds,
    topTags,
    minPriceCents,
    maxPriceCents,
    limit = 6,
    shuffle = true,
  } = params;

  const preferredTagSet = new Set(topTags.map((t) => t.toLowerCase()));
  const seenAppIds = new Set<number>();
  const scored: SurpriseRecommendation[] = [];

  for (const candidate of candidates) {
    if (seenAppIds.has(candidate.appId)) continue;
    seenAppIds.add(candidate.appId);

    if (
      ownedAppIds.has(candidate.appId) ||
      wishlistAppIds.has(candidate.appId) ||
      excludedAppIds?.has(candidate.appId)
    ) {
      continue;
    }

    if (
      !filterWishlistItemByPrice(
        candidate.priceCents,
        minPriceCents,
        maxPriceCents,
      )
    ) {
      continue;
    }

    if (
      candidate.reviewScorePercent !== null &&
      candidate.reviewScorePercent < MIN_REVIEW_PERCENT
    ) {
      continue;
    }

    const matchedTags = candidate.tags.filter((tag) =>
      preferredTagSet.has(tag.toLowerCase()),
    );

    const tagScore = matchedTags.length * 30;
    const reviewScore = (candidate.reviewScorePercent ?? 75) * 0.5;
    const popularityScore = Math.max(0, 20 - candidate.popularityRank * 0.25);
    const jitter = shuffle ? Math.random() * 14 : 0;

    scored.push({
      ...candidate,
      matchedTags,
      score: tagScore + reviewScore + popularityScore + jitter,
    });
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
