import {
  extractTopTags,
  selectSurpriseRecommendations,
  type SurpriseCandidate,
  type SurpriseRecommendation,
  type TagSeed,
} from "./surprise-recommendations";

export const STEAM_OPENID_ENDPOINT = "https://steamcommunity.com/openid/login";
const STEAM_ID_CLAIMED_ID_REGEX =
  /^https?:\/\/steamcommunity\.com\/openid\/id\/(\d{17})\/?$/;
const WISHLIST_BATCH_SIZE = 20;
const MAX_WISHLIST_ITEMS = 200;

export interface SteamProfile {
  steamId: string;
  personaName: string;
  avatarUrl: string;
  profileUrl: string;
}

export interface WishlistItemData {
  appId: number;
  name: string;
  headerImage: string | null;
  priceCents: number | null;
  currency: string | null;
  formattedPrice: string | null;
  discountPercent: number;
  eligible: boolean;
  storeUrl: string;
}

export type WishlistFetchStatus = "SYNCED" | "PRIVATE" | "EMPTY" | "ERROR";

export interface WishlistFetchResult {
  status: WishlistFetchStatus;
  items: WishlistItemData[];
}

export interface WishlistFetchOptions {
  countryCode: string;
  minPriceCents: number;
  maxPriceCents: number;
}

interface RawWishlistEntry {
  appId: number;
  fallbackName?: string;
  fallbackCapsule?: string | null;
}

interface AppPriceInfo {
  priceCents: number | null;
  currency: string | null;
  formattedPrice: string | null;
  discountPercent: number;
}

interface StoreBrowseMetadata {
  name: string | null;
  headerImage: string | null;
  priceInfo?: AppPriceInfo;
}

export function buildSteamOpenIdLoginUrl(returnTo: string, realm: string): string {
  const params = new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "checkid_setup",
    "openid.return_to": returnTo,
    "openid.realm": realm,
    "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
    "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
  });

  return `${STEAM_OPENID_ENDPOINT}?${params.toString()}`;
}

export function extractSteamIdFromClaimedId(
  claimedId: string | null | undefined,
): string | null {
  if (!claimedId) {
    return null;
  }
  const match = claimedId.trim().match(STEAM_ID_CLAIMED_ID_REGEX);
  return match ? match[1] : null;
}

