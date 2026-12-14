"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Gift,
  RefreshCw,
  Shuffle,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
} from "lucide-react";
import {
  formatEventDate,
  formatPriceCents,
  formatWishlistStatus,
} from "@/lib/format";
import type { NavbarUser } from "@/components/Navbar";

export interface PublicUser {
  id: string;
  steamId: string;
  personaName: string;
  avatarUrl: string;
  profileUrl: string;
}

export interface WishlistItemView {
  id: string;
  appId: number;
  name: string;
  headerImage: string | null;
  priceCents: number | null;
  currency: string | null;
  formattedPrice: string | null;
  discountPercent: number;
  eligible: boolean;
  storeUrl: string;
}

export interface ParticipantView {
  id: string;
  exchangeId: string;
  userId: string;
  confirmed: boolean;
  wishlistStatus: string;
  wishlistSyncedAt: string | null;
  user: PublicUser;
  wishlistCount: number;
  eligibleWishlistCount: number;
}

export interface AssignmentReceiverView {
  id: string;
  user: PublicUser;
  wishlistItems: WishlistItemView[];
}

export interface MyAssignmentView {
  id: string;
  receiver: AssignmentReceiverView;
}

export interface AdminAssignmentView {
  id: string;
  giver: {
    id: string;
    user: PublicUser;
  };
  receiver: AssignmentReceiverView;
}

export interface ExchangeDetail {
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
  adminId: string;
  admin: PublicUser;
  participants: ParticipantView[];
  isAdmin: boolean;
  isParticipant: boolean;
  myParticipantId: string | null;
  myAssignment?: MyAssignmentView;
  allAssignments?: AdminAssignmentView[];
}

interface ExchangeClientProps {
  user: NavbarUser | null;
  initialExchange: ExchangeDetail;
  initialMyWishlistItems: WishlistItemView[];
}

