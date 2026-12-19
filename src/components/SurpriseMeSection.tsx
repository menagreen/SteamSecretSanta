"use client";

import { useState } from "react";
import { ExternalLink, EyeOff, RefreshCw, Sparkles } from "lucide-react";
import { formatPriceCents } from "@/lib/format";
import type { SurpriseRecommendation } from "@/lib/surprise-recommendations";

export interface SurpriseMeSectionProps {
  exchangeCode: string;
  currency: string;
  isParticipant: boolean;
  onSyncWishlist?: () => void;
  isSyncing?: boolean;
}

interface SurpriseApiResponse {
  recommendations: SurpriseRecommendation[];
  basedOn: {
    libraryCount: number;
    wishlistCount: number;
    topTags: string[];
  };
  currency?: string;
  error?: string;
}

export function SurpriseMeSection({
  exchangeCode,
  currency,
  isParticipant,
  onSyncWishlist,
  isSyncing = false,
}: SurpriseMeSectionProps) {
  const [data, setData] = useState<SurpriseApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [dismissingAppId, setDismissingAppId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDismiss(appId: number) {
    setError(null);
    setDismissingAppId(appId);
    setData((prev) =>
      prev
        ? {
            ...prev,
            recommendations: prev.recommendations.filter(
              (item) => item.appId !== appId,
            ),
          }
        : prev,
    );
    try {
      const response = await fetch(`/api/exchanges/${exchangeCode}/surprise`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appId }),
      });
      if (!response.ok) {
        setError("No se pudo guardar tu preferencia para este juego.");
      }
    } catch {
      setError("No se pudo conectar para descartar este juego.");
    } finally {
      setDismissingAppId(null);
    }
  }

  async function handleFetchSurprise() {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/exchanges/${exchangeCode}/surprise`, {
        cache: "no-store",
      });
      const payload = (await response.json()) as SurpriseApiResponse;
      if (!response.ok) {
        setError(
          payload.error ??
            "No se pudieron obtener recomendaciones en este momento.",
        );
        return;
      }
      setData(payload);
    } catch {
      setError("No se pudo conectar con el servidor para buscar juegos.");
    } finally {
      setIsLoading(false);
    }
  }

  const recommendations = data?.recommendations.slice(0, 6) ?? [];

  return (
    <section className="mt-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-step-heading inline-flex items-center gap-2 font-semibold text-[var(--text)]">
            <Sparkles
              className="h-4 w-4 text-[var(--gold)]"
              aria-hidden="true"
            />
            <span>Sorpréndeme</span>
          </h2>
          <p className="text-step-body mt-1 text-[var(--text-muted)]">
            Descubre juegos populares y bien calificados dentro del presupuesto,
            basados en tu biblioteca y wishlist de Steam.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleFetchSurprise}
            disabled={isLoading}
            className="text-step-meta ui-transition inline-flex cursor-pointer items-center gap-2 rounded-md bg-[var(--forest)] px-4 py-2 font-medium text-[var(--forest-ink)] hover:bg-[var(--forest-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Sparkles
              className={`h-3.5 w-3.5 ${isLoading ? "motion-safe:animate-pulse" : ""}`}
              aria-hidden="true"
            />
            <span>
              {isLoading
                ? "Buscando..."
                : data
                  ? "Sorpréndeme otra vez"
                  : "Sorpréndeme"}
            </span>
          </button>

          {isParticipant && onSyncWishlist && data !== null && (
            <button
              type="button"
              onClick={onSyncWishlist}
              disabled={isSyncing || isLoading}
              className="text-step-meta ui-transition inline-flex cursor-pointer items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 font-medium text-[var(--text)] hover:border-[var(--forest)] hover:text-[var(--forest)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isSyncing ? "motion-safe:animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>
                {isSyncing ? "Sincronizando..." : "Sincronizar wishlist"}
              </span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-md border border-[var(--crimson)]/30 bg-[var(--crimson)]/5 p-3.5"
        >
          <p className="text-step-body font-medium text-[var(--crimson)]">
            {error}
          </p>
        </div>
      )}

      {isLoading && !data && (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              aria-hidden="true"
              className="h-56 rounded-md border border-[var(--border)] bg-[var(--surface-muted)]/60"
            />
          ))}
        </div>
      )}

      {data && (
        <div className="mt-5 border-t border-[var(--border)] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-step-meta text-[var(--text-muted)]">
              {data.basedOn.libraryCount > 0 ? (
                <>
                  Basado en{" "}
                  <span className="tabular-nums font-medium text-[var(--text)]">
                    {data.basedOn.libraryCount}
                  </span>{" "}
                  juegos de tu biblioteca y{" "}
                  <span className="tabular-nums font-medium text-[var(--text)]">
                    {data.basedOn.wishlistCount}
                  </span>{" "}
                  de tu wishlist
                </>
              ) : (
                <>
                  Tu biblioteca de Steam puede estar privada; usamos{" "}
                  {data.basedOn.wishlistCount > 0
                    ? `tu wishlist (${data.basedOn.wishlistCount} juegos) y `
                    : ""}
                  selecciones populares dentro del presupuesto.
                </>
              )}
            </p>

            {data.basedOn.topTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {data.basedOn.topTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-muted)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {recommendations.length === 0 ? (
            <p className="text-step-body mt-4 text-[var(--text-muted)]">
              No encontramos juegos nuevos dentro del presupuesto en este
              momento. Intenta de nuevo en unos segundos.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recommendations.map((game) => (
                <article
                  key={game.appId}
                  className="flex flex-col overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface-muted)]/35"
                >
                  <img
                    src={game.headerImage}
                    alt={game.name}
                    loading="lazy"
                    className="aspect-[460/215] w-full bg-[var(--surface-muted)] object-cover"
                  />

                  <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                    <div>
                      <h3 className="text-step-body line-clamp-2 font-semibold text-[var(--text)]">
                        {game.name}
                      </h3>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="text-step-meta tabular-nums font-semibold text-[var(--text)]">
                          {formatPriceCents(
                            game.priceCents,
                            game.currency || data.currency || currency,
                          )}
                        </span>

                        {game.discountPercent > 0 && (
                          <span className="rounded bg-[var(--forest)] px-1.5 py-0.5 text-xs font-semibold tabular-nums text-[var(--forest-ink)]">
                            -{game.discountPercent}%
                          </span>
                        )}

                        {game.reviewScorePercent !== null && (
                          <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-xs tabular-nums text-[var(--text-muted)]">
                            {game.reviewScorePercent}% positivas
                          </span>
                        )}
                      </div>

                      {game.matchedTags.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {game.matchedTags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-xs text-[var(--text-muted)]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <a
                        href={game.storeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-step-meta ui-link-transition inline-flex items-center gap-1.5 font-medium text-[var(--forest)] hover:text-[var(--crimson)]"
                      >
                        <span>Añadir en Steam</span>
                        <ExternalLink
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </a>

                      <button
                        type="button"
                        onClick={() => handleDismiss(game.appId)}
                        disabled={dismissingAppId === game.appId}
                        className="text-step-meta ui-transition inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] hover:border-[var(--crimson)] hover:text-[var(--crimson)] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <EyeOff className="h-3 w-3" aria-hidden="true" />
                        <span>No me interesa</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