export async function verifySteamOpenIdCallback(
  params: URLSearchParams,
): Promise<string | null> {
  if (params.get("openid.mode") !== "id_res") {
    return null;
  }

  const steamId = extractSteamIdFromClaimedId(params.get("openid.claimed_id"));
  if (!steamId) {
    return null;
  }

  const verifyParams = new URLSearchParams(params);
  verifyParams.set("openid.mode", "check_authentication");

  try {
    const response = await fetch(STEAM_OPENID_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: verifyParams.toString(),
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const body = await response.text();
    const isValid = /is_valid\s*:\s*true/i.test(body);
    return isValid ? steamId : null;
  } catch {
    return null;
  }
}

function extractXmlTag(xml: string, tag: string): string | null {
  const regex = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = xml.match(regex);
  if (!match) {
    return null;
  }
  const raw = match[1].trim();
  const cdataMatch = raw.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
  return (cdataMatch ? cdataMatch[1] : raw).trim();
}

async function fetchSteamProfileViaApi(
  steamId: string,
  apiKey: string,
): Promise<SteamProfile | null> {
  const url = `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${encodeURIComponent(
    apiKey,
  )}&steamids=${encodeURIComponent(steamId)}`;

  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as {
    response?: {
      players?: Array<{
        steamid?: string;
        personaname?: string;
        avatarfull?: string;
        avatarmedium?: string;
        avatar?: string;
        profileurl?: string;
      }>;
    };
  };

  const player = data.response?.players?.[0];
  if (!player || !player.personaname) {
    return null;
  }

  return {
    steamId: player.steamid ?? steamId,
    personaName: player.personaname,
    avatarUrl: player.avatarfull ?? player.avatarmedium ?? player.avatar ?? "",
    profileUrl:
      player.profileurl ?? `https://steamcommunity.com/profiles/${steamId}/`,
  };
}

async function fetchSteamProfileViaXml(steamId: string): Promise<SteamProfile> {
  const profileUrl = `https://steamcommunity.com/profiles/${encodeURIComponent(
    steamId,
  )}/`;
  const response = await fetch(`${profileUrl}?xml=1`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to fetch Steam XML profile (${response.status})`);
  }

  const xml = await response.text();
  const personaName = extractXmlTag(xml, "steamID");
  if (!personaName) {
    throw new Error("Steam XML profile did not contain a persona name");
  }

  const avatarUrl =
    extractXmlTag(xml, "avatarFull") ??
    extractXmlTag(xml, "avatarMedium") ??
    extractXmlTag(xml, "avatarIcon") ??
    "";

  return {
    steamId,
    personaName,
    avatarUrl,
    profileUrl,
  };
}

export async function fetchSteamProfile(steamId: string): Promise<SteamProfile> {
  const apiKey = process.env.STEAM_API_KEY?.trim();
  if (apiKey) {
    try {
      const apiProfile = await fetchSteamProfileViaApi(steamId, apiKey);
      if (apiProfile) {
        return apiProfile;
      }
    } catch {
      // Fall back to public XML profile if Web API fails
    }
  }

  return fetchSteamProfileViaXml(steamId);
}

export function filterWishlistItemByPrice(
  priceCents: number | null,
  minPriceCents: number,
  maxPriceCents: number,
): boolean {
  if (priceCents === null || !Number.isFinite(priceCents) || priceCents < 0) {
    return false;
  }
  return priceCents >= minPriceCents && priceCents <= maxPriceCents;
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function fetchPrimaryWishlist(steamId: string): Promise<{
  status: "OK" | "PRIVATE" | "EMPTY" | "ERROR";
  entries: RawWishlistEntry[];
}> {
  const url = `https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=${encodeURIComponent(
    steamId,
  )}`;

  try {
    const response = await fetch(url, { cache: "no-store" });
    if (response.status === 401 || response.status === 403) {
      return { status: "PRIVATE", entries: [] };
    }
    if (!response.ok) {
      return { status: "ERROR", entries: [] };
    }

    const data = (await response.json()) as {
      response?: {
        items?: Array<{ appid?: number; priority?: number }>;
      };
    };

    const rawItems = data.response?.items;
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return { status: "EMPTY", entries: [] };
    }

    const entries = rawItems
      .filter((item): item is { appid: number } => typeof item.appid === "number")
      .slice(0, MAX_WISHLIST_ITEMS)
      .map((item) => ({ appId: item.appid }));

    return entries.length > 0
      ? { status: "OK", entries }
      : { status: "EMPTY", entries: [] };
  } catch {
    return { status: "ERROR", entries: [] };
  }
}

async function fetchFallbackWishlistData(steamId: string): Promise<{
  status: "OK" | "PRIVATE" | "EMPTY" | "ERROR";
  entries: RawWishlistEntry[];
}> {
  const url = `https://store.steampowered.com/wishlist/profiles/${encodeURIComponent(
    steamId,
  )}/wishlistdata/?p=0`;

  try {
    const response = await fetch(url, { cache: "no-store" });
    if (response.status === 401 || response.status === 403) {
      return { status: "PRIVATE", entries: [] };
    }
    if (!response.ok) {
      return { status: "ERROR", entries: [] };
    }

    const data = (await response.json()) as
      | { success?: number }
      | Record<string, { name?: string; capsule?: string }>
      | unknown[];

    if (Array.isArray(data)) {
      return { status: "EMPTY", entries: [] };
    }

    if (
      data &&
      typeof data === "object" &&
      "success" in data &&
      (data as { success?: number }).success === 2
    ) {
      return { status: "PRIVATE", entries: [] };
    }

    const entries: RawWishlistEntry[] = [];
    for (const [key, value] of Object.entries(data)) {
      const appId = Number(key);
      if (!Number.isInteger(appId) || appId <= 0 || !value || typeof value !== "object") {
        continue;
      }
      const item = value as { name?: string; capsule?: string };
      entries.push({
        appId,
        fallbackName: typeof item.name === "string" ? item.name : undefined,
        fallbackCapsule: typeof item.capsule === "string" ? item.capsule : null,
      });
      if (entries.length >= MAX_WISHLIST_ITEMS) {
        break;
      }
    }

    return entries.length > 0
      ? { status: "OK", entries }
      : { status: "EMPTY", entries: [] };
  } catch {
    return { status: "ERROR", entries: [] };
  }
}

async function fetchBatchPrices(
  appIds: number[],
  countryCode: string,
): Promise<Map<number, AppPriceInfo>> {
  const result = new Map<number, AppPriceInfo>();
  const url = `https://store.steampowered.com/api/appdetails?appids=${appIds.join(
    ",",
  )}&cc=${encodeURIComponent(countryCode)}&l=spanish&filters=price_overview`;

  try {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) {
      return result;
    }

    const data = (await response.json()) as Record<
      string,
      {
        success?: boolean;
        data?: {
          price_overview?: {
            currency?: string;
            final?: number;
            discount_percent?: number;
            final_formatted?: string;
          };
        };
      }
    >;

    for (const appId of appIds) {
      const entry = data[String(appId)];
      const po = entry?.success ? entry.data?.price_overview : undefined;
      if (po && typeof po.final === "number") {
        result.set(appId, {
          priceCents: po.final,
          currency: typeof po.currency === "string" ? po.currency : null,
          formattedPrice:
            typeof po.final_formatted === "string" ? po.final_formatted : null,
          discountPercent:
            typeof po.discount_percent === "number" ? po.discount_percent : 0,
        });
      }
    }
  } catch {
    // Best-effort price batch; callers fall back to StoreBrowseService or null
  }

  return result;
}

function resolveStoreAssetUrl(appId: number, assetPath: string | undefined): string {
  if (!assetPath) {
    return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
  }
  if (assetPath.startsWith("http://") || assetPath.startsWith("https://")) {
    return assetPath;
  }
  return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/${assetPath.replace(
    /^\/+/,
    "",
  )}`;
}

