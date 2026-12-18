import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { generateSecretSantaAssignments } from "@/lib/draw";
import { prisma } from "@/lib/prisma";

class DrawConflictError extends Error {}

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

  if (exchange.adminId !== user.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (exchange.drawnAt) {
    return NextResponse.json(
      { error: "The draw has already been completed for this exchange." },
      { status: 409 },
    );
  }

  const confirmedParticipants = await prisma.participant.findMany({
    where: {
      exchangeId: exchange.id,
      confirmed: true,
    },
    select: { id: true },
  });

  if (confirmedParticipants.length < 2) {
    return NextResponse.json(
      { error: "At least 2 confirmed participants are required to run the draw." },
      { status: 400 },
    );
  }

  const assignments = generateSecretSantaAssignments(
    confirmedParticipants.map((p) => p.id),
  );
  const drawnAt = new Date();

  try {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.exchange.updateMany({
        where: {
          id: exchange.id,
          drawnAt: null,
        },
        data: {
          drawnAt,
          registrationOpen: false,
        },
      });

      if (updated.count === 0) {
        throw new DrawConflictError("The draw has already been completed.");
      }

      await tx.assignment.createMany({
        data: assignments.map((a) => ({
          exchangeId: exchange.id,
          giverParticipantId: a.giverParticipantId,
          receiverParticipantId: a.receiverParticipantId,
        })),
      });
    });
  } catch (error) {
    if (error instanceof DrawConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  return NextResponse.json({
    drawnAt,
    assignmentCount: assignments.length,
  });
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

  if (exchange.adminId !== user.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (exchange.drawnAt === null) {
    return NextResponse.json(
      { error: "No draw has been completed for this exchange." },
      { status: 409 },
    );
  }

  let deletedCount = 0;

  try {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.exchange.updateMany({
        where: {
          id: exchange.id,
          drawnAt: { not: null },
        },
        data: {
          drawnAt: null,
          registrationOpen: true,
        },
      });

      if (updated.count === 0) {
        throw new DrawConflictError("The draw has already been canceled.");
      }

      const deleted = await tx.assignment.deleteMany({
        where: { exchangeId: exchange.id },
      });
      deletedCount = deleted.count;
    });
  } catch (error) {
    if (error instanceof DrawConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  return NextResponse.json({
    canceled: true,
    deletedAssignments: deletedCount,
  });
}
