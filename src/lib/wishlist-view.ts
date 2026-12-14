export interface BudgetWishlistItem {
  eligible: boolean;
  priceCents: number | null;
}

export function getWishlistPage<T extends BudgetWishlistItem>(
  items: readonly T[],
  showOutOfBudget: boolean,
  requestedPage: number,
  pageSize = 20,
): { items: T[]; page: number; pageCount: number; totalCount: number } {
  const filtered = items
    .filter((item) => showOutOfBudget || item.eligible)
    .slice()
    .sort((a, b) => {
      if (a.priceCents === null) return b.priceCents === null ? 0 : 1;
      if (b.priceCents === null) return -1;
      return a.priceCents - b.priceCents;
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