async function fetchBatchStoreMetadata(
  appIds: number[],
  countryCode: string,
): Promise<Map<number, StoreBrowseMetadata>> {
  const result = new Map<number, StoreBrowseMetadata>();
  const inputJson = JSON.stringify({
    ids: appIds.map((appid) => ({ appid })),
    context: {
      language: "spanish",
      country_code: countryCode.toUpperCase(),
    },
    data_request: {
      include_assets: true,
    },
  });

  const url = `https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=${encodeURIComponent(
    inputJson,
  )}`;

  try {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) {
      return result;
    }

    const data = (await response.json()) as {
      response?: {
        store_items?: Array<{
          appid?: number;
          name?: string;
          assets?: {
            header?: string;
            small_capsule?: string;
          };
          best_purchase_option?: {
            final_price_in_cents?: string | number;
            discount_pct?: number;
            formatted_final_price?: string;
          };
        }>;
      };
    };

    for (const item of data.response?.store_items ?? []) {
      if (typeof item.appid !== "number") {
        continue;
      }

      const bpo = item.best_purchase_option;
      const parsedCents =
        bpo?.final_price_in_cents !== undefined
          ? Number(bpo.final_price_in_cents)
          : NaN;

      const priceInfo: AppPriceInfo | undefined = Number.isFinite(parsedCents)
        ? {
            priceCents: parsedCents,
            currency: null,
            formattedPrice:
              typeof bpo?.formatted_final_price === "string"
                ? bpo.formatted_final_price
                : null,
            discountPercent:
              typeof bpo?.discount_pct === "number" ? bpo.discount_pct : 0,
          }
        : undefined;

      result.set(item.appid, {
        name: typeof item.name === "string" ? item.name : null,
        headerImage: resolveStoreAssetUrl(
          item.appid,
          item.assets?.header ?? item.assets?.small_capsule,
        ),
        priceInfo,
      });
    }
  } catch {
    // Best-effort metadata batch
  }

  return result;
}

