import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fetchPopularGamesInPriceRange } from "@/lib/steam";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  const normalizedCode = code.trim().toUpperCase();

  const exchange = await prisma.exchange.findUnique({
    where: { code: normalizedCode },
    select: {
      countryCode: true,
      minPriceCents: true,
      maxPriceCents: true,
      currency: true,
    },
  });

  if (!exchange) {
    return NextResponse.json({ error: "Exchange not found" }, { status: 404 });
  }

  const suggestions = await fetchPopularGamesInPriceRange(
    exchange.countryCode,
    exchange.minPriceCents,
    exchange.maxPriceCents,
    8,
  );

  return NextResponse.json({
    suggestions,
    currency: exchange.currency,
  });
}
