export interface CurrencyCountryOption {
  currency: string;
  countryCode: string;
  label: string;
  symbol: string;
}

export const CURRENCY_COUNTRY_OPTIONS: CurrencyCountryOption[] = [
  { currency: "MXN", countryCode: "MX", label: "MXN (México)", symbol: "$" },
  { currency: "USD", countryCode: "US", label: "USD (Estados Unidos)", symbol: "$" },
  { currency: "EUR", countryCode: "ES", label: "EUR (España)", symbol: "€" },
  { currency: "ARS", countryCode: "AR", label: "ARS (Argentina)", symbol: "$" },
  { currency: "CLP", countryCode: "CL", label: "CLP (Chile)", symbol: "$" },
  { currency: "COP", countryCode: "CO", label: "COP (Colombia)", symbol: "$" },
];

export function formatPriceCents(cents: number, currency: string): string {
  const amount = cents / 100;
  try {
    const formatted = new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: currency || "MXN",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
    return `${formatted} ${currency}`;
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export function formatEventDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return "Fecha por definir";
  }
  return new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatWishlistStatus(status: string): string {
  switch (status) {
    case "SYNCED":
      return "Sincronizada";
    case "PRIVATE":
      return "Privada en Steam";
    case "EMPTY":
      return "Lista vacía";
    case "ERROR":
      return "Error al leer";
    default:
      return "Pendiente";
  }
}
