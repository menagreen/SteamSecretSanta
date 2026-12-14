import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncParticipantWishlist } from "@/lib/wishlist-sync";

interface SyncBody {
  participantId?: unknown;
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
  });

  if (!exchange) {
    return NextResponse.json({ error: "Exchange not found" }, { status: 404 });
  }

  let requestedParticipantId: string | undefined;
  try {
    const text = await request.text();
    if (text.trim().length > 0) {
      const body = JSON.parse(text) as SyncBody;
      if (body.participantId !== undefined) {
        if (typeof body.participantId !== "string" || body.participantId.trim().length === 0) {
          return NextResponse.json(
            { error: "participantId must be a non-empty string." },
            { status: 400 },
          );
        }
        requestedParticipantId = body.participantId.trim();
      }
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  let targetParticipantId: string;
  let targetSteamId: string;

  if (requestedParticipantId) {
    const participant = await prisma.participant.findFirst({
      where: {
        id: requestedParticipantId,
        exchangeId: exchange.id,
      },
      include: {
        user: {
          select: { id: true, steamId: true },
        },
      },
    });

    if (!participant) {
      return NextResponse.json(
        { error: "Participant not found in this exchange." },
        { status: 404 },
      );
    }

    if (
      participant.userId !== user.userId &&
      exchange.adminId !== user.userId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    targetParticipantId = participant.id;
    targetSteamId = participant.user.steamId;
  } else {
    const participant = await prisma.participant.findUnique({
      where: {
        exchangeId_userId: {
          exchangeId: exchange.id,
          userId: user.userId,
        },
      },
    });

    if (!participant) {
      return NextResponse.json(
        { error: "You are not a participant in this exchange." },
        { status: 404 },
      );
    }

    targetParticipantId = participant.id;
    targetSteamId = user.steamId;
  }

  const syncResult = await syncParticipantWishlist({
    participantId: targetParticipantId,
    steamId: targetSteamId,
    countryCode: exchange.countryCode,
    minPriceCents: exchange.minPriceCents,
    maxPriceCents: exchange.maxPriceCents,
  });

  return NextResponse.json(syncResult);
}
