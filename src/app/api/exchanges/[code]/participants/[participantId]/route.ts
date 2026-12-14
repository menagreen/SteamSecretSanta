import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface PatchParticipantBody {
  confirmed?: unknown;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ code: string; participantId: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { code, participantId } = await context.params;
  const normalizedCode = code.trim().toUpperCase();

  const exchange = await prisma.exchange.findUnique({
    where: { code: normalizedCode },
  });

  if (!exchange) {
    return NextResponse.json({ error: "Exchange not found" }, { status: 404 });
  }

  if (exchange.adminId !== user.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (exchange.drawnAt) {
    return NextResponse.json(
      { error: "Cannot modify participants after the draw has been completed." },
      { status: 409 },
    );
  }

  const participant = await prisma.participant.findFirst({
    where: {
      id: participantId,
      exchangeId: exchange.id,
    },
  });

  if (!participant) {
    return NextResponse.json(
      { error: "Participant not found in this exchange." },
      { status: 404 },
    );
  }

  let nextConfirmed = !participant.confirmed;
  try {
    const text = await request.text();
    if (text.trim().length > 0) {
      const body = JSON.parse(text) as PatchParticipantBody;
      if (body.confirmed !== undefined) {
        if (typeof body.confirmed !== "boolean") {
          return NextResponse.json(
            { error: "confirmed must be a boolean." },
            { status: 400 },
          );
        }
        nextConfirmed = body.confirmed;
      }
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const updated = await prisma.participant.update({
    where: { id: participant.id },
    data: { confirmed: nextConfirmed },
    include: {
      user: {
        select: {
          id: true,
          steamId: true,
          personaName: true,
          avatarUrl: true,
          profileUrl: true,
        },
      },
    },
  });

  return NextResponse.json({ participant: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ code: string; participantId: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { code, participantId } = await context.params;
  const normalizedCode = code.trim().toUpperCase();

  const exchange = await prisma.exchange.findUnique({
    where: { code: normalizedCode },
  });

  if (!exchange) {
    return NextResponse.json({ error: "Exchange not found" }, { status: 404 });
  }

  if (exchange.adminId !== user.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (exchange.drawnAt) {
    return NextResponse.json(
      { error: "Cannot remove participants after the draw has been completed." },
      { status: 409 },
    );
  }

  const participant = await prisma.participant.findFirst({
    where: {
      id: participantId,
      exchangeId: exchange.id,
    },
  });

  if (!participant) {
    return NextResponse.json(
      { error: "Participant not found in this exchange." },
      { status: 404 },
    );
  }

  await prisma.participant.delete({
    where: { id: participant.id },
  });

  return NextResponse.json({ success: true });
}
