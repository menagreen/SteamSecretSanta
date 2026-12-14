export interface WishlistItemPreference {
  appId: number;
  isFavorite: boolean;
  isHidden: boolean;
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
