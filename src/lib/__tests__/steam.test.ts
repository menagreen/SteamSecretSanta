import { describe, expect, it } from "vitest";
import {
  STEAM_OPENID_ENDPOINT,
  buildSteamOpenIdLoginUrl,
  extractSteamIdFromClaimedId,
  filterWishlistItemByPrice,
} from "../steam";

describe("buildSteamOpenIdLoginUrl", () => {
  it("builds a valid Steam OpenID 2.0 checkid_setup URL", () => {
    const returnTo = "https://example.com/api/auth/steam/callback";
    const realm = "https://example.com";

    const urlString = buildSteamOpenIdLoginUrl(returnTo, realm);
    const parsed = new URL(urlString);

    expect(`${parsed.origin}${parsed.pathname}`).toBe(STEAM_OPENID_ENDPOINT);
    expect(parsed.searchParams.get("openid.ns")).toBe(
      "http://specs.openid.net/auth/2.0",
    );
    expect(parsed.searchParams.get("openid.mode")).toBe("checkid_setup");
    expect(parsed.searchParams.get("openid.return_to")).toBe(returnTo);
    expect(parsed.searchParams.get("openid.realm")).toBe(realm);
    expect(parsed.searchParams.get("openid.identity")).toBe(
      "http://specs.openid.net/auth/2.0/identifier_select",
    );
    expect(parsed.searchParams.get("openid.claimed_id")).toBe(
      "http://specs.openid.net/auth/2.0/identifier_select",
    );
  });
});

describe("extractSteamIdFromClaimedId", () => {
  it("extracts a 17-digit SteamID64 from a valid HTTPS claimed_id", () => {
    expect(
      extractSteamIdFromClaimedId(
        "https://steamcommunity.com/openid/id/76561198012345678",
      ),
    ).toBe("76561198012345678");
  });

  it("extracts a 17-digit SteamID64 with trailing slash or HTTP", () => {
    expect(
      extractSteamIdFromClaimedId(
        "http://steamcommunity.com/openid/id/76561198012345678/",
      ),
    ).toBe("76561198012345678");
  });

  it("returns null for invalid, short, or non-Steam claimed_id values", () => {
    expect(extractSteamIdFromClaimedId(null)).toBeNull();
    expect(extractSteamIdFromClaimedId(undefined)).toBeNull();
    expect(extractSteamIdFromClaimedId("")).toBeNull();
    expect(
      extractSteamIdFromClaimedId("https://steamcommunity.com/openid/id/12345"),
    ).toBeNull();
    expect(
      extractSteamIdFromClaimedId(
        "https://evil.example.com/openid/id/76561198012345678",
      ),
    ).toBeNull();
  });
});

describe("filterWishlistItemByPrice", () => {
  it("returns true when price is within inclusive bounds", () => {
    expect(filterWishlistItemByPrice(10000, 10000, 30000)).toBe(true);
    expect(filterWishlistItemByPrice(20000, 10000, 30000)).toBe(true);
    expect(filterWishlistItemByPrice(30000, 10000, 30000)).toBe(true);
  });

  it("returns false when price is outside bounds", () => {
    expect(filterWishlistItemByPrice(9999, 10000, 30000)).toBe(false);
    expect(filterWishlistItemByPrice(30001, 10000, 30000)).toBe(false);
  });

  it("returns false for null, negative, or non-finite prices", () => {
    expect(filterWishlistItemByPrice(null, 0, 30000)).toBe(false);
    expect(filterWishlistItemByPrice(-100, -500, 30000)).toBe(false);
    expect(filterWishlistItemByPrice(Number.NaN, 0, 30000)).toBe(false);
  });
});
