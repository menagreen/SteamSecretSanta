import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const USER_PUBLIC_SELECT = {
  id: true,
  steamId: true,
  personaName: true,
  avatarUrl: true,
  profileUrl: true,
} as const;

interface PatchExchangeBody {
  registrationOpen?: unknown;
  title?: unknown;
  description?: unknown;
  minPriceCents?: unknown;
  maxPriceCents?: unknown;
  eventDate?: unknown;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  const normalizedCode = code.trim().toUpperCase();

  const exchange = await prisma.exchange.findUnique({
    where: { code: normalizedCode },
    include: {
      admin: {
        select: USER_PUBLIC_SELECT,
      },
      participants: {
        orderBy: { createdAt: "asc" },
        include: {
          user: {
            select: USER_PUBLIC_SELECT,
          },
          wishlistItems: {
            select: {
              id: true,
              eligible: true,
              isHidden: true,
            },
          },
        },
      },
    },
  });

  if (!exchange) {
    return NextResponse.json({ error: "Exchange not found" }, { status: 404 });
  }

  const sessionUser = await getSessionUser();
  const isAdmin = sessionUser?.userId === exchange.adminId;
  const myParticipant = sessionUser
    ? exchange.participants.find((p) => p.userId === sessionUser.userId) ?? null
    : null;

  const formattedParticipants = exchange.participants.map(
    ({ wishlistItems, ...participant }) => ({
      ...participant,
      wishlistCount: wishlistItems.filter((item) => !item.isHidden).length,
      eligibleWishlistCount: wishlistItems.filter((item) => !item.isHidden && item.eligible).length,
    }),
  );

  const myWishlistItems = myParticipant
    ? await prisma.wishlistItem.findMany({
        where: { participantId: myParticipant.id },
        orderBy: [
          { isFavorite: "desc" },
          { eligible: "desc" },
          { priceCents: "asc" },
        ],
      })
    : undefined;

  let myAssignment = null;
  let myIncomingGiftStatus:
    | { giftScheduled: boolean; giftScheduledAt: Date | null }
    | undefined = undefined;
  let allAssignments = undefined;

  if (exchange.drawnAt && sessionUser) {
    if (isAdmin) {
      allAssignments = await prisma.assignment.findMany({
        where: { exchangeId: exchange.id },
        include: {
          giver: {
            include: {
              user: { select: USER_PUBLIC_SELECT },
            },
          },
          receiver: {
            include: {
              user: { select: USER_PUBLIC_SELECT },
              wishlistItems: {
                where: { isHidden: false },
                orderBy: [
                  { isFavorite: "desc" },
                  { eligible: "desc" },
                  { priceCents: "asc" },
                ],
              },
            },
          },
        },
      });
    }

    if (myParticipant) {
      const assignment = await prisma.assignment.findUnique({
        where: { giverParticipantId: myParticipant.id },
        include: {
          receiver: {
            include: {
              user: { select: USER_PUBLIC_SELECT },
              wishlistItems: {
                where: { isHidden: false },
                orderBy: [
                  { isFavorite: "desc" },
                  { eligible: "desc" },
                  { priceCents: "asc" },
                ],
              },
            },
          },
        },
      });

      if (assignment) {
        myAssignment = {
          id: assignment.id,
          giftScheduled: assignment.giftScheduled,
          giftScheduledAt: assignment.giftScheduledAt,
          receiver: assignment.receiver,
        };
      }

      const incoming = await prisma.assignment.findUnique({
        where: { receiverParticipantId: myParticipant.id },
        select: {
          giftScheduled: true,
          giftScheduledAt: true,
        },
      });

      myIncomingGiftStatus = {
        giftScheduled: Boolean(incoming?.giftScheduled),
        giftScheduledAt: incoming?.giftScheduledAt ?? null,
      };
    }
  }

  const { participants: _rawParticipants, ...exchangeBase } = exchange;

  return NextResponse.json({
    exchange: {
      ...exchangeBase,
      participants: formattedParticipants,
      isAdmin,
      isParticipant: myParticipant !== null,
      myParticipantId: myParticipant?.id ?? null,
      ...(myWishlistItems !== undefined ? { myWishlistItems } : {}),
      ...(myAssignment !== null ? { myAssignment } : {}),
      ...(myIncomingGiftStatus !== undefined ? { myIncomingGiftStatus } : {}),
      ...(allAssignments !== undefined ? { allAssignments } : {}),
    },
  });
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

