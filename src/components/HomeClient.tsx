"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRight, Gift, RefreshCw } from "lucide-react";
import {
  CURRENCY_COUNTRY_OPTIONS,
  formatEventDate,
  formatPriceCents,
} from "@/lib/format";
import type { NavbarUser } from "@/components/Navbar";

export interface ExchangeSummary {
  id: string;
  code: string;
  title: string;
  description: string | null;
  minPriceCents: number;
  maxPriceCents: number;
  currency: string;
  countryCode: string;
  eventDate: string;
  registrationOpen: boolean;
  drawnAt: string | null;
  participantCount: number;
  isAdmin: boolean;
  isParticipant: boolean;
}

interface HomeClientProps {
  user: NavbarUser | null;
  initialExchanges: ExchangeSummary[];
}

export function HomeClient({ user, initialExchanges }: HomeClientProps) {
  const router = useRouter();
  const [exchanges, setExchanges] = useState<ExchangeSummary[]>(initialExchanges);
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [currencyKey, setCurrencyKey] = useState("MXN:MX");
  const [minPrice, setMinPrice] = useState("200");
  const [maxPrice, setMaxPrice] = useState("500");
  const [eventDate, setEventDate] = useState("2026-12-24");
  const [includeAdmin, setIncludeAdmin] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  if (!user) {
    return (
      <div className="w-full">
        {/* Bold non-split opening stage */}
        <section className="mx-auto max-w-5xl px-4 pt-14 pb-16 text-center sm:px-6 sm:pt-24 sm:pb-20">
          <h1 className="font-display mx-auto max-w-4xl text-[clamp(2.75rem,6.5vw,5.25rem)] leading-[0.95] font-semibold tracking-[-0.03em] text-[var(--forest)]">
            Regala juegos que de verdad quieran jugar
          </h1>
          <p className="text-step-body mx-auto mt-6 max-w-[54ch] text-[var(--text-muted)]">
            Organiza tu amigo secreto en Steam. Sincroniza listas de deseos,
            filtra juegos por presupuesto y realiza el sorteo sin revelar quién
            regala a quién.
          </p>
          <div className="mt-8 flex justify-center">
            <a
              href="/api/auth/steam/login"
              className="text-step-body ui-transition inline-flex items-center gap-2.5 rounded-md bg-[var(--crimson-surface)] px-6 py-3.5 font-semibold text-white hover:bg-[var(--crimson-hover)]"
            >
              <span>Iniciar sesión con Steam</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* Visual preview stage */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--reveal-bg)] px-6 py-8 text-[var(--reveal-ink)] sm:px-10 sm:py-10">
            <div className="flex flex-col gap-6 border-b border-white/15 pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-[1.5rem] leading-tight font-semibold tracking-[-0.02em]">
                  Intercambio Navideño del Escuadrón
                </h2>
                <p className="text-step-body mt-1.5 text-white/80">
                  Ejemplo de revelación privada tras el sorteo
                </p>
              </div>
              <div className="text-step-meta tabular-nums text-[var(--gold-on-dark)]">
                Presupuesto: $200.00 MXN a $500.00 MXN
              </div>
            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-3">
              <div className="border-t border-white/15 pt-4">
                <p className="text-step-body font-semibold">Hades II</p>
                <p className="text-step-meta tabular-nums mt-1 text-[var(--gold-on-dark)]">
                  $349.00 MXN
                </p>
                <p className="text-step-meta mt-2 text-white/75">
                  Dentro del presupuesto configurado
                </p>
              </div>
              <div className="border-t border-white/15 pt-4">
                <p className="text-step-body font-semibold">Balatro</p>
                <p className="text-step-meta tabular-nums mt-1 text-[var(--gold-on-dark)]">
                  $214.99 MXN (-15%)
                </p>
                <p className="text-step-meta mt-2 text-white/75">
                  Precio actualizado directo de Steam
                </p>
              </div>
              <div className="border-t border-white/15 pt-4">
                <p className="text-step-body font-semibold">Outer Wilds</p>
                <p className="text-step-meta tabular-nums mt-1 text-[var(--gold-on-dark)]">
                  $299.00 MXN
                </p>
                <p className="text-step-meta mt-2 text-white/75">
                  Enlace directo para enviar regalo
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="grid gap-10 md:grid-cols-3">
            <div className="border-t border-[var(--border)] pt-5">
              <h2 className="text-step-heading font-semibold text-[var(--text)]">
                Crea el intercambio
              </h2>
              <p className="text-step-body mt-2 text-[var(--text-muted)]">
                Define la fecha del evento, la moneda de tu país y el rango de
                precios. Comparte el enlace de invitación con tu grupo.
              </p>
            </div>
            <div className="border-t border-[var(--border)] pt-5">
              <h2 className="text-step-heading font-semibold text-[var(--text)]">
                Sincroniza listas de deseos
              </h2>
              <p className="text-step-body mt-2 text-[var(--text-muted)]">
                Cada participante entra con Steam y el sistema detecta qué
                juegos de su lista cumplen con el presupuesto acordado.
              </p>
            </div>
            <div className="border-t border-[var(--border)] pt-5">
              <h2 className="text-step-heading font-semibold text-[var(--text)]">
                Sortea en privado
              </h2>
              <p className="text-step-body mt-2 text-[var(--text-muted)]">
                Cuando todos estén confirmados, el organizador ejecuta el sorteo
                y cada persona ve únicamente a quién le toca regalar.
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  async function refreshExchanges() {
    setRefreshing(true);
    try {
      const response = await fetch("/api/exchanges", { cache: "no-store" });
      if (response.ok) {
        const data = (await response.json()) as { exchanges: ExchangeSummary[] };
        setExchanges(data.exchanges);
      }
    } finally {
      setRefreshing(false);
    }
  }

  function handleJoinSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) {
      setJoinError("Ingresa un código de invitación válido.");
      return;
    }
    setJoinError(null);
    router.push(`/exchange/${encodeURIComponent(cleaned)}`);
  }

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setCreateError("El título del intercambio es obligatorio.");
      return;
    }

    const parsedMin = Number(minPrice);
    const parsedMax = Number(maxPrice);
    if (!Number.isFinite(parsedMin) || parsedMin < 0) {
      setCreateError("El precio mínimo debe ser un número mayor o igual a 0.");
      return;
    }
    if (!Number.isFinite(parsedMax) || parsedMax < parsedMin) {
      setCreateError(
        "El precio máximo debe ser mayor o igual al precio mínimo.",
      );
      return;
    }
    if (!eventDate) {
      setCreateError("Selecciona la fecha del intercambio.");
      return;
    }

    const [currency, countryCode] = currencyKey.split(":");
    const minPriceCents = Math.round(parsedMin * 100);
    const maxPriceCents = Math.round(parsedMax * 100);

    setCreating(true);
    try {
      const response = await fetch("/api/exchanges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          description: description.trim() || null,
          minPriceCents,
          maxPriceCents,
          currency,
          countryCode,
          eventDate: new Date(`${eventDate}T12:00:00`).toISOString(),
          includeAdmin,
        }),
      });

      const data = (await response.json()) as {
        exchange?: { code: string };
        error?: string;
      };

      if (!response.ok || !data.exchange) {
        setCreateError(data.error ?? "No se pudo crear el intercambio.");
        return;
      }

      router.push(`/exchange/${data.exchange.code}`);
    } catch {
      setCreateError("Ocurrió un error de conexión al crear el intercambio.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-2 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[clamp(2rem,3.5vw,2.75rem)] leading-[1.05] font-semibold tracking-[-0.02em] text-[var(--forest)]">
            Tus intercambios
          </h1>
          <p className="text-step-body mt-1.5 text-[var(--text-muted)]">
            Crea un nuevo intercambio, únete con un código o revisa tus grupos
            activos.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshExchanges}
          disabled={refreshing}
          className="text-step-meta ui-transition inline-flex cursor-pointer items-center gap-1.5 self-start rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-medium text-[var(--text)] hover:border-[var(--text)] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>{refreshing ? "Actualizando..." : "Actualizar lista"}</span>
        </button>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        {/* Left column: Join by code + My exchanges */}
        <div className="space-y-8 lg:col-span-7">
          <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-step-heading font-semibold text-[var(--text)]">
              Unirse con código
            </h2>
            <p className="text-step-body mt-1 text-[var(--text-muted)]">
              Ingresa el código que compartió la persona organizadora.
            </p>
            <form
              onSubmit={handleJoinSubmit}
              className="mt-4 flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Ej. NAVI2026"
                aria-label="Código de invitación"
                className="text-step-body tabular-nums ui-transition flex-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 font-medium text-[var(--text)] uppercase placeholder:normal-case placeholder:text-[var(--text-muted)] focus:border-[var(--forest)] focus:outline-none"
              />
              <button
                type="submit"
                className="text-step-body ui-transition inline-flex cursor-pointer items-center justify-center rounded-md bg-[var(--forest)] px-5 py-2 font-medium text-[var(--forest-ink)] hover:bg-[var(--crimson-surface)] hover:text-white"
              >
                Abrir intercambio
              </button>
            </form>
            {joinError && (
              <p className="text-step-meta mt-2 font-medium text-[var(--crimson)]">
                {joinError}
              </p>
            )}
          </section>

          <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            <div className="border-b border-[var(--border)] px-6 py-4">
              <h2 className="text-step-heading font-semibold text-[var(--text)]">
                Mis intercambios
              </h2>
            </div>

            {exchanges.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <Gift
                  className="mx-auto h-8 w-8 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <p className="text-step-body mt-3 font-medium text-[var(--text)]">
                  Todavía no participas en ningún intercambio
                </p>
                <p className="text-step-body mt-1 text-[var(--text-muted)]">
                  Crea uno en el panel lateral o ingresa un código de
                  invitación.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {exchanges.map((exchange) => {
                  const statusLabel = exchange.drawnAt
                    ? "Sorteo realizado"
                    : exchange.registrationOpen
                      ? "Registro abierto"
                      : "Registro cerrado";
                  const roleLabel = exchange.isAdmin
                    ? "Organizador"
                    : "Participante";

                  return (
                    <li key={exchange.id}>
                      <Link
                        href={`/exchange/${exchange.code}`}
                        className="ui-transition block px-6 py-5 hover:bg-[var(--surface-muted)]"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-step-heading font-semibold text-[var(--text)]">
                            {exchange.title}
                          </h3>
                          <span className="text-step-meta tabular-nums font-semibold text-[var(--gold-text)]">
                            Código: {exchange.code}
                          </span>
                        </div>
                        <div className="text-step-meta tabular-nums mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[var(--text-muted)]">
                          <span>{formatEventDate(exchange.eventDate)}</span>
                          <span>
                            {formatPriceCents(
                              exchange.minPriceCents,
                              exchange.currency,
                            )}{" "}
                            a{" "}
                            {formatPriceCents(
                              exchange.maxPriceCents,
                              exchange.currency,
                            )}
                          </span>
                          <span>
                            {exchange.participantCount}{" "}
                            {exchange.participantCount === 1
                              ? "participante"
                              : "participantes"}
                          </span>
                        </div>
                        <div className="text-step-meta mt-2 flex flex-wrap gap-x-4 gap-y-1">
                          <span className="font-medium text-[var(--forest)]">
                            {statusLabel}
                          </span>
                          <span className="text-[var(--text-muted)]">
                            {roleLabel}
                          </span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right column: Create exchange */}
        <section className="lg:col-span-5">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-step-heading font-semibold text-[var(--text)]">
              Crear un intercambio
            </h2>
            <p className="text-step-body mt-1 text-[var(--text-muted)]">
              Configura el presupuesto y la fecha para generar un enlace
              compartible.
            </p>

            <form onSubmit={handleCreateSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="exchange-title"
                  className="text-step-meta block font-medium text-[var(--text)]"
                >
                  Título del intercambio
                </label>
                <input
                  id="exchange-title"
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Navidad Steam 2026"
                  className="text-step-body ui-transition mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-[var(--text)] focus:border-[var(--forest)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="exchange-description"
                  className="text-step-meta block font-medium text-[var(--text)]"
                >
                  Descripción opcional
                </label>
                <textarea
                  id="exchange-description"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Notas sobre entrega de regalos o reglas del grupo"
                  className="text-step-body ui-transition mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-[var(--text)] focus:border-[var(--forest)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="exchange-currency"
                  className="text-step-meta block font-medium text-[var(--text)]"
                >
                  Moneda y tienda de Steam
                </label>
                <select
                  id="exchange-currency"
                  value={currencyKey}
                  onChange={(e) => setCurrencyKey(e.target.value)}
                  className="text-step-body ui-transition mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-[var(--text)] focus:border-[var(--forest)] focus:outline-none"
                >
                  {CURRENCY_COUNTRY_OPTIONS.map((opt) => (
                    <option
                      key={`${opt.currency}:${opt.countryCode}`}
                      value={`${opt.currency}:${opt.countryCode}`}
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="exchange-min-price"
                    className="text-step-meta block font-medium text-[var(--text)]"
                  >
                    Precio mínimo
                  </label>
                  <input
                    id="exchange-min-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="text-step-body tabular-nums ui-transition mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-[var(--text)] focus:border-[var(--forest)] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="exchange-max-price"
                    className="text-step-meta block font-medium text-[var(--text)]"
                  >
                    Precio máximo
                  </label>
                  <input
                    id="exchange-max-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="text-step-body tabular-nums ui-transition mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-[var(--text)] focus:border-[var(--forest)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="exchange-date"
                  className="text-step-meta block font-medium text-[var(--text)]"
                >
                  Fecha del intercambio
                </label>
                <input
                  id="exchange-date"
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="text-step-body tabular-nums ui-transition mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-[var(--text)] focus:border-[var(--forest)] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 pt-1">
                <input
                  type="checkbox"
                  checked={includeAdmin}
                  onChange={(e) => setIncludeAdmin(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-[var(--border)] accent-[var(--forest)]"
                />
                <span className="text-step-body text-[var(--text)]">
                  Incluirme como participante en el intercambio
                </span>
              </label>

              {createError && (
                <p className="text-step-meta font-medium text-[var(--crimson)]">
                  {createError}
                </p>
              )}

              <button
                type="submit"
                disabled={creating}
                className="text-step-body ui-transition w-full cursor-pointer rounded-md bg-[var(--crimson-surface)] px-5 py-2.5 font-semibold text-white hover:bg-[var(--crimson-hover)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {creating ? "Creando intercambio..." : "Crear intercambio"}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
