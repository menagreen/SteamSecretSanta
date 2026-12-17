"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  buildRouletteReel,
  type RouletteParticipant,
  type RouletteReel,
} from "@/lib/draw-roulette";

interface DrawRouletteOverlayProps {
  isOpen: boolean;
  exchangeTitle: string;
  participants: RouletteParticipant[];
  winner: RouletteParticipant;
  onClose: () => void;
}

const SPIN_DURATION_MS = 4800;

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface DrawRouletteStageProps {
  exchangeTitle: string;
  participants: RouletteParticipant[];
  winner: RouletteParticipant;
  onClose: () => void;
}

function DrawRouletteStage({
  exchangeTitle,
  participants,
  winner,
  onClose,
}: DrawRouletteStageProps) {
  const [reel] = useState<RouletteReel>(() =>
    buildRouletteReel(participants, winner),
  );
  const [phase, setPhase] = useState<"spinning" | "revealed">(() =>
    prefersReducedMotion() ? "revealed" : "spinning",
  );

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const startCardRef = useRef<HTMLDivElement | null>(null);
  const winnerCardRef = useRef<HTMLDivElement | null>(null);
  const ctaButtonRef = useRef<HTMLButtonElement | null>(null);

  const getPositions = useCallback(() => {
    const viewport = viewportRef.current;
    const winnerCard = winnerCardRef.current;
    if (!viewport || !winnerCard) return null;

    const viewportCenter = viewport.clientWidth / 2;
    const winnerCenter = winnerCard.offsetLeft + winnerCard.offsetWidth / 2;
    const targetX = viewportCenter - winnerCenter;

    const startCard = startCardRef.current;
    const startCenter = startCard
      ? startCard.offsetLeft + startCard.offsetWidth / 2
      : winnerCard.offsetWidth / 2;
    const startX = viewportCenter - startCenter;

    return { startX, targetX };
  }, []);

  const snapToWinner = useCallback(() => {
    const track = trackRef.current;
    const positions = getPositions();
    if (track && positions) {
      track.style.transform = `translate3d(${positions.targetX}px, 0, 0)`;
    }
  }, [getPositions]);

  const handleSkip = useCallback(() => {
    snapToWinner();
    setPhase("revealed");
  }, [snapToWinner]);

  // Close on Escape key
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // Lock background scroll while overlay is open
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Run smooth quartic ease-out animation via requestAnimationFrame
  useEffect(() => {
    if (phase !== "spinning") {
      snapToWinner();
      return;
    }

    let rafId = 0;
    let startTime: number | null = null;

    const step = (timestamp: number) => {
      if (startTime === null) {
        startTime = timestamp;
      }

      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / SPIN_DURATION_MS);
      const eased = easeOutQuart(progress);

      const track = trackRef.current;
      const positions = getPositions();
      if (track && positions) {
        const currentX =
          positions.startX + (positions.targetX - positions.startX) * eased;
        track.style.transform = `translate3d(${currentX}px, 0, 0)`;
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setPhase("revealed");
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, getPositions, snapToWinner]);

  // Keep winner centered on viewport resize once revealed
  useEffect(() => {
    if (phase !== "revealed") return;
    const onResize = () => snapToWinner();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [phase, snapToWinner]);

  // Move focus to primary CTA once revealed
  useEffect(() => {
    if (phase === "revealed") {
      ctaButtonRef.current?.focus();
    }
  }, [phase]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="draw-roulette-heading"
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#0b1714] text-[#f6f7f4]"
    >
      {/* Subtle radial forest & gold glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 50% 45%, rgba(18, 53, 36, 0.72) 0%, rgba(11, 23, 20, 0.25) 55%, rgba(11, 23, 20, 0.95) 100%), radial-gradient(circle at 50% 50%, rgba(226, 184, 87, 0.12) 0%, transparent 55%)",
        }}
      />

      {/* Top bar */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-5 pt-5 sm:px-8 sm:pt-7">
        <div className="min-w-0">
          <p className="text-step-meta truncate font-medium text-[var(--gold-on-dark)]">
            {exchangeTitle}
          </p>
          <h2
            id="draw-roulette-heading"
            className="font-display text-[1.5rem] leading-tight font-semibold tracking-[-0.02em] text-[#f6f7f4] sm:text-[1.875rem]"
          >
            {phase === "spinning"
              ? "Sorteando tu amigo secreto..."
              : "¡Resultado del sorteo!"}
          </h2>
        </div>

        {phase === "spinning" && (
          <button
            type="button"
            onClick={handleSkip}
            className="text-step-meta ui-transition shrink-0 cursor-pointer rounded-md border border-white/25 bg-white/10 px-3.5 py-2 font-medium text-[#f6f7f4] hover:border-white/60 hover:bg-white/15"
          >
            Saltar animación
          </button>
        )}
      </header>

      {/* Center roulette stage */}
      <div className="relative z-10 my-auto flex flex-col items-center py-6">
        {/* Festive sparkle accents on reveal */}
        {phase === "revealed" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-4 mx-auto flex max-w-xl justify-between px-10 opacity-90"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6 text-[var(--gold-on-dark)]"
              fill="currentColor"
            >
              <path d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5L12 1Z" />
            </svg>
            <svg
              viewBox="0 0 24 24"
              className="mt-4 h-4 w-4 text-[var(--crimson)]"
              fill="currentColor"
            >
              <path d="M12 2L14 10L22 12L14 14L12 22L10 14L2 12L10 10L12 2Z" />
            </svg>
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5 text-[var(--gold-on-dark)]"
              fill="currentColor"
            >
              <path d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5L12 1Z" />
            </svg>
          </div>
        )}

        {/* Roulette viewport */}
        <div
          ref={viewportRef}
          className="relative w-full overflow-hidden border-y border-white/10 bg-[#0d1c18]/80 py-7 sm:py-9"
        >
          {/* Center glowing pointer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 z-20 -translate-x-1/2"
          >
            <div className="h-full w-[2px] bg-gradient-to-b from-[var(--gold-on-dark)] via-[var(--crimson)] to-[var(--gold-on-dark)] shadow-[0_0_14px_rgba(226,184,87,0.85)]" />
            <div className="absolute -top-0.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-[var(--gold-on-dark)] shadow-[0_0_10px_rgba(226,184,87,0.9)]" />
            <div className="absolute -bottom-0.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-[var(--crimson)] shadow-[0_0_10px_rgba(220,38,38,0.9)]" />
          </div>

          {/* Left & right edge fade masks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#0b1714] to-transparent sm:w-32"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#0b1714] to-transparent sm:w-32"
          />

          {/* Horizontal reel track */}
          <div
            ref={trackRef}
            className="flex items-center gap-3 will-change-transform sm:gap-4"
          >
            {reel.slots.map((slot, index) => {
              const isWinnerSlot = index === reel.winnerIndex;
              const isRevealedWinner = phase === "revealed" && isWinnerSlot;
              const isDimmed = phase === "revealed" && !isWinnerSlot;

              return (
                <div
                  key={`${slot.id}-${index}`}
                  ref={
                    index === 2
                      ? startCardRef
                      : isWinnerSlot
                        ? winnerCardRef
                        : undefined
                  }
                  className={`flex w-[132px] shrink-0 flex-col items-center rounded-xl border px-3 py-4 transition-[opacity,transform,border-color,box-shadow] duration-300 sm:w-[156px] sm:px-4 sm:py-5 ${
                    isRevealedWinner
                      ? "scale-[1.04] border-[var(--gold-on-dark)] bg-[#142e26] shadow-[0_0_32px_rgba(226,184,87,0.35)]"
                      : "border-white/12 bg-[#12231e]"
                  } ${isDimmed ? "opacity-40" : "opacity-100"}`}
                >
                  <img
                    src={slot.avatarUrl}
                    alt={slot.personaName}
                    className={`h-16 w-16 rounded-full border-2 object-cover sm:h-20 sm:w-20 ${
                      isRevealedWinner
                        ? "border-[var(--gold-on-dark)]"
                        : "border-white/20"
                    }`}
                  />
                  <p
                    className={`text-step-meta sm:text-step-body mt-3 w-full truncate text-center font-semibold ${
                      isRevealedWinner
                        ? "text-[var(--gold-on-dark)]"
                        : "text-[#f6f7f4]"
                    }`}
                  >
                    {slot.personaName}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Revealed winner announcement & CTA */}
        <div className="mt-7 flex min-h-[140px] flex-col items-center px-5 text-center sm:mt-8">
          {phase === "revealed" ? (
            <>
              <div className="flex items-center gap-2 text-[var(--gold-on-dark)]">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
                <p className="font-display text-[1.5rem] leading-tight font-semibold tracking-[-0.02em] text-[#f6f7f4] sm:text-[2rem]">
                  ¡Te tocó regalarle a{" "}
                  <span className="text-[var(--gold-on-dark)]">
                    {winner.personaName}
                  </span>
                  !
                </p>
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-step-body mt-2 max-w-[46ch] text-white/75">
                Explora su lista de deseos dentro del presupuesto para elegir el
                regalo ideal.
              </p>
              <button
                ref={ctaButtonRef}
                type="button"
                onClick={onClose}
                className="text-step-body ui-transition mt-5 inline-flex cursor-pointer items-center rounded-md bg-[var(--gold-on-dark)] px-6 py-2.5 font-semibold text-[#0b1714] hover:brightness-110"
              >
                Ver su lista de deseos
              </button>
            </>
          ) : (
            <p className="text-step-body text-white/65">
              Preparando tu asignación secreta...
            </p>
          )}
        </div>
      </div>

      {/* Bottom spacer for balanced vertical framing */}
      <div className="relative z-10 h-4 sm:h-6" aria-hidden="true" />
    </div>
  );
}

export function DrawRouletteOverlay({
  isOpen,
  exchangeTitle,
  participants,
  winner,
  onClose,
}: DrawRouletteOverlayProps) {
  if (!isOpen) return null;

  return (
    <DrawRouletteStage
      exchangeTitle={exchangeTitle}
      participants={participants}
      winner={winner}
      onClose={onClose}
    />
  );
}
