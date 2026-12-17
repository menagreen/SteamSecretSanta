export interface RouletteParticipant {
  id: string;
  personaName: string;
  avatarUrl: string;
}

export interface RouletteReel {
  slots: RouletteParticipant[];
  winnerIndex: number;
}

function deduplicateParticipants(
  participants: RouletteParticipant[],
  winner: RouletteParticipant,
): RouletteParticipant[] {
  const byId = new Map<string, RouletteParticipant>();
  for (const participant of participants) {
    if (!byId.has(participant.id)) {
      byId.set(participant.id, participant);
    }
  }
  if (!byId.has(winner.id)) {
    byId.set(winner.id, winner);
  }
  return Array.from(byId.values());
}

function pickDifferentParticipant(
  pool: RouletteParticipant[],
  excludedIds: Set<string>,
): RouletteParticipant {
  const candidates = pool.filter((item) => !excludedIds.has(item.id));
  const source = candidates.length > 0 ? candidates : pool;
  const randomIndex = Math.floor(Math.random() * source.length);
  return source[randomIndex];
}

/**
 * Builds a horizontal roulette reel containing every participant at least once
 * and landing on `winner` at `winnerIndex` with no adjacent duplicates when
 * at least two participants exist.
 */
export function buildRouletteReel(
  participants: RouletteParticipant[],
  winner: RouletteParticipant,
): RouletteReel {
  const pool = deduplicateParticipants(participants, winner);
  const totalSlots = Math.max(48, pool.length + 12);
  const winnerIndex = totalSlots - 7;

  if (pool.length === 1) {
    return {
      slots: Array.from({ length: totalSlots }, () => winner),
      winnerIndex,
    };
  }

  const slots: RouletteParticipant[] = new Array(totalSlots);
  const shuffledPool = [...pool];
  for (let i = shuffledPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledPool[i], shuffledPool[j]] = [shuffledPool[j], shuffledPool[i]];
  }

  for (let i = 0; i < totalSlots; i++) {
    if (i === winnerIndex) {
      slots[i] = winner;
      continue;
    }

    if (i < shuffledPool.length && shuffledPool[i].id !== slots[i - 1]?.id) {
      slots[i] = shuffledPool[i];
      continue;
    }

    const excluded = new Set<string>();
    if (i > 0 && slots[i - 1]) {
      excluded.add(slots[i - 1].id);
    }
    if (i === winnerIndex - 1 || i === winnerIndex + 1) {
      excluded.add(winner.id);
    }
    slots[i] = pickDifferentParticipant(pool, excluded);
  }

  // Ensure every participant appears at least once even if a pool item was skipped
  // to avoid an adjacent duplicate.
  const presentIds = new Set(slots.map((slot) => slot.id));
  for (const participant of pool) {
    if (presentIds.has(participant.id)) continue;

    for (let i = 0; i < totalSlots; i++) {
      if (i === winnerIndex) continue;
      const prevId = i > 0 ? slots[i - 1]?.id : undefined;
      const nextId = i + 1 < totalSlots ? slots[i + 1]?.id : undefined;
      if (prevId !== participant.id && nextId !== participant.id) {
        slots[i] = participant;
        presentIds.add(participant.id);
        break;
      }
    }
  }

  // Re-verify winner neighbors in case replacement touched an adjacent slot.
  for (const neighborIndex of [winnerIndex - 1, winnerIndex + 1]) {
    if (slots[neighborIndex]?.id === winner.id) {
      const excluded = new Set<string>([winner.id]);
      if (neighborIndex > 0 && slots[neighborIndex - 1]) {
        excluded.add(slots[neighborIndex - 1].id);
      }
      if (neighborIndex + 1 < totalSlots && slots[neighborIndex + 1]) {
        excluded.add(slots[neighborIndex + 1].id);
      }
      slots[neighborIndex] = pickDifferentParticipant(pool, excluded);
    }
  }

  return { slots, winnerIndex };
}

export function getRevealStorageKey(
  exchangeCode: string,
  assignmentId: string,
  drawnAt: string,
): string {
  return `secret-santa:roulette-seen:${exchangeCode.trim().toUpperCase()}:${assignmentId}:${drawnAt}`;
}

export function hasSeenDrawReveal(
  storage: Pick<Storage, "getItem"> | null | undefined,
  key: string,
): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function markDrawRevealSeen(
  storage: Pick<Storage, "setItem"> | null | undefined,
  key: string,
): void {
  if (!storage) return;
  try {
    storage.setItem(key, "1");
  } catch {
    // Ignore storage errors (e.g., private browsing quota)
  }
}
