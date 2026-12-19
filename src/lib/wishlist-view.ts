export interface BudgetWishlistItem {
  eligible: boolean;
  priceCents: number | null;
}

export function getWishlistPage<T extends BudgetWishlistItem>(
  items: readonly T[],
  showOutOfBudget: boolean,
  requestedPage: number,
  pageSize = 10,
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
  const safePageSize = Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 10;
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

export type PaginationItem = number | "ellipsis";

export function getPaginationItems(
  currentPage: number,
  pageCount: number,
): PaginationItem[] {
  if (pageCount <= 0) return [];
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const clamped = Math.min(Math.max(1, Math.floor(currentPage)), pageCount);
  const items: PaginationItem[] = [1];

  const windowStart = Math.max(2, clamped - 1);
  const windowEnd = Math.min(pageCount - 1, clamped + 1);

  if (windowStart > 2) {
    items.push("ellipsis");
  }

  for (let page = windowStart; page <= windowEnd; page++) {
    items.push(page);
  }

  if (windowEnd < pageCount - 1) {
    items.push("ellipsis");
  }

  items.push(pageCount);
  return items;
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
  pageSize = 10,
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