export async function fetchSteamWishlistWithPrices(
  steamId: string,
  options: WishlistFetchOptions,
): Promise<WishlistFetchResult> {
  const primary = await fetchPrimaryWishlist(steamId);
  let entries: RawWishlistEntry[] = [];

  if (primary.status === "OK") {
    entries = primary.entries;
  } else {
    const fallback = await fetchFallbackWishlistData(steamId);
    if (fallback.status === "OK") {
      entries = fallback.entries;
    } else if (primary.status === "PRIVATE" || fallback.status === "PRIVATE") {
      return { status: "PRIVATE", items: [] };
    } else if (primary.status === "EMPTY" || fallback.status === "EMPTY") {
      return { status: "EMPTY", items: [] };
    } else {
      return { status: "ERROR", items: [] };
    }
  }

  const appIds = entries.map((entry) => entry.appId);
  const batches = chunkArray(appIds, WISHLIST_BATCH_SIZE);

  const priceMap = new Map<number, AppPriceInfo>();
  const metaMap = new Map<number, StoreBrowseMetadata>();

  for (const batch of batches) {
    const [batchPrices, batchMeta] = await Promise.all([
      fetchBatchPrices(batch, options.countryCode),
      fetchBatchStoreMetadata(batch, options.countryCode),
    ]);

    for (const [appId, price] of batchPrices) {
      priceMap.set(appId, price);
    }
    for (const [appId, meta] of batchMeta) {
      metaMap.set(appId, meta);
    }
  }

  const items: WishlistItemData[] = entries.map((entry) => {
    const meta = metaMap.get(entry.appId);
    const price = priceMap.get(entry.appId) ?? meta?.priceInfo;
    const priceCents = price?.priceCents ?? null;

    return {
      appId: entry.appId,
      name: meta?.name ?? entry.fallbackName ?? `Steam App ${entry.appId}`,
      headerImage:
        meta?.headerImage ??
        entry.fallbackCapsule ??
        `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${entry.appId}/header.jpg`,
      priceCents,
      currency: price?.currency ?? null,
      formattedPrice: price?.formattedPrice ?? null,
      discountPercent: price?.discountPercent ?? 0,
      eligible: filterWishlistItemByPrice(
        priceCents,
        options.minPriceCents,
        options.maxPriceCents,
      ),
      storeUrl: `https://store.steampowered.com/app/${entry.appId}`,
    };
  });

  return {
    status: "SYNCED",
    items,
  };
}

export interface SuggestedGame {
  appId: number;
  name: string;
  headerImage: string;
  priceCents: number;
  currency: string;
  discountPercent: number;
  storeUrl: string;
}

interface FeaturedCategoryItem {
  id?: number;
  type?: number;
  name?: string;
  discounted?: boolean;
  discount_percent?: number;
  final_price?: number;
  currency?: string;
  large_capsule_image?: string;
  header_image?: string;
}

export interface OwnedSteamGame {
  appId: number;
  playtimeForever: number;
}

export async function fetchSteamOwnedGames(
  steamId: string,
): Promise<OwnedSteamGame[]> {
  const apiKey = process.env.STEAM_API_KEY?.trim();
  if (!apiKey) {
    return [];
  }

  const url = `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${encodeURIComponent(
    apiKey,
  )}&steamid=${encodeURIComponent(
    steamId,
  )}&include_appinfo=0&include_played_free_games=0&format=json`;

  try {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) {
      return [];
    }

    const data = (await response.json()) as {
      response?: {
        games?: Array<{
          appid?: number;
          playtime_forever?: number;
        }>;
      };
    };

    const games = data.response?.games ?? [];
    return games
      .filter(
        (game): game is { appid: number; playtime_forever?: number } =>
          typeof game.appid === "number",
      )
      .map((game) => ({
        appId: game.appid,
        playtimeForever:
          typeof game.playtime_forever === "number"
            ? game.playtime_forever
            : 0,
      }))
      .sort((a, b) => b.playtimeForever - a.playtimeForever);
  } catch {
    return [];
  }
}

