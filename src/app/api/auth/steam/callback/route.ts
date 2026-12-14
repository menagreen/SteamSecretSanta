import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fetchSteamProfile, verifySteamOpenIdCallback } from "@/lib/steam";

const REDIRECT_COOKIE_NAME = "steam_auth_redirect";

function getSafeRedirectPath(raw: string | undefined): string {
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

function clearRedirectCookie(response: NextResponse): void {
  response.cookies.set(REDIRECT_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function GET(request: NextRequest) {
  const origin = getAppOrigin(request);
  const cookieStore = await cookies();
  const redirectPath = getSafeRedirectPath(
    cookieStore.get(REDIRECT_COOKIE_NAME)?.value,
  );

  try {
    const steamId = await verifySteamOpenIdCallback(request.nextUrl.searchParams);
    if (!steamId) {
      const errorResponse = NextResponse.redirect(
        `${origin}/?auth_error=steam_verification_failed`,
      );
      clearRedirectCookie(errorResponse);
      return errorResponse;
    }

    const profile = await fetchSteamProfile(steamId);

    const user = await prisma.user.upsert({
      where: { steamId: profile.steamId },
      update: {
        personaName: profile.personaName,
        avatarUrl: profile.avatarUrl,
        profileUrl: profile.profileUrl,
      },
      create: {
        steamId: profile.steamId,
        personaName: profile.personaName,
        avatarUrl: profile.avatarUrl,
        profileUrl: profile.profileUrl,
      },
    });

    await setSessionCookie({
      userId: user.id,
      steamId: user.steamId,
      personaName: user.personaName,
      avatarUrl: user.avatarUrl,
    });

    const response = NextResponse.redirect(`${origin}${redirectPath}`);
    clearRedirectCookie(response);
    return response;
  } catch {
    const errorResponse = NextResponse.redirect(
      `${origin}/?auth_error=steam_callback_error`,
    );
    clearRedirectCookie(errorResponse);
    return errorResponse;
  }
}
