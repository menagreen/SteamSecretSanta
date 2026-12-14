import { NextRequest, NextResponse } from "next/server";
import { buildSteamOpenIdLoginUrl } from "@/lib/steam";

const REDIRECT_COOKIE_NAME = "steam_auth_redirect";
const REDIRECT_COOKIE_MAX_AGE_SECONDS = 300; // 5 minutes

function getSafeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/";
  }
  return raw;
}

function getAppOrigin(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return request.nextUrl.origin;
}

export async function GET(request: NextRequest) {
  const redirectPath = getSafeRedirectPath(
    request.nextUrl.searchParams.get("redirect"),
  );
  const origin = getAppOrigin(request);
  const returnTo = `${origin}/api/auth/steam/callback`;
  const steamLoginUrl = buildSteamOpenIdLoginUrl(returnTo, origin);

  const response = NextResponse.redirect(steamLoginUrl);
  response.cookies.set(REDIRECT_COOKIE_NAME, redirectPath, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: REDIRECT_COOKIE_MAX_AGE_SECONDS,
  });

  return response;
}
