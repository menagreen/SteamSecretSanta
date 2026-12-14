import { prisma } from "@/lib/prisma";
import { fetchSteamWishlistWithPrices } from "@/lib/steam";

export interface SyncParticipantWishlistParams {
  participantId: string;
  steamId: string;
  countryCode: string;
  minPriceCents: number;
  maxPriceCents: number;
}

export async function syncParticipantWishlist({
  participantId,
  steamId,
  countryCode,
  minPriceCents,
  maxPriceCents,
}: SyncParticipantWishlistParams) {
  const result = await fetchSteamWishlistWithPrices(steamId, {
    countryCode,
    minPriceCents,
    maxPriceCents,
  });

  const now = new Date();

  const updatedParticipant = await prisma.$transaction(async (tx) => {
    await tx.wishlistItem.deleteMany({
      where: { participantId },
    });

    if (result.items.length > 0) {
      await tx.wishlistItem.createMany({
        data: result.items.map((item) => ({
          participantId,
          appId: item.appId,
          name: item.name,
          headerImage: item.headerImage,
          priceCents: item.priceCents,
          currency: item.currency,
          formattedPrice: item.formattedPrice,
          discountPercent: item.discountPercent,
          eligible: item.eligible,
          storeUrl: item.storeUrl,
        })),
      });
    }

    return tx.participant.update({
      where: { id: participantId },
      data: {
        wishlistStatus: result.status,
        wishlistSyncedAt: now,
      },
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
        wishlistItems: {
          orderBy: [{ eligible: "desc" }, { priceCents: "asc" }],
        },
      },
    });
  });

  const eligibleCount = result.items.filter((item) => item.eligible).length;

  return {
    participant: updatedParticipant,
    eligibleCount,
    totalCount: result.items.length,
    status: result.status,
  };
}
