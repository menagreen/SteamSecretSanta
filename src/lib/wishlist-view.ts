export interface BudgetWishlistItem {
  eligible: boolean;
  priceCents: number | null;
}

export function getWishlistPage<T extends BudgetWishlistItem>(
  items: readonly T[],
  showOutOfBudget: boolean,
  requestedPage: number,
  pageSize = 20,
  sortDirection: "asc" | "desc" = "asc",
  includeHidden = false,
): { items: T[]; page: number; pageCount: number; totalCount: number } {
  const filtered = items
    .filter((item) => (showOutOfBudget || item.eligible) &&
      (includeHidden || !("isHidden" in item && item.isHidden)))
    .slice()
    .sort((a, b) => {
      if (a.priceCents === null) return b.priceCents === null ? 0 : 1;
      if (b.priceCents === null) return -1;
      return sortDirection === "desc"
        ? b.priceCents - a.priceCents
        : a.priceCents - b.priceCents;
    });
  const safePageSize = Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 20;
  const pageCount = Math.ceil(filtered.length / safePageSize);
  const page = pageCount === 0
    ? 1
    : Math.min(Math.max(1, Math.floor(requestedPage)), pageCount);

  return {
    items: filtered.slice((page - 1) * safePageSize, page * safePageSize),
    page,
    pageCount,
    totalCount: filtered.length,
  };
}

export function shouldShowWishlistSuggestions<T>(items: readonly T[]): boolean {
  return items.length === 0;
}

export function getOwnerWishlistPage<T extends BudgetWishlistItem & { isHidden?: boolean }>(
  items: readonly T[],
  showHidden: boolean,
  showOutOfBudget: boolean,
  requestedPage: number,
  sortDirection: "asc" | "desc",
  pageSize = 20,
): { items: T[]; page: number; pageCount: number; totalCount: number } {
  const selectedItems = items.filter((item) => Boolean(item.isHidden) === showHidden);
  return getWishlistPage(
    selectedItems,
    showHidden || showOutOfBudget,
    requestedPage,
    pageSize,
    sortDirection,
    showHidden,
  );
}
