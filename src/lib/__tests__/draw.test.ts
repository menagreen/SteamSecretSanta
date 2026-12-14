import { describe, expect, it } from "vitest";
import { generateInviteCode, generateSecretSantaAssignments } from "../draw";

describe("generateSecretSantaAssignments", () => {
  it("throws when fewer than 2 participants are provided", () => {
    expect(() => generateSecretSantaAssignments([])).toThrow();
    expect(() => generateSecretSantaAssignments(["p1"])).toThrow();
  });

  it("throws when duplicate participant IDs are provided", () => {
    expect(() => generateSecretSantaAssignments(["p1", "p2", "p1"])).toThrow();
  });

  it.each([2, 3, 5, 20])(
    "creates a valid single-cycle derangement for n = %i participants",
    (n) => {
      const ids = Array.from({ length: n }, (_, i) => `p-${i + 1}`);
      const assignments = generateSecretSantaAssignments(ids);

      expect(assignments).toHaveLength(n);

      const givers = new Set<string>();
      const receivers = new Set<string>();
      const nextMap = new Map<string, string>();

      for (const { giverParticipantId, receiverParticipantId } of assignments) {
        expect(giverParticipantId).not.toBe(receiverParticipantId);
        givers.add(giverParticipantId);
        receivers.add(receiverParticipantId);
        nextMap.set(giverParticipantId, receiverParticipantId);
      }

      expect(givers.size).toBe(n);
      expect(receivers.size).toBe(n);
      for (const id of ids) {
        expect(givers.has(id)).toBe(true);
        expect(receivers.has(id)).toBe(true);
      }

      // Verify single-cycle property: walking from ids[0] visits all n nodes
      const visited = new Set<string>();
      let current = ids[0];
      for (let step = 0; step < n; step++) {
        visited.add(current);
        current = nextMap.get(current)!;
      }
      expect(visited.size).toBe(n);
      expect(current).toBe(ids[0]);
    },
  );

  it("produces varied random assignments across multiple runs", () => {
    const ids = ["p1", "p2", "p3", "p4"];
    const observedPairs = new Set<string>();
    const runs = 300;

    for (let i = 0; i < runs; i++) {
      const assignments = generateSecretSantaAssignments(ids);
      for (const { giverParticipantId, receiverParticipantId } of assignments) {
        expect(giverParticipantId).not.toBe(receiverParticipantId);
        observedPairs.add(`${giverParticipantId}->${receiverParticipantId}`);
      }
    }

    // For 4 participants, there are 4 * 3 = 12 valid directed pairs.
    // Over 300 runs, every valid pair should be observed.
    expect(observedPairs.size).toBe(12);
  });
});

describe("generateInviteCode", () => {
  it("generates an 8-character uppercase code without ambiguous characters by default", () => {
    for (let i = 0; i < 50; i++) {
      const code = generateInviteCode();
      expect(code).toHaveLength(8);
      expect(code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
      expect(code).not.toMatch(/[0OI1]/);
    }
  });

  it("supports custom lengths and rejects invalid lengths", () => {
    expect(generateInviteCode(12)).toHaveLength(12);
    expect(() => generateInviteCode(0)).toThrow();
    expect(() => generateInviteCode(-3)).toThrow();
  });
});