function WishlistGameRow({
  item,
  dark = false,
}: {
  item: WishlistItemView;
  dark?: boolean;
}) {
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        {item.headerImage ? (
          <img
            src={item.headerImage}
            alt={item.name}
            className="h-14 w-28 shrink-0 rounded border border-black/10 object-cover"
          />
        ) : (
          <div
            className={`flex h-14 w-28 shrink-0 items-center justify-center rounded border ${
              dark
                ? "border-white/15 bg-white/5 text-white/60"
                : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)]"
            }`}
          >
            <Gift className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0">
          <p
            className={`text-step-body truncate font-semibold ${
              dark ? "text-[var(--forest-ink)]" : "text-[var(--text)]"
            }`}
          >
            {item.name}
          </p>
          <div className="text-step-meta tabular-nums mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span
              className={
                dark
                  ? "font-semibold text-[var(--gold-on-dark)]"
                  : "font-semibold text-[var(--forest)]"
              }
            >
              {item.formattedPrice ?? "Sin precio disponible"}
            </span>
            {item.discountPercent > 0 && (
              <span
                className={
                  dark ? "text-white/80" : "font-medium text-[var(--crimson)]"
                }
              >
                -{item.discountPercent}% descuento
              </span>
            )}
          </div>
        </div>
      </div>

      <a
        href={item.storeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`text-step-meta ui-transition inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border px-3 py-1.5 font-medium sm:self-auto ${
          dark
            ? "border-white/25 text-[var(--forest-ink)] hover:border-white"
            : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--text)]"
        }`}
      >
        <span>Ver en Steam</span>
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </li>
  );
}

export function ExchangeClient({
  user,
  initialExchange,
  initialMyWishlistItems,
}: ExchangeClientProps) {
  const [exchange, setExchange] = useState<ExchangeDetail>(initialExchange);
  const [myWishlistItems, setMyWishlistItems] = useState<WishlistItemView[]>(
    initialMyWishlistItems,
  );
  const [copied, setCopied] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [confirmingDraw, setConfirmingDraw] = useState(false);

  const myParticipant = exchange.myParticipantId
    ? exchange.participants.find((p) => p.id === exchange.myParticipantId) ??
      null
    : null;

  const confirmedCount = exchange.participants.filter((p) => p.confirmed).length;

  const eligibleMyGames = myWishlistItems.filter((item) => item.eligible);
  const otherMyGames = myWishlistItems.filter((item) => !item.eligible);

  async function refreshExchange() {
    const response = await fetch(`/api/exchanges/${exchange.code}`, {
      cache: "no-store",
    });
    if (response.ok) {
      const data = (await response.json()) as { exchange: ExchangeDetail };
      setExchange(data.exchange);
    }
  }

  async function handleCopyInvite() {
    try {
      const url = `${window.location.origin}/exchange/${exchange.code}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedbackError("No se pudo copiar el enlace al portapapeles.");
    }
  }

  async function handleJoin() {
    setFeedbackError(null);
    setBusyAction("join");
    try {
      const response = await fetch(`/api/exchanges/${exchange.code}/join`, {
        method: "POST",
      });
      const data = (await response.json()) as {
        participant?: { wishlistItems?: WishlistItemView[] };
        error?: string;
      };
      if (!response.ok) {
        setFeedbackError(data.error ?? "No se pudo completar el registro.");
        return;
      }
      if (data.participant?.wishlistItems) {
        setMyWishlistItems(data.participant.wishlistItems);
      }
      await refreshExchange();
    } catch {
      setFeedbackError("Error de conexión al unirte al intercambio.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleLeave() {
    setFeedbackError(null);
    setBusyAction("leave");
    try {
      const response = await fetch(`/api/exchanges/${exchange.code}/join`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedbackError(data.error ?? "No se pudo salir del intercambio.");
        return;
      }
      setMyWishlistItems([]);
      await refreshExchange();
    } catch {
      setFeedbackError("Error de conexión al salir del intercambio.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSync(targetParticipantId?: string) {
    setFeedbackError(null);
    setBusyAction(targetParticipantId ? `sync:${targetParticipantId}` : "sync");
    try {
      const response = await fetch(`/api/exchanges/${exchange.code}/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: targetParticipantId
          ? JSON.stringify({ participantId: targetParticipantId })
          : "{}",
      });
      const data = (await response.json()) as {
        participant?: { id: string; wishlistItems?: WishlistItemView[] };
        error?: string;
      };
      if (!response.ok) {
        setFeedbackError(
          data.error ?? "No se pudo sincronizar la lista de deseos.",
        );
        return;
      }
      if (
        data.participant?.wishlistItems &&
        (!targetParticipantId ||
          targetParticipantId === exchange.myParticipantId)
      ) {
        setMyWishlistItems(data.participant.wishlistItems);
      }
      await refreshExchange();
    } catch {
      setFeedbackError("Error de conexión al sincronizar la wishlist.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleToggleRegistration() {
    setFeedbackError(null);
    setBusyAction("toggle-reg");
    try {
      const response = await fetch(`/api/exchanges/${exchange.code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registrationOpen: !exchange.registrationOpen,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedbackError(
          data.error ?? "No se pudo actualizar el estado del registro.",
        );
        return;
      }
      await refreshExchange();
    } catch {
      setFeedbackError("Error de conexión al actualizar el registro.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleToggleConfirm(participant: ParticipantView) {
    setFeedbackError(null);
    setBusyAction(`confirm:${participant.id}`);
    try {
      const response = await fetch(
        `/api/exchanges/${exchange.code}/participants/${participant.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ confirmed: !participant.confirmed }),
        },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedbackError(
          data.error ?? "No se pudo actualizar la confirmación.",
        );
        return;
      }
      await refreshExchange();
    } catch {
      setFeedbackError("Error de conexión al actualizar participante.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRemoveParticipant(participantId: string) {
    setFeedbackError(null);
    setBusyAction(`remove:${participantId}`);
    try {
      const response = await fetch(
        `/api/exchanges/${exchange.code}/participants/${participantId}`,
        {
          method: "DELETE",
        },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedbackError(
          data.error ?? "No se pudo eliminar al participante.",
        );
        return;
      }
      if (participantId === exchange.myParticipantId) {
        setMyWishlistItems([]);
      }
      await refreshExchange();
    } catch {
      setFeedbackError("Error de conexión al eliminar participante.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDraw() {
    setFeedbackError(null);
    setBusyAction("draw");
    try {
      const response = await fetch(`/api/exchanges/${exchange.code}/draw`, {
        method: "POST",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedbackError(data.error ?? "No se pudo realizar el sorteo.");
        return;
      }
      setConfirmingDraw(false);
      await refreshExchange();
    } catch {
      setFeedbackError("Error de conexión al realizar el sorteo.");
    } finally {
      setBusyAction(null);
    }
  }

  const statusText = exchange.drawnAt
    ? "Sorteo realizado"
    : exchange.registrationOpen
      ? "Registro abierto"
      : "Registro cerrado";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      {/* Breadcrumb back */}
      <div className="mb-4">
        <Link
          href="/"
          className="text-step-meta ui-link-transition font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          Volver a mis intercambios
        </Link>
      </div>

      {/* Exchange Header */}
      <header className="border-b border-[var(--border)] pb-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h1 className="font-display text-[clamp(2rem,3.8vw,3rem)] leading-[1.05] font-semibold tracking-[-0.02em] text-[var(--forest)]">
              {exchange.title}
            </h1>
            {exchange.description && (
              <p className="text-step-body mt-2 max-w-[62ch] text-[var(--text-muted)]">
                {exchange.description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopyInvite}
            className="text-step-meta ui-transition inline-flex shrink-0 cursor-pointer items-center gap-2 self-start rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 font-medium text-[var(--text)] hover:border-[var(--text)]"
          >
            {copied ? (
              <>
                <Check
                  className="h-4 w-4 text-[var(--forest)]"
                  aria-hidden="true"
                />
                <span>Enlace copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copiar enlace de invitación</span>
              </>
            )}
          </button>
        </div>

        <dl className="text-step-meta tabular-nums mt-5 flex flex-wrap gap-x-8 gap-y-2 text-[var(--text-muted)]">
          <div>
            <dt className="inline font-medium text-[var(--text)]">Fecha: </dt>
            <dd className="inline">{formatEventDate(exchange.eventDate)}</dd>
          </div>
          <div>
            <dt className="inline font-medium text-[var(--text)]">
              Presupuesto:{" "}
            </dt>
            <dd className="inline">
              {formatPriceCents(exchange.minPriceCents, exchange.currency)} a{" "}
              {formatPriceCents(exchange.maxPriceCents, exchange.currency)}
            </dd>
          </div>
          <div>
            <dt className="inline font-medium text-[var(--text)]">Estado: </dt>
            <dd className="inline font-medium text-[var(--forest)]">
              {statusText}
            </dd>
          </div>
          <div>
            <dt className="inline font-medium text-[var(--text)]">Código: </dt>
            <dd className="inline font-semibold text-[var(--gold-text)]">
              {exchange.code}
            </dd>
          </div>
        </dl>
      </header>

      {feedbackError && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-md border border-[var(--crimson)]/30 bg-[var(--crimson)]/5 px-4 py-3 text-[var(--crimson)]"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <p className="text-step-body font-medium">{feedbackError}</p>
        </div>
      )}

      {/* Not logged in prompt */}
      {!user && (
        <section className="mt-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
          <h2 className="text-step-heading font-semibold text-[var(--text)]">
            Inicia sesión con Steam para participar
          </h2>
          <p className="text-step-body mt-1.5 max-w-[58ch] text-[var(--text-muted)]">
            Necesitamos tu perfil de Steam para unirte al intercambio y leer los
            juegos de tu lista de deseos dentro del presupuesto.
          </p>
          <div className="mt-5">
            <a
              href={`/api/auth/steam/login?redirect=${encodeURIComponent(
                `/exchange/${exchange.code}`,
              )}`}
              className="text-step-body ui-transition inline-flex items-center rounded-md bg-[var(--crimson)] px-5 py-2.5 font-semibold text-white hover:bg-[var(--crimson-hover)]"
            >
              Iniciar sesión con Steam
            </a>
          </div>
        </section>
      )}

      {/* Post-draw: My Secret Santa reveal */}
      {user && exchange.drawnAt && exchange.myAssignment && (
        <section className="mt-8 rounded-xl bg-[var(--forest)] p-6 text-[var(--forest-ink)] sm:p-8">
          <div className="flex flex-col gap-4 border-b border-white/15 pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-[1.5rem] leading-tight font-semibold tracking-[-0.02em]">
                Tu amigo secreto
              </h2>
              <p className="text-step-body mt-1 text-white/80">
                Esta información es privada. Solo tú sabes a quién le vas a
                regalar.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <img
                src={exchange.myAssignment.receiver.user.avatarUrl}
                alt={exchange.myAssignment.receiver.user.personaName}
                className="h-12 w-12 rounded-full border border-white/25 object-cover"
              />
              <div>
                <p className="text-step-heading font-semibold">
                  {exchange.myAssignment.receiver.user.personaName}
                </p>
                <a
                  href={exchange.myAssignment.receiver.user.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-step-meta ui-link-transition inline-flex items-center gap-1 text-[var(--gold-on-dark)] hover:underline"
                >
                  <span>Perfil de Steam</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="text-step-heading font-semibold">
              Juegos elegibles de su lista de deseos
            </h3>
            {(() => {
              const eligibleReceiverGames =
                exchange.myAssignment.receiver.wishlistItems.filter(
                  (item) => item.eligible,
                );
              if (eligibleReceiverGames.length === 0) {
                return (
                  <p className="text-step-body mt-3 text-white/80">
                    Esta persona aún no tiene juegos dentro del presupuesto en
                    su lista de deseos sincronizada. Puedes pedirle al
                    organizador que resincronice su lista.
                  </p>
                );
              }
              return (
                <ul className="mt-2 divide-y divide-white/15">
                  {eligibleReceiverGames.map((item) => (
                    <WishlistGameRow key={item.id} item={item} dark />
                  ))}
                </ul>
              );
            })()}
          </div>
        </section>
      )}

      {/* Registration & My Wishlist (logged in) */}
      {user && (
        <section className="mt-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-step-heading font-semibold text-[var(--text)]">
                Tu participación y lista de deseos
              </h2>
              <p className="text-step-body mt-1 text-[var(--text-muted)]">
                {exchange.isParticipant
                  ? `Estado de wishlist: ${formatWishlistStatus(
                      myParticipant?.wishlistStatus ?? "PENDING",
                    )}`
                  : exchange.drawnAt
                    ? "El sorteo ya fue realizado y el registro está cerrado."
                    : exchange.registrationOpen
                      ? "Únete para sincronizar tu wishlist de Steam automáticamente."
                      : "El organizador cerró temporalmente el registro."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!exchange.isParticipant &&
                !exchange.drawnAt &&
                exchange.registrationOpen && (
                  <button
                    type="button"
                    onClick={handleJoin}
                    disabled={busyAction !== null}
                    className="text-step-body ui-transition inline-flex cursor-pointer items-center gap-2 rounded-md bg-[var(--crimson)] px-5 py-2.5 font-semibold text-white hover:bg-[var(--crimson-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {busyAction === "join"
                        ? "Sincronizando..."
                        : "Unirse al intercambio"}
                    </span>
                  </button>
                )}

              {exchange.isParticipant && (
                <>
                  <button
                    type="button"
                    onClick={() => handleSync()}
                    disabled={busyAction !== null}
                    className="text-step-meta ui-transition inline-flex cursor-pointer items-center gap-2 rounded-md bg-[var(--forest)] px-4 py-2 font-medium text-[var(--forest-ink)] hover:bg-[var(--crimson)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        busyAction === "sync" ? "animate-spin" : ""
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {busyAction === "sync"
                        ? "Sincronizando..."
                        : "Sincronizar wishlist"}
                    </span>
                  </button>

                  {!exchange.drawnAt && (
                    <button
                      type="button"
                      onClick={handleLeave}
                      disabled={busyAction !== null}
                      className="text-step-meta ui-transition inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 font-medium text-[var(--text)] hover:border-[var(--crimson)] hover:text-[var(--crimson)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {busyAction === "leave"
                          ? "Saliendo..."
                          : "Salir del intercambio"}
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Wishlist status guidance */}
          {exchange.isParticipant &&
            myParticipant?.wishlistStatus === "PRIVATE" && (
              <div className="mt-5 rounded-md border border-[var(--gold)]/40 bg-[var(--surface-muted)] p-4">
                <p className="text-step-body font-semibold text-[var(--text)]">
                  Tu lista de deseos en Steam está privada
                </p>
                <p className="text-step-body mt-1 text-[var(--text-muted)]">
                  Para que el intercambio pueda leer tus juegos, abre tu perfil
                  de Steam, entra a Editar perfil, ve a Configuración de
                  privacidad y cambia Detalles de los juegos a Público. Después
                  haz clic en Sincronizar wishlist.
                </p>
              </div>
            )}

          {exchange.isParticipant &&
            myParticipant?.wishlistStatus === "EMPTY" && (
              <div className="mt-5 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-4">
                <p className="text-step-body font-semibold text-[var(--text)]">
                  No encontramos juegos en tu lista de deseos
                </p>
                <p className="text-step-body mt-1 text-[var(--text-muted)]">
                  Agrega juegos a tu wishlist en la tienda de Steam y vuelve a
                  presionar Sincronizar wishlist.
                </p>
              </div>
            )}

          {exchange.isParticipant &&
            myParticipant?.wishlistStatus === "ERROR" && (
              <div className="mt-5 rounded-md border border-[var(--crimson)]/30 bg-[var(--crimson)]/5 p-4">
                <p className="text-step-body font-semibold text-[var(--crimson)]">
                  No se pudo consultar Steam en este momento
                </p>
                <p className="text-step-body mt-1 text-[var(--text-muted)]">
                  Intenta sincronizar nuevamente en unos segundos.
                </p>
              </div>
            )}

          {/* My synced wishlist items */}
          {exchange.isParticipant && myWishlistItems.length > 0 && (
            <div className="mt-6 space-y-6 border-t border-[var(--border)] pt-6">
              <div>
                <h3 className="text-step-heading tabular-nums font-semibold text-[var(--forest)]">
                  Juegos dentro del presupuesto ({eligibleMyGames.length})
                </h3>
                {eligibleMyGames.length === 0 ? (
                  <p className="text-step-body mt-2 text-[var(--text-muted)]">
                    Ninguno de tus juegos en wishlist entra en el rango de{" "}
                    {formatPriceCents(
                      exchange.minPriceCents,
                      exchange.currency,
                    )}{" "}
                    a{" "}
                    {formatPriceCents(
                      exchange.maxPriceCents,
                      exchange.currency,
                    )}
                    .
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[var(--border)]">
                    {eligibleMyGames.map((item) => (
                      <WishlistGameRow key={item.id} item={item} />
                    ))}
                  </ul>
                )}
              </div>

              {otherMyGames.length > 0 && (
                <div className="border-t border-[var(--border)] pt-6">
                  <h3 className="text-step-heading tabular-nums font-semibold text-[var(--text-muted)]">
                    Fuera de presupuesto o sin precio ({otherMyGames.length})
                  </h3>
                  <ul className="mt-2 divide-y divide-[var(--border)] opacity-80">
                    {otherMyGames.map((item) => (
                      <WishlistGameRow key={item.id} item={item} />
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Participants Table */}
      <section className="mt-8 rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <div className="border-b border-[var(--border)] px-6 py-4">
          <h2 className="text-step-heading tabular-nums font-semibold text-[var(--text)]">
            Participantes ({exchange.participants.length})
          </h2>
        </div>

        {exchange.participants.length === 0 ? (
          <p className="text-step-body px-6 py-8 text-[var(--text-muted)]">
            Aún no hay participantes registrados en este intercambio.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="text-step-meta border-b border-[var(--border)] bg-[var(--surface-muted)] font-semibold text-[var(--text-muted)]">
                  <th className="px-6 py-3">Participante</th>
                  <th className="px-6 py-3">Confirmación</th>
                  <th className="px-6 py-3">Wishlist</th>
                  <th className="px-6 py-3 text-right">Juegos elegibles</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {exchange.participants.map((participant) => (
                  <tr key={participant.id}>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={participant.user.avatarUrl}
                          alt={participant.user.personaName}
                          className="h-8 w-8 rounded-full border border-[var(--border)] object-cover"
                        />
                        <a
                          href={participant.user.profileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-step-body ui-link-transition font-medium text-[var(--text)] hover:text-[var(--crimson)]"
                        >
                          {participant.user.personaName}
                        </a>
                      </div>
                    </td>
                    <td className="text-step-body px-6 py-3.5">
                      <span
                        className={
                          participant.confirmed
                            ? "font-medium text-[var(--forest)]"
                            : "text-[var(--text-muted)]"
                        }
                      >
                        {participant.confirmed ? "Confirmado" : "Pendiente"}
                      </span>
                    </td>
                    <td className="text-step-meta px-6 py-3.5 text-[var(--text-muted)]">
                      {formatWishlistStatus(participant.wishlistStatus)}
                    </td>
                    <td className="text-step-body tabular-nums px-6 py-3.5 text-right font-semibold text-[var(--text)]">
                      {participant.eligibleWishlistCount} /{" "}
                      {participant.wishlistCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Admin Panel */}
      {exchange.isAdmin && (
        <section className="mt-8 rounded-lg border border-[var(--forest)]/30 bg-[var(--surface)] p-6">
          <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-step-heading font-semibold text-[var(--forest)]">
                Panel de administración
              </h2>
              <p className="text-step-body mt-1 text-[var(--text-muted)]">
                Controla el registro, confirma participantes y ejecuta el sorteo
                cuando estén listos.
              </p>
            </div>

            {!exchange.drawnAt && (
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={exchange.registrationOpen}
                  onChange={handleToggleRegistration}
                  disabled={busyAction !== null}
                  className="h-4 w-4 rounded border-[var(--border)] accent-[var(--forest)]"
                />
                <span className="text-step-body font-medium text-[var(--text)]">
                  Registro abierto
                </span>
              </label>
            )}
          </div>

          {/* Pre-draw participant management & Draw trigger */}
          {!exchange.drawnAt && (
            <div className="mt-6 space-y-6">
              {exchange.participants.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="text-step-meta border-b border-[var(--border)] font-semibold text-[var(--text-muted)]">
                        <th className="py-2.5 pr-4">Participante</th>
                        <th className="py-2.5 pr-4">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {exchange.participants.map((participant) => (
                        <tr key={participant.id}>
                          <td className="text-step-body py-3 pr-4 font-medium text-[var(--text)]">
                            {participant.user.personaName}
                          </td>
                          <td className="py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleToggleConfirm(participant)}
                                disabled={busyAction !== null}
                                className="text-step-meta ui-transition inline-flex cursor-pointer items-center gap-1.5 rounded border border-[var(--border)] px-3 py-1 font-medium text-[var(--text)] hover:border-[var(--forest)] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                <UserCheck
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>
                                  {participant.confirmed
                                    ? "Quitar confirmación"
                                    : "Confirmar"}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleSync(participant.id)}
                                disabled={busyAction !== null}
                                className="text-step-meta ui-transition inline-flex cursor-pointer items-center gap-1.5 rounded border border-[var(--border)] px-3 py-1 font-medium text-[var(--text)] hover:border-[var(--forest)] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                <RefreshCw
                                  className={`h-3.5 w-3.5 ${
                                    busyAction === `sync:${participant.id}`
                                      ? "animate-spin"
                                      : ""
                                  }`}
                                  aria-hidden="true"
                                />
                                <span>Sincronizar</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveParticipant(participant.id)
                                }
                                disabled={busyAction !== null}
                                className="text-step-meta ui-transition inline-flex cursor-pointer items-center gap-1.5 rounded border border-[var(--border)] px-3 py-1 font-medium text-[var(--crimson)] hover:border-[var(--crimson)] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Eliminar</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="border-t border-[var(--border)] pt-5">
                {!confirmingDraw ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-step-body tabular-nums text-[var(--text-muted)]">
                      Participantes confirmados: {confirmedCount} (mínimo 2
                      para sortear).
                    </p>
                    <button
                      type="button"
                      onClick={() => setConfirmingDraw(true)}
                      disabled={confirmedCount < 2 || busyAction !== null}
                      className="text-step-body ui-transition inline-flex cursor-pointer items-center gap-2 rounded-md bg-[var(--crimson)] px-5 py-2.5 font-semibold text-white hover:bg-[var(--crimson-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Shuffle className="h-4 w-4" aria-hidden="true" />
                      <span>Realizar sorteo</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 rounded-md border border-[var(--crimson)]/30 bg-[var(--crimson)]/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-step-body font-medium text-[var(--text)]">
                      ¿Confirmas realizar el sorteo ahora? Esta acción cerrará
                      el registro y no se puede deshacer.
                    </p>
                    <div className="flex shrink-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setConfirmingDraw(false)}
                        disabled={busyAction !== null}
                        className="text-step-meta ui-transition cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 font-medium text-[var(--text)] hover:border-[var(--text)]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleDraw}
                        disabled={busyAction !== null}
                        className="text-step-meta ui-transition cursor-pointer rounded-md bg-[var(--crimson)] px-4 py-2 font-semibold text-white hover:bg-[var(--crimson-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {busyAction === "draw"
                          ? "Sorteando..."
                          : "Confirmar sorteo"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Post-draw: Full Pairings Table (Admin ONLY) */}
          {exchange.drawnAt && exchange.allAssignments && (
            <div className="mt-6">
              <h3 className="text-step-heading font-semibold text-[var(--text)]">
                Tabla completa de emparejamientos (solo organizador)
              </h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="text-step-meta border-b border-[var(--border)] bg-[var(--surface-muted)] font-semibold text-[var(--text-muted)]">
                      <th className="px-4 py-3">Quien regala</th>
                      <th className="px-4 py-3">Quien recibe</th>
                      <th className="px-4 py-3 text-right">
                        Juegos elegibles del receptor
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {exchange.allAssignments.map((assignment) => {
                      const eligibleReceiverCount =
                        assignment.receiver.wishlistItems.filter(
                          (item) => item.eligible,
                        ).length;
                      return (
                        <tr key={assignment.id}>
                          <td className="text-step-body px-4 py-3 font-medium text-[var(--text)]">
                            {assignment.giver.user.personaName}
                          </td>
                          <td className="text-step-body px-4 py-3 font-medium text-[var(--forest)]">
                            {assignment.receiver.user.personaName}
                          </td>
                          <td className="text-step-body tabular-nums px-4 py-3 text-right font-semibold text-[var(--text)]">
                            {eligibleReceiverCount}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
