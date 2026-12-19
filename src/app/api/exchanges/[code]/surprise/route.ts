import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fetchSurpriseGamesForUser } from "@/lib/steam";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { code } = await context.params;
  const normalizedCode = code.trim().toUpperCase();

  const exchange = await prisma.exchange.findUnique({
    where: { code: normalizedCode },
    select: {
      id: true,
      countryCode: true,
      minPriceCents: true,
      maxPriceCents: true,
      currency: true,
    },
  });

  if (!exchange) {
    return NextResponse.json({ error: "Exchange not found" }, { status: 404 });
  }

  const participant = await prisma.participant.findUnique({
    where: {
      exchangeId_userId: {
        exchangeId: exchange.id,
        userId: user.userId,
      },
    },
    select: {
      wishlistItems: {
        select: { appId: true },
      },
    },
  });

  const wishlistAppIds = participant
    ? participant.wishlistItems.map((item) => item.appId)
    : [];

  const result = await fetchSurpriseGamesForUser({
    steamId: user.steamId,
    wishlistAppIds,
    countryCode: exchange.countryCode,
    minPriceCents: exchange.minPriceCents,
    maxPriceCents: exchange.maxPriceCents,
    limit: 6,
  });

  return NextResponse.json({
    ...result,
    currency: exchange.currency,
  });
}
