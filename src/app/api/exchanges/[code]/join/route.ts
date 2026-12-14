import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncParticipantWishlist } from "@/lib/wishlist-sync";

export async function POST(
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
  });

  if (!exchange) {
    return NextResponse.json({ error: "Exchange not found" }, { status: 404 });
  }

  if (exchange.drawnAt) {
    return NextResponse.json(
      { error: "Cannot join an exchange after the draw has been completed." },
      { status: 409 },
    );
  }

  if (!exchange.registrationOpen) {
    return NextResponse.json(
      { error: "Registration is closed for this exchange." },
      { status: 409 },
    );
  }

  const participant = await prisma.participant.upsert({
    where: {
      exchangeId_userId: {
        exchangeId: exchange.id,
        userId: user.userId,
      },
    },
    update: {},
    create: {
      exchangeId: exchange.id,
      userId: user.userId,
      confirmed: true,
    },
  });

  const syncResult = await syncParticipantWishlist({
    participantId: participant.id,
    steamId: user.steamId,
    countryCode: exchange.countryCode,
    minPriceCents: exchange.minPriceCents,
    maxPriceCents: exchange.maxPriceCents,
  });

  return NextResponse.json(syncResult);
}

export async function DELETE(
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
  });

  if (!exchange) {
    return NextResponse.json({ error: "Exchange not found" }, { status: 404 });
  }

  if (exchange.drawnAt) {
    return NextResponse.json(
      { error: "Cannot leave an exchange after the draw has been completed." },
      { status: 409 },
    );
  }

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

  await prisma.participant.delete({
    where: { id: participant.id },
  });

  return NextResponse.json({ success: true });
}
