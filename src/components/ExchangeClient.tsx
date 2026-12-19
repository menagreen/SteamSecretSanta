"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Gift,
  Pencil,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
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
import { DrawRouletteOverlay } from "@/components/DrawRouletteOverlay";
import { SurpriseMeSection } from "@/components/SurpriseMeSection";
import type { SuggestedGame } from "@/lib/steam";
import {
  getRevealStorageKey,
  hasSeenDrawReveal,
  markDrawRevealSeen,
  type RouletteParticipant,
} from "@/lib/draw-roulette";
import {
  getOwnerWishlistPage,
  getPaginationItems,
  getWishlistPage,
  shouldShowWishlistSuggestions,
} from "@/lib/wishlist-view";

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
  isFavorite: boolean;
  isHidden: boolean;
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
  giftScheduled: boolean;
  giftScheduledAt: string | null;
  receiver: AssignmentReceiverView;
}

export interface AdminAssignmentView {
  id: string;
  giftScheduled: boolean;
  giftScheduledAt: string | null;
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
  myWishlistItems?: WishlistItemView[];
  myAssignment?: MyAssignmentView;
  myIncomingGiftStatus?: {
    giftScheduled: boolean;
    giftScheduledAt: string | null;
  };
  allAssignments?: AdminAssignmentView[];
}

interface ExchangeClientProps {
  user: NavbarUser | null;
  initialExchange: ExchangeDetail;
  initialMyWishlistItems: WishlistItemView[];
}

function WishlistPagination({
  page,
  pageCount,
  onPageChange,
  ariaLabel,
  dark = false,
}: {
  page: number;
  pageCount: number;
  onPageChange: (nextPage: number) => void;
  ariaLabel: string;
  dark?: boolean;
}) {
  if (pageCount <= 1) return null;

  const items = getPaginationItems(page, pageCount);
  const navBtnBase = dark
    ? "border-white/30 text-[var(--reveal-ink)] hover:border-white disabled:opacity-40"
    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--text)] disabled:opacity-40";

  return (
    <nav
      aria-label={ariaLabel}
      className="mt-4 flex flex-wrap items-center justify-between gap-2"
    >
      <button
        type="button"
        disabled={page === 1}
        onClick={() => onPageChange(page - 1)}
        className={`text-step-meta ui-transition cursor-pointer rounded-md border px-3 py-1.5 font-medium disabled:cursor-not-allowed ${navBtnBase}`}
      >
        Anterior
      </button>

      <div className="flex flex-wrap items-center justify-center gap-1">
        {items.map((item, index) =>
          item === "ellipsis" ? (
            <span
              key={`ellipsis-${index}`}
              className={`text-step-meta px-1.5 ${
                dark ? "text-white/60" : "text-[var(--text-muted)]"
              }`}
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === page ? "page" : undefined}
              className={`text-step-meta ui-transition min-w-8 cursor-pointer rounded-md border px-2.5 py-1 text-center font-medium tabular-nums ${
                item === page
                  ? dark
                    ? "border-[var(--gold-on-dark)] bg-[var(--gold-on-dark)] font-semibold text-[#0b1714]"
                    : "border-[var(--forest)] bg-[var(--forest)] font-semibold text-[var(--forest-ink)]"
                  : navBtnBase
              }`}
            >
              {item}
            </button>
          ),
        )}
      </div>

      <button
        type="button"
        disabled={page === pageCount}
        onClick={() => onPageChange(page + 1)}
        className={`text-step-meta ui-transition cursor-pointer rounded-md border px-3 py-1.5 font-medium disabled:cursor-not-allowed ${navBtnBase}`}
      >
        Siguiente
      </button>
    </nav>
  );
}