  if (exchange.adminId !== user.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: PatchExchangeBody;
  try {
    body = (await request.json()) as PatchExchangeBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const hasPriceChange =
    body.minPriceCents !== undefined || body.maxPriceCents !== undefined;
  if (exchange.drawnAt && hasPriceChange) {
    return NextResponse.json(
      { error: "Cannot change price range after the draw has been completed." },
      { status: 409 },
    );
  }

  const data: {
    registrationOpen?: boolean;
    title?: string;
    description?: string | null;
    minPriceCents?: number;
    maxPriceCents?: number;
    eventDate?: Date;
  } = {};

  if (body.registrationOpen !== undefined) {
    if (typeof body.registrationOpen !== "boolean") {
      return NextResponse.json(
        { error: "registrationOpen must be a boolean." },
        { status: 400 },
      );
    }
    data.registrationOpen = body.registrationOpen;
  }

  if (body.title !== undefined) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (title.length === 0 || title.length > 120) {
      return NextResponse.json(
        { error: "Title must be a non-empty string up to 120 characters." },
        { status: 400 },
      );
    }
    data.title = title;
  }

  if (body.description !== undefined) {
    if (body.description === null) {
      data.description = null;
    } else if (typeof body.description === "string") {
      data.description = body.description.trim() || null;
    } else {
      return NextResponse.json(
        { error: "Description must be a string or null." },
        { status: 400 },
      );
    }
  }

  let nextMin = exchange.minPriceCents;
  let nextMax = exchange.maxPriceCents;

  if (body.minPriceCents !== undefined) {
    if (
      typeof body.minPriceCents !== "number" ||
      !Number.isInteger(body.minPriceCents) ||
      body.minPriceCents < 0
    ) {
      return NextResponse.json(
        { error: "minPriceCents must be a non-negative integer." },
        { status: 400 },
      );
    }
    nextMin = body.minPriceCents;
    data.minPriceCents = nextMin;
  }

  if (body.maxPriceCents !== undefined) {
    if (
      typeof body.maxPriceCents !== "number" ||
      !Number.isInteger(body.maxPriceCents) ||
      body.maxPriceCents < 0
    ) {
      return NextResponse.json(
        { error: "maxPriceCents must be a non-negative integer." },
        { status: 400 },
      );
    }
    nextMax = body.maxPriceCents;
    data.maxPriceCents = nextMax;
  }

  if (nextMax < nextMin) {
    return NextResponse.json(
      { error: "maxPriceCents must be >= minPriceCents." },
      { status: 400 },
    );
  }

  if (body.eventDate !== undefined) {
    if (typeof body.eventDate !== "string") {
      return NextResponse.json(
        { error: "eventDate must be a valid date string." },
        { status: 400 },
      );
    }
    const parsedDate = new Date(body.eventDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json(
        { error: "eventDate must be a valid date." },
        { status: 400 },
      );
    }
    data.eventDate = parsedDate;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const nextExchange = await tx.exchange.update({
      where: { id: exchange.id },
      data,
    });

    if (hasPriceChange) {
      await tx.wishlistItem.updateMany({
        where: {
          participant: { exchangeId: exchange.id },
          priceCents: { gte: nextMin, lte: nextMax },
        },
        data: { eligible: true },
      });
      await tx.wishlistItem.updateMany({
        where: {
          participant: { exchangeId: exchange.id },
          OR: [
            { priceCents: null },
            { priceCents: { lt: nextMin } },
            { priceCents: { gt: nextMax } },
          ],
        },
        data: { eligible: false },
      });
    }

    return nextExchange;
  });

  return NextResponse.json({ exchange: updated });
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
    select: {
      id: true,
      adminId: true,
    },
  });

  if (!exchange) {
    return NextResponse.json({ error: "Exchange not found" }, { status: 404 });
  }

  if (exchange.adminId !== user.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.exchange.delete({
    where: { id: exchange.id },
  });

  return NextResponse.json({ deleted: true });
}
