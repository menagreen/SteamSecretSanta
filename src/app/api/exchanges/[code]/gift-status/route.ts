import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface PatchGiftStatusBody {
  giftScheduled?: unknown;
}

export async function PATCH(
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

  if (exchange.drawnAt === null) {
    return NextResponse.json(
      { error: "Draw has not been completed yet." },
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
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const assignment = await prisma.assignment.findUnique({
    where: { giverParticipantId: participant.id },
  });

  if (!assignment) {
    return NextResponse.json(
      { error: "Assignment not found" },
      { status: 404 },
    );
  }

  let body: PatchGiftStatusBody = {};
  try {
    const raw = await request.text();
    if (raw) {
      body = JSON.parse(raw) as PatchGiftStatusBody;
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    body.giftScheduled !== undefined &&
    typeof body.giftScheduled !== "boolean"
  ) {
    return NextResponse.json(
      { error: "giftScheduled must be a boolean." },
      { status: 400 },
    );
  }

  const nextValue =
    typeof body.giftScheduled === "boolean"
      ? body.giftScheduled
      : !assignment.giftScheduled;

  const updated = await prisma.assignment.update({
    where: { id: assignment.id },
    data: {
      giftScheduled: nextValue,
      giftScheduledAt: nextValue ? new Date() : null,
    },
  });

  return NextResponse.json({
    giftScheduled: updated.giftScheduled,
    giftScheduledAt: updated.giftScheduledAt,
  });
}