async function fetchSpanishTagMap(): Promise<Map<number, string>> {
  const map = new Map<number, string>();
  try {
    const response = await fetch(
      "https://store.steampowered.com/tagdata/populartags/spanish",
      { next: { revalidate: 86400 } },
    );
    if (!response.ok) return map;
    const data = (await response.json()) as Array<{
      tagid?: number;
      name?: string;
    }>;
    if (!Array.isArray(data)) return map;
    for (const entry of data) {
      if (typeof entry.tagid === "number" && typeof entry.name === "string") {
        map.set(entry.tagid, entry.name);
      }
    }
  } catch {
    // Best-effort tag names
  }
  return map;
}

async function fetchBatchTagsAndReviews(
  appIds: number[],
  countryCode: string,
  tagMap: Map<number, string>,
): Promise<
  Map<
    number,
    {
      tags: string[];
      reviewScorePercent: number | null;
      reviewDesc: string | null;
    }
  >
> {
  const result = new Map<
    number,
    {
      tags: string[];
      reviewScorePercent: number | null;
      reviewDesc: string | null;
    }
  >();

  if (appIds.length === 0) return result;

  const inputJson = JSON.stringify({
    ids: appIds.slice(0, 60).map((appid) => ({ appid })),
    context: {
      language: "spanish",
      country_code: countryCode.toUpperCase(),
    },
    data_request: {
      include_reviews: true,
      include_tag_count: 6,
    },
  });

  const url = `https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=${encodeURIComponent(
    inputJson,
  )}`;

  try {
    const response = await fetch(url, { next: { revalidate: 1800 } });
    if (!response.ok) return result;

    const data = (await response.json()) as {
      response?: {
        store_items?: Array<{
          appid?: number;
          tags?: Array<{ tagid?: number }>;
          reviews?: {
            summary_filtered?: {
              percent_positive?: number;
              review_score_label?: string;
            };
          };
        }>;
      };
    };

    for (const item of data.response?.store_items ?? []) {
      if (typeof item.appid !== "number") continue;
      const tags = (item.tags ?? [])
        .map((t) => (typeof t.tagid === "number" ? tagMap.get(t.tagid) : undefined))
        .filter((name): name is string => Boolean(name));

      const filtered = item.reviews?.summary_filtered;
      result.set(item.appid, {
        tags,
        reviewScorePercent:
          typeof filtered?.percent_positive === "number"
            ? filtered.percent_positive
            : null,
        reviewDesc:
          typeof filtered?.review_score_label === "string"
            ? filtered.review_score_label
            : null,
      });
    }
  } catch {
    // Best-effort reviews & tags
  }

  return result;
}