function WishlistGameRow({
  item,
  dark = false,
  onToggleFavorite,
  togglingFavorite = false,
  showFavoriteIndicator = false,
  onToggleHidden,
  togglingHidden = false,
}: {
  item: WishlistItemView;
  dark?: boolean;
  onToggleFavorite?: (item: WishlistItemView) => void;
  togglingFavorite?: boolean;
  showFavoriteIndicator?: boolean;
  onToggleHidden?: (item: WishlistItemView) => void;
  togglingHidden?: boolean;
}) {
  return (
    <li className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:py-3.5">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        {item.headerImage ? (
          <img
            src={item.headerImage}
            alt={item.name}
            className={`h-11 w-20 shrink-0 rounded border object-cover sm:h-14 sm:w-28 ${
              dark ? "border-white/15" : "border-[var(--border)]"
            }`}
          />
        ) : (
          <div
            className={`flex h-11 w-20 shrink-0 items-center justify-center rounded border sm:h-14 sm:w-28 ${
              dark
                ? "border-white/15 bg-white/5 text-white/60"
                : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)]"
            }`}
          >
            <Gift className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <p
              className={`text-step-body truncate font-semibold ${
                dark ? "text-[var(--reveal-ink)]" : "text-[var(--text)]"
              }`}
            >
              {item.name}
            </p>
            {showFavoriteIndicator && item.isFavorite && (
              <span
                className={`text-step-meta inline-flex items-center gap-1 font-semibold ${
                  dark ? "text-[var(--gold-on-dark)]" : "text-[var(--gold-text)]"
                }`}
              >
                <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Favorito</span>
              </span>
            )}
          </div>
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

      <div className="flex shrink-0 flex-wrap items-center gap-2 self-start sm:self-auto">
        {onToggleFavorite && (
          <button
            type="button"
            onClick={() => onToggleFavorite(item)}
            disabled={togglingFavorite}
            aria-pressed={item.isFavorite}
            className={`text-step-meta ui-transition inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 font-medium disabled:cursor-not-allowed disabled:opacity-60 ${
              item.isFavorite
                ? "border-[var(--gold)] bg-[var(--surface-muted)] text-[var(--gold-text)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--text)]"
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${item.isFavorite ? "fill-current" : ""}`}
              aria-hidden="true"
            />
            <span>{item.isFavorite ? "Favorito" : "Marcar favorito"}</span>
          </button>
        )}

        {onToggleHidden && (
          <button
            type="button"
            onClick={() => onToggleHidden(item)}
            disabled={togglingHidden}
            className="text-step-meta ui-transition inline-flex cursor-pointer items-center rounded-md border border-[var(--border)] px-3 py-1.5 font-medium text-[var(--text)] disabled:opacity-60"
          >
            {item.isHidden ? "Restaurar" : "Ocultar"}
          </button>
        )}

        <a
          href={item.storeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`text-step-meta ui-transition inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-medium ${
            dark
              ? "border-white/25 text-[var(--reveal-ink)] hover:border-white"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--text)]"
          }`}
        >
          <span>Ver en Steam</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </li>
  );
}

