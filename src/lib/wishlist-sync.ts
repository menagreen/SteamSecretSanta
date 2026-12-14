import { prisma } from "@/lib/prisma";
import { fetchSteamWishlistWithPrices } from "@/lib/steam";
import { buildWishlistSyncCreateData, shouldReplaceWishlistForStatus } from "@/lib/wishlist-sync-state";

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
    const existingItems = await tx.wishlistItem.findMany({
      where: { participantId },
      select: { appId: true, isFavorite: true, isHidden: true },
    });

    if (shouldReplaceWishlistForStatus(result.status)) {
      await tx.wishlistItem.deleteMany({
        where: { participantId },
      });

      if (result.items.length > 0) {
        await tx.wishlistItem.createMany({
          data: buildWishlistSyncCreateData(participantId, result.items, existingItems),
        });
      }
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
          orderBy: [
            { isFavorite: "desc" },
            { eligible: "desc" },
            { priceCents: "asc" },
          ],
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
