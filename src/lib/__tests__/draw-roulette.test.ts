import { describe, expect, it } from "vitest";
import {
  buildRouletteReel,
  getRevealStorageKey,
  hasSeenDrawReveal,
  markDrawRevealSeen,
  type RouletteParticipant,
} from "../draw-roulette";

const makeParticipant = (id: string, name?: string): RouletteParticipant => ({
  id,
  personaName: name ?? `Player ${id}`,
  avatarUrl: `https://example.com/${id}.jpg`,
});

describe("buildRouletteReel", () => {
  it("places the winner at winnerIndex and includes all participants", () => {
    const participants = [
      makeParticipant("p1", "Alice"),
      makeParticipant("p2", "Bob"),
      makeParticipant("p3", "Charlie"),
      makeParticipant("p4", "Diana"),
    ];
    const winner = participants[2];

    const result = buildRouletteReel(participants, winner);

    expect(result.slots.length).toBeGreaterThanOrEqual(48);
    expect(result.winnerIndex).toBeGreaterThanOrEqual(30);
    expect(result.winnerIndex).toBeLessThan(result.slots.length - 4);
    expect(result.slots[result.winnerIndex]?.id).toBe("p3");

    const seenIds = new Set(result.slots.map((slot) => slot.id));
    for (const p of participants) {
      expect(seenIds.has(p.id)).toBe(true);
    }
  });

  it("includes the winner even if omitted from the participants list", () => {
    const participants = [makeParticipant("p1"), makeParticipant("p2")];
    const winner = makeParticipant("p3", "Winner");

    const result = buildRouletteReel(participants, winner);

    expect(result.slots[result.winnerIndex]?.id).toBe("p3");
    const seenIds = new Set(result.slots.map((slot) => slot.id));
    expect(seenIds.has("p1")).toBe(true);
    expect(seenIds.has("p2")).toBe(true);
    expect(seenIds.has("p3")).toBe(true);
  });

  it("avoids adjacent duplicate cards when there are at least 2 participants", () => {
    const participants = [
      makeParticipant("p1"),
      makeParticipant("p2"),
      makeParticipant("p3"),
    ];
    const winner = participants[0];

    const result = buildRouletteReel(participants, winner);

    for (let i = 1; i < result.slots.length; i++) {
      expect(result.slots[i].id).not.toBe(result.slots[i - 1].id);
    }
  });

  it("scales reel length when there are many participants", () => {
    const participants = Array.from({ length: 60 }, (_, i) =>
      makeParticipant(`p-${i + 1}`),
    );
    const winner = participants[37];

    const result = buildRouletteReel(participants, winner);

    expect(result.slots[result.winnerIndex]?.id).toBe("p-38");
    const seenIds = new Set(result.slots.map((slot) => slot.id));
    expect(seenIds.size).toBe(60);
  });
});

describe("draw reveal storage helpers", () => {
  it("builds a normalized storage key", () => {
    expect(getRevealStorageKey(" abcd1234 ", "assign-1", "2026-12-17T00:00:00.000Z")).toBe(
      "secret-santa:roulette-seen:ABCD1234:assign-1:2026-12-17T00:00:00.000Z",
    );
  });

  it("reads and writes seen state safely", () => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    };
    const key = getRevealStorageKey("CODE", "a1", "2026-12-17");

    expect(hasSeenDrawReveal(mockStorage, key)).toBe(false);
    markDrawRevealSeen(mockStorage, key);
    expect(hasSeenDrawReveal(mockStorage, key)).toBe(true);
  });

  it("handles null or throwing storage gracefully", () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    const key = "k";

    expect(hasSeenDrawReveal(null, key)).toBe(false);
    expect(hasSeenDrawReveal(throwingStorage, key)).toBe(false);
    expect(() => markDrawRevealSeen(null, key)).not.toThrow();
    expect(() => markDrawRevealSeen(throwingStorage, key)).not.toThrow();
  });
});