export function ExchangeClient({
  user,
  initialExchange,
  initialMyWishlistItems,
}: ExchangeClientProps) {
  const router = useRouter();
  const [exchange, setExchange] = useState<ExchangeDetail>(initialExchange);
  const [myWishlistItems, setMyWishlistItems] = useState<WishlistItemView[]>(
    initialMyWishlistItems,
  );
  const [copied, setCopied] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [confirmingDraw, setConfirmingDraw] = useState(false);
  const [confirmingCancelDraw, setConfirmingCancelDraw] = useState(false);
  const [confirmingDeleteExchange, setConfirmingDeleteExchange] = useState(false);
  const [showOutOfBudgetReceiverGames, setShowOutOfBudgetReceiverGames] =
    useState(false);
  const [receiverWishlistPage, setReceiverWishlistPage] = useState(1);
  const [ownerWishlistPageNumber, setOwnerWishlistPageNumber] = useState(1);
  const [ownerSortDirection, setOwnerSortDirection] = useState<"asc" | "desc">("asc");
  const [receiverSortDirection, setReceiverSortDirection] = useState<"asc" | "desc">("asc");
  const [showHiddenOwnerGames, setShowHiddenOwnerGames] = useState(false);
  const [showOutOfBudgetOwnerGames, setShowOutOfBudgetOwnerGames] = useState(false);
  const [isReceiverWishlistExpanded, setIsReceiverWishlistExpanded] = useState(true);
  const [isOwnerWishlistExpanded, setIsOwnerWishlistExpanded] = useState(true);
  const [loadedReceiverSuggestions, setLoadedReceiverSuggestions] = useState<{
    key: string;
    games: SuggestedGame[];
  } | null>(null);
  const [isRouletteOpen, setIsRouletteOpen] = useState(false);

  const [editingExchange, setEditingExchange] = useState(false);
  const [editTitle, setEditTitle] = useState(initialExchange.title);
  const [editDescription, setEditDescription] = useState(
    initialExchange.description ?? "",
  );
  const [editMinPrice, setEditMinPrice] = useState(
    String(initialExchange.minPriceCents / 100),
  );
  const [editMaxPrice, setEditMaxPrice] = useState(
    String(initialExchange.maxPriceCents / 100),
  );
  const [editEventDate, setEditEventDate] = useState(
    initialExchange.eventDate.slice(0, 10),
  );

  const myParticipant = exchange.myParticipantId
    ? exchange.participants.find((p) => p.id === exchange.myParticipantId) ??
      null
    : null;

  const confirmedCount = exchange.participants.filter((p) => p.confirmed).length;

  const revealKey =
    user && exchange.drawnAt && exchange.myAssignment
      ? getRevealStorageKey(
          exchange.code,
          exchange.myAssignment.id,
          exchange.drawnAt,
        )
      : null;

  const rouletteParticipants: RouletteParticipant[] = exchange.participants
    .filter((p) => p.confirmed)
    .map((p) => ({
      id: p.id,
      personaName: p.user.personaName,
      avatarUrl: p.user.avatarUrl,
    }));

  const rouletteWinner: RouletteParticipant | null = exchange.myAssignment
    ? {
        id: exchange.myAssignment.receiver.id,
        personaName: exchange.myAssignment.receiver.user.personaName,
        avatarUrl: exchange.myAssignment.receiver.user.avatarUrl,
      }
    : null;

  useEffect(() => {
    if (!revealKey) return;

    let active = true;
    const rafId = window.requestAnimationFrame(() => {
      if (active && !hasSeenDrawReveal(window.localStorage, revealKey)) {
        setIsRouletteOpen(true);
      }
    });

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
    };
  }, [revealKey]);

  function handleCloseRoulette() {
    if (revealKey) {
      markDrawRevealSeen(window.localStorage, revealKey);
    }
    setIsRouletteOpen(false);
  }

  const targetWishlistItems = exchange.myAssignment?.receiver.wishlistItems ?? [];
  const receiverSuggestionsKey = exchange.myAssignment
    ? `${exchange.code}:${exchange.myAssignment.id}`
    : null;
  const receiverSuggestions =
    loadedReceiverSuggestions?.key === receiverSuggestionsKey
      ? loadedReceiverSuggestions.games
      : null;
  const targetWishlistPage = getWishlistPage(
    targetWishlistItems,
    showOutOfBudgetReceiverGames,
    receiverWishlistPage,
    10,
    receiverSortDirection,
  );
  const ownerWishlistPage = getOwnerWishlistPage(
    myWishlistItems,
    showHiddenOwnerGames,
    showOutOfBudgetOwnerGames,
    ownerWishlistPageNumber,
    ownerSortDirection,
    10,
  );

  useEffect(() => {
    if (typeof window === "undefined" || window.innerWidth >= 640) return;
    const rafId = window.requestAnimationFrame(() => {
      setIsOwnerWishlistExpanded(false);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    const assignment = exchange.myAssignment;
    if (!assignment || !shouldShowWishlistSuggestions(assignment.receiver.wishlistItems)) return;

    let active = true;
    void fetch(`/api/exchanges/${exchange.code}/suggestions`, {
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) return [];
        const data = (await response.json()) as { suggestions?: SuggestedGame[] };
        return Array.isArray(data.suggestions) ? data.suggestions : [];
      })
      .catch(() => [])
      .then((suggestions) => {
        if (active) {
          setLoadedReceiverSuggestions({
            key: `${exchange.code}:${assignment.id}`,
            games: suggestions,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [exchange.code, exchange.myAssignment]);

  async function refreshExchange() {
    const response = await fetch(`/api/exchanges/${exchange.code}`, {
      cache: "no-store",
    });
    if (response.ok) {
      const data = (await response.json()) as { exchange: ExchangeDetail };
      setExchange(data.exchange);
      if (data.exchange.myWishlistItems) {
        setMyWishlistItems(data.exchange.myWishlistItems);
      }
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
    setFeedbackSuccess(null);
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
        participant?: {
          id: string;
          wishlistStatus?: string;
          wishlistItems?: WishlistItemView[];
        };
        totalCount?: number;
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
      const status = data.participant?.wishlistStatus;
      if (status === "SYNCED") {
        setFeedbackSuccess(
          `Wishlist sincronizada: ${data.totalCount ?? data.participant?.wishlistItems?.length ?? 0} juegos encontrados.`,
        );
      } else if (status === "EMPTY") {
        setFeedbackSuccess("La wishlist de Steam está vacía; no hay juegos para sincronizar.");
      } else if (status === "PRIVATE") {
        setFeedbackError(
          "Steam no permite leer esta wishlist privada. En Steam, ve a Editar perfil > Configuración de privacidad y cambia Detalles de los juegos a Público; después vuelve a sincronizar.",
        );
      } else if (status === "ERROR") {
        setFeedbackError(
          "Steam no pudo responder temporalmente. Tus juegos sincronizados se conservaron; inténtalo de nuevo en unos segundos.",
        );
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

  async function handleCancelDraw() {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    setBusyAction("cancel-draw");
    try {
      const response = await fetch(`/api/exchanges/${exchange.code}/draw`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedbackError(data.error ?? "No se pudo cancelar el sorteo.");
        return;
      }
      setConfirmingCancelDraw(false);
      setIsRouletteOpen(false);
      await refreshExchange();
      setFeedbackSuccess(
        "Sorteo cancelado. Se eliminaron las asignaciones y se reabrió el registro.",
      );
    } catch {
      setFeedbackError("Error de conexión al cancelar el sorteo.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDeleteExchange() {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    setBusyAction("delete-exchange");
    try {
      const response = await fetch(`/api/exchanges/${exchange.code}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedbackError(data.error ?? "No se pudo eliminar el intercambio.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setFeedbackError("Error de conexión al eliminar el intercambio.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleToggleFavorite(item: WishlistItemView) {
    setFeedbackError(null);
    const nextValue = !item.isFavorite;
    setMyWishlistItems((prev) =>
      prev.map((entry) =>
        entry.id === item.id ? { ...entry, isFavorite: nextValue } : entry,
      ),
    );
    setBusyAction(`favorite:${item.id}`);
    try {
      const response = await fetch(
        `/api/exchanges/${exchange.code}/wishlist/${item.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isFavorite: nextValue }),
        },
      );
      const data = (await response.json()) as {
        item?: { isFavorite: boolean };
        error?: string;
      };
      if (!response.ok) {
        setMyWishlistItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id
              ? { ...entry, isFavorite: item.isFavorite }
              : entry,
          ),
        );
        setFeedbackError(
          data.error ?? "No se pudo actualizar el juego favorito.",
        );
        return;
      }
      if (data.item) {
        const confirmedFavorite = data.item.isFavorite;
        setMyWishlistItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id
              ? { ...entry, isFavorite: confirmedFavorite }
              : entry,
          ),
        );
      }
    } catch {
      setMyWishlistItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id
            ? { ...entry, isFavorite: item.isFavorite }
            : entry,
        ),
      );
      setFeedbackError("Error de conexión al actualizar favorito.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleToggleHidden(item: WishlistItemView) {
    const nextValue = !item.isHidden;
    let updateSucceeded = false;
    setMyWishlistItems((previous) =>
      previous.map((entry) => entry.id === item.id ? { ...entry, isHidden: nextValue } : entry),
    );
    setBusyAction(`hidden:${item.id}`);
    try {
      const response = await fetch(`/api/exchanges/${exchange.code}/wishlist/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isHidden: nextValue }),
      });
      const data = (await response.json()) as { item?: { isHidden: boolean }; error?: string };
      if (!response.ok) {
        setMyWishlistItems((previous) => previous.map((entry) =>
          entry.id === item.id ? { ...entry, isHidden: item.isHidden } : entry,
        ));
        setFeedbackError(data.error ?? "No se pudo actualizar el estado del juego.");
        return;
      }
      updateSucceeded = true;
      if (data.item) {
        setMyWishlistItems((previous) => previous.map((entry) =>
          entry.id === item.id ? { ...entry, isHidden: data.item!.isHidden } : entry,
        ));
      }
      setOwnerWishlistPageNumber(1);
      await refreshExchange();
    } catch {
      if (!updateSucceeded) {
        setMyWishlistItems((previous) => previous.map((entry) =>
          entry.id === item.id ? { ...entry, isHidden: item.isHidden } : entry,
        ));
        setFeedbackError("Error de conexión al actualizar el juego.");
      } else {
        setFeedbackError("El cambio se guardó, pero no se pudo actualizar la vista.");
      }
    } finally {
      setBusyAction(null);
    }
  }

  async function handleToggleGiftScheduled() {
    if (!exchange.myAssignment) return;
    setFeedbackError(null);
    const nextValue = !exchange.myAssignment.giftScheduled;
    setBusyAction("gift-status");
    try {
      const response = await fetch(
        `/api/exchanges/${exchange.code}/gift-status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ giftScheduled: nextValue }),
        },
      );
      const data = (await response.json()) as {
        giftScheduled?: boolean;
        giftScheduledAt?: string | null;
        error?: string;
      };
      if (!response.ok) {
        setFeedbackError(
          data.error ?? "No se pudo actualizar el estado del regalo.",
        );
        return;
      }
      setExchange((prev) => {
        if (!prev.myAssignment) return prev;
        return {
          ...prev,
          myAssignment: {
            ...prev.myAssignment,
            giftScheduled: Boolean(data.giftScheduled),
            giftScheduledAt: data.giftScheduledAt ?? null,
          },
        };
      });
      if (exchange.isAdmin) {
        await refreshExchange();
      }
    } catch {
      setFeedbackError("Error de conexión al actualizar el estado del regalo.");
    } finally {
      setBusyAction(null);
    }
  }

  function openEditForm() {
    setEditTitle(exchange.title);
    setEditDescription(exchange.description ?? "");
    setEditMinPrice(String(exchange.minPriceCents / 100));
    setEditMaxPrice(String(exchange.maxPriceCents / 100));
    setEditEventDate(exchange.eventDate.slice(0, 10));
    setFeedbackError(null);
    setEditingExchange(true);
  }

  async function handleSaveExchange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedbackError(null);

    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setFeedbackError("El título del intercambio es obligatorio.");
      return;
    }

    const parsedMin = Number(editMinPrice);
    const parsedMax = Number(editMaxPrice);
    if (!Number.isFinite(parsedMin) || parsedMin < 0) {
      setFeedbackError("El precio mínimo debe ser mayor o igual a 0.");
      return;
    }
    if (!Number.isFinite(parsedMax) || parsedMax < parsedMin) {
      setFeedbackError(
        "El precio máximo debe ser mayor o igual al precio mínimo.",
      );
      return;
    }
    if (!editEventDate) {
      setFeedbackError("Selecciona la fecha del intercambio.");
      return;
    }

    setBusyAction("edit-exchange");
    try {
      const response = await fetch(`/api/exchanges/${exchange.code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          description: editDescription.trim() || null,
          minPriceCents: Math.round(parsedMin * 100),
          maxPriceCents: Math.round(parsedMax * 100),
          eventDate: new Date(`${editEventDate}T12:00:00`).toISOString(),
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedbackError(data.error ?? "No se pudo actualizar el intercambio.");
        return;
      }
      setEditingExchange(false);
      await refreshExchange();
    } catch {
      setFeedbackError("Error de conexión al guardar los cambios.");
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
      {feedbackSuccess && (
        <div
          role="status"
          className="mt-6 rounded-md border border-[var(--forest)]/30 bg-[var(--forest)]/5 px-4 py-3 text-[var(--forest)]"
        >
          <p className="text-step-body font-medium">{feedbackSuccess}</p>
        </div>
      )}

      {/* Post-draw: Incoming gift scheduled banner (Receiver notice) */}
      {user &&
        exchange.drawnAt &&
        exchange.myIncomingGiftStatus?.giftScheduled && (
          <div
            role="status"
            className="mt-6 flex items-center gap-3 rounded-lg border border-[var(--gold)]/60 bg-[var(--surface-muted)] px-5 py-4 text-[var(--text)]"
          >
            <Gift
              className="h-5 w-5 shrink-0 text-[var(--gold-text)]"
              aria-hidden="true"
            />
            <p className="text-step-body font-semibold">
              ¡Tu amigo secreto ya tiene tu regalo programado!
            </p>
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
              className="text-step-body ui-transition inline-flex items-center rounded-md bg-[var(--crimson-surface)] px-5 py-2.5 font-semibold text-white hover:bg-[var(--crimson-hover)]"
            >
              Iniciar sesión con Steam
            </a>
          </div>
        </section>
      )}

      {/* Post-draw: My Secret Santa reveal */}
      {user && exchange.drawnAt && exchange.myAssignment && (
        <section className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--reveal-bg)] p-6 text-[var(--reveal-ink)] sm:p-8">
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
            <div className="flex flex-wrap items-center gap-4">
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

              <button
                type="button"
                onClick={handleToggleGiftScheduled}
                disabled={busyAction !== null}
                aria-pressed={exchange.myAssignment.giftScheduled}
                className={`text-step-meta ui-transition inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3.5 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${
                  exchange.myAssignment.giftScheduled
                    ? "border-[var(--gold-on-dark)] bg-[var(--gold-on-dark)] text-[#0b1714]"
                    : "border-white/30 bg-white/10 text-[var(--reveal-ink)] hover:border-white"
                }`}
              >
                {exchange.myAssignment.giftScheduled ? (
                  <span>Regalo programado ✓</span>
                ) : (
                  <>
                    <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Marcar regalo como programado</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsRouletteOpen(true)}
                className="text-step-meta ui-transition inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/25 bg-transparent px-3 py-2 font-medium text-white/85 hover:border-white/60 hover:text-[var(--reveal-ink)]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ver ruleta de nuevo</span>
              </button>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                aria-expanded={isReceiverWishlistExpanded}
                onClick={() => setIsReceiverWishlistExpanded((open) => !open)}
                className="text-step-heading inline-flex cursor-pointer items-center gap-2 font-semibold text-[var(--reveal-ink)] hover:opacity-90"
              >
                <span>
                  Juegos de su lista de deseos ({targetWishlistPage.totalCount})
                </span>
                {isReceiverWishlistExpanded ? (
                  <ChevronUp className="h-4 w-4 text-white/75" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-white/75" aria-hidden="true" />
                )}
              </button>
              {isReceiverWishlistExpanded && targetWishlistItems.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={showOutOfBudgetReceiverGames}
                    onClick={() => {
                      setShowOutOfBudgetReceiverGames((show) => !show);
                      setReceiverWishlistPage(1);
                    }}
                    className="text-step-meta rounded-md border border-white/30 bg-white/10 px-3 py-1.5 font-medium text-[var(--reveal-ink)] hover:border-white"
                  >
                    {showOutOfBudgetReceiverGames
                      ? "Ocultar juegos fuera del presupuesto"
                      : "Mostrar juegos fuera del presupuesto"}
                  </button>
                  <label className="text-step-meta flex items-center gap-2 text-white/90">
                    Precio
                    <select value={receiverSortDirection} onChange={(event) => { setReceiverSortDirection(event.target.value as "asc" | "desc"); setReceiverWishlistPage(1); }} className="rounded border border-white/30 bg-[#14241f] px-2 py-1">
                      <option value="asc">Menor a mayor</option>
                      <option value="desc">Mayor a menor</option>
                    </select>
                  </label>
                </div>
              )}
            </div>

            {isReceiverWishlistExpanded && (targetWishlistItems.length === 0 ? (
              <div className="mt-3">
                <p className="text-step-body text-white/80">
                  Esta persona aún no tiene juegos en su lista de deseos sincronizada.
                </p>
                {receiverSuggestions === null ? (
                  <p className="text-step-meta mt-3 text-white/70">
                    Buscando sugerencias dentro del presupuesto...
                  </p>
                ) : receiverSuggestions.length === 0 ? (
                  <p className="text-step-meta mt-3 text-white/70">
                    No hay sugerencias disponibles por el momento.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-white/15">
                    {receiverSuggestions.map((game) => (
                      <li
                        key={game.appId}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <span className="text-step-body font-medium">
                          {game.name}
                        </span>
                        <a
                          href={game.storeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-step-meta text-[var(--gold-on-dark)] hover:underline"
                        >
                          {formatPriceCents(game.priceCents, game.currency)} · Ver en Steam
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : targetWishlistPage.items.length === 0 ? (
              <p className="text-step-body mt-3 text-white/80">
                No hay juegos elegibles en el presupuesto actual. Puedes mostrar los juegos fuera del presupuesto.
              </p>
            ) : (
              <>
                <ul className="mt-2 divide-y divide-white/15">
                  {targetWishlistPage.items.map((item) => (
                    <WishlistGameRow
                      key={item.id}
                      item={item}
                      dark
                      showFavoriteIndicator
                    />
                  ))}
                </ul>
                <WishlistPagination
                  page={targetWishlistPage.page}
                  pageCount={targetWishlistPage.pageCount}
                  onPageChange={setReceiverWishlistPage}
                  ariaLabel="Paginación de juegos de wishlist"
                  dark
                />
              </>
            ))}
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
                    className="text-step-body ui-transition inline-flex cursor-pointer items-center gap-2 rounded-md bg-[var(--crimson-surface)] px-5 py-2.5 font-semibold text-white hover:bg-[var(--crimson-hover)] disabled:cursor-not-allowed disabled:opacity-60"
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
                    className="text-step-meta ui-transition inline-flex cursor-pointer items-center gap-2 rounded-md bg-[var(--forest)] px-4 py-2 font-medium text-[var(--forest-ink)] hover:bg-[var(--crimson-surface)] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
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

          {exchange.isParticipant && myWishlistItems.length > 0 && (
            <div className="mt-6 border-t border-[var(--border)] pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  aria-expanded={isOwnerWishlistExpanded}
                  onClick={() => setIsOwnerWishlistExpanded((open) => !open)}
                  className="text-step-heading tabular-nums inline-flex cursor-pointer items-center gap-2 font-semibold text-[var(--forest)] hover:opacity-85"
                >
                  <span>
                    {showHiddenOwnerGames ? "Juegos ocultos" : "Tu wishlist"} ({ownerWishlistPage.totalCount})
                  </span>
                  {isOwnerWishlistExpanded ? (
                    <ChevronUp className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                  )}
                </button>
                {isOwnerWishlistExpanded && (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => { setShowHiddenOwnerGames((hidden) => !hidden); setOwnerWishlistPageNumber(1); }} className="text-step-meta rounded-md border border-[var(--border)] px-3 py-1.5">
                      {showHiddenOwnerGames ? "Ver juegos visibles" : `Ver ocultos (${myWishlistItems.filter((item) => item.isHidden).length})`}
                    </button>
                    {!showHiddenOwnerGames && <button type="button" aria-pressed={showOutOfBudgetOwnerGames} onClick={() => { setShowOutOfBudgetOwnerGames((show) => !show); setOwnerWishlistPageNumber(1); }} className="text-step-meta rounded-md border border-[var(--border)] px-3 py-1.5">
                      {showOutOfBudgetOwnerGames ? "Solo dentro del presupuesto" : "Incluir fuera del presupuesto"}
                    </button>}
                    <label className="text-step-meta flex items-center gap-2 text-[var(--text)]">
                      Precio
                      <select value={ownerSortDirection} onChange={(event) => { setOwnerSortDirection(event.target.value as "asc" | "desc"); setOwnerWishlistPageNumber(1); }} className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1">
                        <option value="asc">Menor a mayor</option>
                        <option value="desc">Mayor a menor</option>
                      </select>
                    </label>
                  </div>
                )}
              </div>
              {!isOwnerWishlistExpanded ? (
                <p className="text-step-meta mt-2 text-[var(--text-muted)]">
                  Lista contraída ({myWishlistItems.length} juegos sincronizados). Toca el título para expandirla.
                </p>
              ) : (
                <>
                  {ownerWishlistPage.items.length === 0 ? (
                    <p className="text-step-body mt-3 text-[var(--text-muted)]">
                      {showHiddenOwnerGames ? "No tienes juegos ocultos." : "No hay juegos en esta vista."}
                    </p>
                  ) : (
                    <ul className="mt-2 divide-y divide-[var(--border)]">
                      {ownerWishlistPage.items.map((item) => (
                        <WishlistGameRow
                          key={item.id}
                          item={item}
                          onToggleFavorite={handleToggleFavorite}
                          togglingFavorite={busyAction === `favorite:${item.id}`}
                          onToggleHidden={handleToggleHidden}
                          togglingHidden={busyAction === `hidden:${item.id}`}
                        />
                      ))}
                    </ul>
                  )}
                  <WishlistPagination
                    page={ownerWishlistPage.page}
                    pageCount={ownerWishlistPage.pageCount}
                    onPageChange={setOwnerWishlistPageNumber}
                    ariaLabel="Paginación de tu wishlist"
                  />
                </>
              )}
            </div>
          )}
        </section>
      )}

      {/* Surprise Me Recommendations (logged in) */}
      {user && (
        <SurpriseMeSection
          exchangeCode={exchange.code}
          currency={exchange.currency}
          isParticipant={exchange.isParticipant}
          onSyncWishlist={() => handleSync()}
          isSyncing={busyAction === "sync"}
        />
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
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    editingExchange
                      ? setEditingExchange(false)
                      : openEditForm()
                  }
                  disabled={busyAction !== null}
                  className="text-step-meta ui-transition inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 font-medium text-[var(--text)] hover:border-[var(--forest)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {editingExchange ? "Cerrar edición" : "Editar intercambio"}
                  </span>
                </button>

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
              </div>
            )}
          </div>

          {/* Pre-draw: Edit Exchange Form */}
          {!exchange.drawnAt && editingExchange && (
            <form
              onSubmit={handleSaveExchange}
              className="mt-6 space-y-4 border-b border-[var(--border)] pb-6"
            >
              <h3 className="text-step-heading font-semibold text-[var(--text)]">
                Editar detalles del intercambio
              </h3>

              <div>
                <label
                  htmlFor="edit-exchange-title"
                  className="text-step-meta block font-medium text-[var(--text)]"
                >
                  Título del intercambio
                </label>
                <input
                  id="edit-exchange-title"
                  type="text"
                  required
                  maxLength={120}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="text-step-body ui-transition mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-[var(--text)] focus:border-[var(--forest)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-exchange-description"
                  className="text-step-meta block font-medium text-[var(--text)]"
                >
                  Descripción opcional
                </label>
                <textarea
                  id="edit-exchange-description"
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="text-step-body ui-transition mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-[var(--text)] focus:border-[var(--forest)] focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="edit-exchange-min-price"
                    className="text-step-meta block font-medium text-[var(--text)]"
                  >
                    Precio mínimo ({exchange.currency})
                  </label>
                  <input
                    id="edit-exchange-min-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={editMinPrice}
                    onChange={(e) => setEditMinPrice(e.target.value)}
                    className="text-step-body tabular-nums ui-transition mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-[var(--text)] focus:border-[var(--forest)] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-exchange-max-price"
                    className="text-step-meta block font-medium text-[var(--text)]"
                  >
                    Precio máximo ({exchange.currency})
                  </label>
                  <input
                    id="edit-exchange-max-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={editMaxPrice}
                    onChange={(e) => setEditMaxPrice(e.target.value)}
                    className="text-step-body tabular-nums ui-transition mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-[var(--text)] focus:border-[var(--forest)] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-exchange-date"
                    className="text-step-meta block font-medium text-[var(--text)]"
                  >
                    Fecha del intercambio
                  </label>
                  <input
                    id="edit-exchange-date"
                    type="date"
                    required
                    value={editEventDate}
                    onChange={(e) => setEditEventDate(e.target.value)}
                    className="text-step-body tabular-nums ui-transition mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-[var(--text)] focus:border-[var(--forest)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="text-step-meta ui-transition cursor-pointer rounded-md bg-[var(--forest)] px-4 py-2 font-semibold text-[var(--forest-ink)] hover:bg-[var(--forest-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busyAction === "edit-exchange"
                    ? "Guardando..."
                    : "Guardar cambios"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingExchange(false)}
                  disabled={busyAction !== null}
                  className="text-step-meta ui-transition cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 font-medium text-[var(--text)] hover:border-[var(--text)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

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
                      className="text-step-body ui-transition inline-flex cursor-pointer items-center gap-2 rounded-md bg-[var(--crimson-surface)] px-5 py-2.5 font-semibold text-white hover:bg-[var(--crimson-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Shuffle className="h-4 w-4" aria-hidden="true" />
                      <span>Realizar sorteo</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 rounded-md border border-[var(--crimson)]/30 bg-[var(--crimson)]/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-step-body font-medium text-[var(--text)]">
                      ¿Confirmas realizar el sorteo ahora? Esta acción cerrará
                      el registro hasta que el organizador cancele el sorteo.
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
                        className="text-step-meta ui-transition cursor-pointer rounded-md bg-[var(--crimson-surface)] px-4 py-2 font-semibold text-white hover:bg-[var(--crimson-hover)] disabled:cursor-not-allowed disabled:opacity-60"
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
                      <th className="px-4 py-3">Estado del regalo</th>
                      <th className="px-4 py-3 text-right">
                        Juegos elegibles del receptor
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {exchange.allAssignments.map((assignment) => {
                      const eligibleItems = [
                        ...assignment.receiver.wishlistItems.filter(
                          (item) => item.eligible,
                        ),
                      ].sort(
                        (a, b) => Number(b.isFavorite) - Number(a.isFavorite),
                      );
                      const favoriteItems = eligibleItems.filter(
                        (item) => item.isFavorite,
                      );
                      return (
                        <tr key={assignment.id}>
                          <td className="text-step-body px-4 py-3 font-medium text-[var(--text)]">
                            {assignment.giver.user.personaName}
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-step-body font-medium text-[var(--forest)]">
                              {assignment.receiver.user.personaName}
                            </p>
                            {favoriteItems.length > 0 && (
                              <p className="text-step-meta mt-0.5 flex flex-wrap items-center gap-1.5 text-[var(--gold-text)]">
                                <Star
                                  className="h-3.5 w-3.5 shrink-0 fill-current"
                                  aria-hidden="true"
                                />
                                <span className="font-semibold">Favorito:</span>
                                <span className="text-[var(--text-muted)]">
                                  {favoriteItems.map((f) => f.name).join(", ")}
                                </span>
                              </p>
                            )}
                          </td>
                          <td className="text-step-body px-4 py-3">
                            <span
                              className={
                                assignment.giftScheduled
                                  ? "font-medium text-[var(--forest)]"
                                  : "text-[var(--text-muted)]"
                              }
                            >
                              {assignment.giftScheduled
                                ? "Programado"
                                : "Pendiente"}
                            </span>
                          </td>
                          <td className="text-step-body tabular-nums px-4 py-3 text-right font-semibold text-[var(--text)]">
                            {eligibleItems.length}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 border-t border-[var(--border)] pt-5">
                {!confirmingCancelDraw ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-step-body text-[var(--text-muted)]">
                      ¿Necesitas ajustar participantes? Puedes cancelar el
                      sorteo para eliminar las asignaciones y reabrir el
                      registro.
                    </p>
                    <button
                      type="button"
                      onClick={() => setConfirmingCancelDraw(true)}
                      disabled={busyAction !== null}
                      className="text-step-body ui-transition inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-md border border-[var(--crimson)]/40 bg-[var(--surface)] px-4 py-2 font-semibold text-[var(--crimson)] hover:bg-[var(--crimson)]/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>Cancelar sorteo</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 rounded-md border border-[var(--crimson)]/30 bg-[var(--crimson)]/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-step-body font-medium text-[var(--text)]">
                      ¿Confirmas cancelar el sorteo? Se eliminarán todas las
                      asignaciones actuales y se reabrirá el registro.
                    </p>
                    <div className="flex shrink-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setConfirmingCancelDraw(false)}
                        disabled={busyAction !== null}
                        className="text-step-meta ui-transition cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 font-medium text-[var(--text)] hover:border-[var(--text)]"
                      >
                        Volver
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelDraw}
                        disabled={busyAction !== null}
                        className="text-step-meta ui-transition cursor-pointer rounded-md bg-[var(--crimson-surface)] px-4 py-2 font-semibold text-white hover:bg-[var(--crimson-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {busyAction === "cancel-draw"
                          ? "Cancelando..."
                          : "Confirmar cancelación"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mt-6 border-t border-[var(--border)] pt-6">
            {!confirmingDeleteExchange ? (
              <div className="flex flex-col gap-3 rounded-md border border-[var(--crimson)]/30 bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-step-body font-medium text-[var(--text)]">
                    Zona de peligro
                  </p>
                  <p className="text-step-meta text-[var(--text-muted)]">
                    Cierra el intercambio de forma permanente y elimina todos
                    los participantes, wishlists y asignaciones.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmingDeleteExchange(true)}
                  disabled={busyAction !== null}
                  className="text-step-body ui-transition inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-md border border-[var(--crimson)]/40 bg-[var(--surface)] px-4 py-2 font-semibold text-[var(--crimson)] hover:bg-[var(--crimson)]/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Eliminar intercambio</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3 rounded-md border border-[var(--crimson)]/40 bg-[var(--crimson)]/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-step-body font-medium text-[var(--text)]">
                  ¿Confirmas eliminar este intercambio? Se cerrará de forma
                  permanente y se borrarán todos los participantes, wishlists y
                  asignaciones. Esta acción no se puede deshacer.
                </p>
                <div className="flex shrink-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmingDeleteExchange(false)}
                    disabled={busyAction !== null}
                    className="text-step-meta ui-transition cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 font-medium text-[var(--text)] hover:border-[var(--text)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Volver
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteExchange}
                    disabled={busyAction !== null}
                    className="text-step-meta ui-transition cursor-pointer rounded-md bg-[var(--crimson-surface)] px-4 py-2 font-semibold text-white hover:bg-[var(--crimson-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busyAction === "delete-exchange"
                      ? "Eliminando..."
                      : "Confirmar eliminación"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {user && exchange.drawnAt && rouletteWinner && (
        <DrawRouletteOverlay
          isOpen={isRouletteOpen}
          exchangeTitle={exchange.title}
          participants={rouletteParticipants}
          winner={rouletteWinner}
          onClose={handleCloseRoulette}
        />
      )}
    </div>
  );
}
