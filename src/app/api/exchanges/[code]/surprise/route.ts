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

  const [participant, allExchangeWishlistItems, dismissedRows] =
    await Promise.all([
      prisma.participant.findUnique({
        where: {
          exchangeId_userId: {
            exchangeId: exchange.id,
            userId: user.userId,
          },
        },
        select: { id: true },
      }),
      prisma.wishlistItem.findMany({
        where: {
          participant: {
            exchangeId: exchange.id,
          },
        },
        select: {
          appId: true,
          participantId: true,
        },
      }),
      prisma.dismissedRecommendation.findMany({
        where: { userId: user.userId },
        select: { appId: true },
      }),
    ]);

  const myWishlistAppIds = participant
    ? allExchangeWishlistItems
        .filter((item) => item.participantId === participant.id)
        .map((item) => item.appId)
    : [];

  const excludedAppIds = [
    ...allExchangeWishlistItems.map((item) => item.appId),
    ...dismissedRows.map((row) => row.appId),
  ];

  const result = await fetchSurpriseGamesForUser({
    steamId: user.steamId,
    wishlistAppIds: myWishlistAppIds,
    excludedAppIds,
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

export async function POST(
  request: NextRequest,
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
    select: { id: true },
  });

  if (!exchange) {
    return NextResponse.json({ error: "Exchange not found" }, { status: 404 });
  }

  let body: { appId?: unknown };
  try {
    body = (await request.json()) as { appId?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const appId = typeof body.appId === "number" ? body.appId : NaN;
  if (!Number.isInteger(appId) || appId <= 0) {
    return NextResponse.json(
      { error: "appId must be a positive integer." },
      { status: 400 },
    );
  }

  await prisma.dismissedRecommendation.upsert({
    where: {
      userId_appId: {
        userId: user.userId,
        appId,
      },
    },
    update: {},
    create: {
      userId: user.userId,
      appId,
    },
  });

  return NextResponse.json({ dismissed: true, appId });
}