export async function fetchSurpriseGamesForUser(params: {
  steamId: string;
  wishlistAppIds: number[];
  excludedAppIds?: number[];
  countryCode: string;
  minPriceCents: number;
  maxPriceCents: number;
  limit?: number;
}): Promise<{
  recommendations: SurpriseRecommendation[];
  basedOn: {
    libraryCount: number;
    wishlistCount: number;
    topTags: string[];
  };
}> {
  const {
    steamId,
    wishlistAppIds,
    excludedAppIds = [],
    countryCode,
    minPriceCents,
    maxPriceCents,
    limit = 6,
  } = params;

  const [ownedGames, popularPool, tagMap] = await Promise.all([
    fetchSteamOwnedGames(steamId),
    fetchPopularGamesInPriceRange(countryCode, minPriceCents, maxPriceCents, 60),
    fetchSpanishTagMap(),
  ]);

  const ownedSet = new Set(ownedGames.map((g) => g.appId));
  const wishlistSet = new Set(wishlistAppIds);
  const excludedSet = new Set(excludedAppIds);

  const topOwnedSeedIds = ownedGames.slice(0, 12).map((g) => g.appId);
  const topWishlistSeedIds = wishlistAppIds.slice(0, 12);
  const candidateIds = popularPool
    .filter(
      (g) =>
        !ownedSet.has(g.appId) &&
        !wishlistSet.has(g.appId) &&
        !excludedSet.has(g.appId),
    )
    .map((g) => g.appId);

  const uniqueBatchIds = Array.from(
    new Set([...topOwnedSeedIds, ...topWishlistSeedIds, ...candidateIds]),
  );

  const metadataMap = await fetchBatchTagsAndReviews(
    uniqueBatchIds,
    countryCode,
    tagMap,
  );

  const seeds: TagSeed[] = [];
  for (const game of ownedGames.slice(0, 12)) {
    const meta = metadataMap.get(game.appId);
    if (meta && meta.tags.length > 0) {
      seeds.push({
        tags: meta.tags,
        weight: Math.max(1, Math.min(10, Math.round(game.playtimeForever / 120) + 1)),
      });
    }
  }
  for (const appId of topWishlistSeedIds) {
    const meta = metadataMap.get(appId);
    if (meta && meta.tags.length > 0) {
      seeds.push({ tags: meta.tags, weight: 4 });
    }
  }

  const topTags = extractTopTags(seeds, 3);

  const candidates: SurpriseCandidate[] = popularPool.map((game, index) => {
    const meta = metadataMap.get(game.appId);
    return {
      ...game,
      tags: meta?.tags ?? [],
      reviewScorePercent: meta?.reviewScorePercent ?? null,
      reviewDesc: meta?.reviewDesc ?? null,
      popularityRank: index,
    };
  });

  const recommendations = selectSurpriseRecommendations({
    candidates,
    ownedAppIds: ownedSet,
    wishlistAppIds: wishlistSet,
    excludedAppIds: excludedSet,
    topTags,
    minPriceCents,
    maxPriceCents,
    limit,
    shuffle: true,
  });

  return {
    recommendations,
    basedOn: {
      libraryCount: ownedGames.length,
      wishlistCount: wishlistAppIds.length,
      topTags,
    },
  };
}

export async function fetchPopularGamesInPriceRange(
  countryCode: string,
  minPriceCents: number,
  maxPriceCents: number,
  limit = 8,
): Promise<SuggestedGame[]> {
  const cc = encodeURIComponent(countryCode.trim().toUpperCase() || "US");
  const url = `https://store.steampowered.com/api/featuredcategories?cc=${cc}&l=spanish`;

  try {
    const response = await fetch(url, { next: { revalidate: 1800 } });
    if (!response.ok) {
      return [];
    }

    const data = (await response.json()) as {
      top_sellers?: { items?: FeaturedCategoryItem[] };
      specials?: { items?: FeaturedCategoryItem[] };
      new_releases?: { items?: FeaturedCategoryItem[] };
    };

    const candidates = [
      ...(data.top_sellers?.items ?? []),
      ...(data.specials?.items ?? []),
      ...(data.new_releases?.items ?? []),
    ];

    const seen = new Set<number>();
    const results: SuggestedGame[] = [];

    for (const item of candidates) {
      if (
        typeof item.id !== "number" ||
        seen.has(item.id) ||
        typeof item.final_price !== "number" ||
        typeof item.name !== "string"
      ) {
        continue;
      }

      if (
        !filterWishlistItemByPrice(
          item.final_price,
          minPriceCents,
          maxPriceCents,
        )
      ) {
        continue;
      }

      seen.add(item.id);
      results.push({
        appId: item.id,
        name: item.name,
        headerImage:
          item.header_image ??
          item.large_capsule_image ??
          `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${item.id}/header.jpg`,
        priceCents: item.final_price,
        currency: item.currency ?? "USD",
        discountPercent: item.discount_percent ?? 0,
        storeUrl: `https://store.steampowered.com/app/${item.id}`,
      });

      if (results.length >= limit) {
        break;
      }
    }

    return results;
  } catch {
    return [];
  }
}
