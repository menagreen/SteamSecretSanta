export interface WishlistItemPreference {
  appId: number;
  isFavorite: boolean;
  isHidden: boolean;
}

export type WishlistSyncStatus = "SYNCED" | "EMPTY" | "PRIVATE" | "ERROR";

export function shouldReplaceWishlistForStatus(status: WishlistSyncStatus): boolean {
  return status === "SYNCED" || status === "EMPTY";
}

export function buildWishlistSyncCreateData<T extends { appId: number }>(
  participantId: string,
  incomingItems: readonly T[],
  existingItems: readonly WishlistItemPreference[],
): Array<T & WishlistItemPreference & { participantId: string }> {
  const preferencesByAppId = new Map(
    existingItems.map((item) => [item.appId, item]),
  );

  return incomingItems.map((item) => {
    const preferences = preferencesByAppId.get(item.appId);
    return {
      ...item,
      participantId,
      isFavorite: preferences?.isFavorite ?? false,
      isHidden: preferences?.isHidden ?? false,
    };
  });
}
