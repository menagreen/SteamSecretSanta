import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface PatchWishlistItemBody {
  isFavorite?: unknown;
  isHidden?: unknown;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ code: string; itemId: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { code, itemId } = await context.params;
  const normalizedCode = code.trim().toUpperCase();

  const item = await prisma.wishlistItem.findUnique({
    where: { id: itemId },
    include: {
      participant: {
        include: {
          exchange: {
            select: { id: true, code: true },
          },
        },
      },
    },
  });

  if (!item || item.participant.exchange.code !== normalizedCode) {
    return NextResponse.json(
      { error: "Wishlist item not found" },
      { status: 404 },
    );
  }

  if (item.participant.userId !== user.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: PatchWishlistItemBody = {};
  try {
    const raw = await request.text();
    if (raw) {
      body = JSON.parse(raw) as PatchWishlistItemBody;
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.isFavorite !== undefined && typeof body.isFavorite !== "boolean") {
    return NextResponse.json(
      { error: "isFavorite must be a boolean." },
      { status: 400 },
    );
  }

  if (body.isHidden !== undefined && typeof body.isHidden !== "boolean") {
    return NextResponse.json({ error: "isHidden must be a boolean." }, { status: 400 });
  }

  const nextIsFavorite =
    typeof body.isFavorite === "boolean" ? body.isFavorite : !item.isFavorite;

  const updated = await prisma.wishlistItem.update({
    where: { id: item.id },
    data: {
      ...(body.isFavorite !== undefined ? { isFavorite: nextIsFavorite } : {}),
      ...(typeof body.isHidden === "boolean" ? { isHidden: body.isHidden } : {}),
    },
  });

  return NextResponse.json({ item: updated });
}
