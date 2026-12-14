import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { generateInviteCode } from "@/lib/draw";
import { prisma } from "@/lib/prisma";

interface CreateExchangeBody {
  title?: unknown;
  description?: unknown;
  minPriceCents?: unknown;
  maxPriceCents?: unknown;
  currency?: unknown;
  countryCode?: unknown;
  eventDate?: unknown;
  includeAdmin?: unknown;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const exchanges = await prisma.exchange.findMany({
    where: {
      OR: [
        { adminId: user.userId },
        { participants: { some: { userId: user.userId } } },
      ],
    },
    orderBy: { createdAt: "desc" },
    include: {
      admin: {
        select: {
          id: true,
          steamId: true,
          personaName: true,
          avatarUrl: true,
        },
      },
      _count: {
        select: {
          participants: true,
        },
      },
      participants: {
        where: { userId: user.userId },
        select: {
          id: true,
          confirmed: true,
          wishlistStatus: true,
          wishlistSyncedAt: true,
        },
      },
    },
  });

  const summary = exchanges.map(({ participants, _count, ...exchange }) => {
    const myParticipant = participants[0] ?? null;
    return {
      ...exchange,
      participantCount: _count.participants,
      isAdmin: exchange.adminId === user.userId,
      isParticipant: myParticipant !== null,
      myParticipant,
    };
  });

  return NextResponse.json({ exchanges: summary });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: CreateExchangeBody;
  try {
    body = (await request.json()) as CreateExchangeBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (title.length === 0 || title.length > 120) {
    return NextResponse.json(
      { error: "Title is required and must be at most 120 characters." },
      { status: 400 },
    );
  }

  const description =
    typeof body.description === "string"
      ? body.description.trim() || null
      : body.description == null
        ? null
        : undefined;
  if (description === undefined) {
    return NextResponse.json(
      { error: "Description must be a string." },
      { status: 400 },
    );
  }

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

  if (
    typeof body.maxPriceCents !== "number" ||
    !Number.isInteger(body.maxPriceCents) ||
    body.maxPriceCents < body.minPriceCents
  ) {
    return NextResponse.json(
      { error: "maxPriceCents must be an integer >= minPriceCents." },
      { status: 400 },
    );
  }

  const currency =
    typeof body.currency === "string" && body.currency.trim().length > 0
      ? body.currency.trim().toUpperCase()
      : "MXN";

  const countryCode =
    typeof body.countryCode === "string" && body.countryCode.trim().length > 0
      ? body.countryCode.trim().toUpperCase()
      : "MX";

  if (typeof body.eventDate !== "string" && !(body.eventDate instanceof Date)) {
    return NextResponse.json(
      { error: "eventDate is required." },
      { status: 400 },
    );
  }

  const eventDate = new Date(body.eventDate);
  if (Number.isNaN(eventDate.getTime())) {
    return NextResponse.json(
      { error: "eventDate must be a valid date." },
      { status: 400 },
    );
  }

  const includeAdmin = body.includeAdmin === true;

  let code = generateInviteCode(8);
  for (let attempt = 0; attempt < 5; attempt++) {
    const existing = await prisma.exchange.findUnique({
      where: { code },
      select: { id: true },
    });
    if (!existing) {
      break;
    }
    code = generateInviteCode(8);
  }

  const exchange = await prisma.exchange.create({
    data: {
      code,
      title,
      description,
      minPriceCents: body.minPriceCents,
      maxPriceCents: body.maxPriceCents,
      currency,
      countryCode,
      eventDate,
      adminId: user.userId,
      ...(includeAdmin
        ? {
            participants: {
              create: {
                userId: user.userId,
                confirmed: true,
              },
            },
          }
        : {}),
    },
    include: {
      admin: {
        select: {
          id: true,
          steamId: true,
          personaName: true,
          avatarUrl: true,
        },
      },
      _count: {
        select: { participants: true },
      },
    },
  });

  return NextResponse.json({ exchange }, { status: 201 });
}
