import { randomInt } from "node:crypto";

export interface SecretSantaAssignment {
  giverParticipantId: string;
  receiverParticipantId: string;
}

const INVITE_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generates a uniformly random single-cycle Secret Santa derangement.
 * Every participant gives to exactly one other participant and receives from
 * exactly one other participant, with no self-assignments.
 */
export function generateSecretSantaAssignments(
  participantIds: string[],
): SecretSantaAssignment[] {
  if (participantIds.length < 2) {
    throw new Error("At least 2 participants are required for a Secret Santa draw.");
  }

  const uniqueIds = new Set(participantIds);
  if (uniqueIds.size !== participantIds.length) {
    throw new Error("Duplicate participant IDs are not allowed.");
  }

  const shuffled = [...participantIds];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.map((giverParticipantId, index) => ({
    giverParticipantId,
    receiverParticipantId: shuffled[(index + 1) % shuffled.length],
  }));
}

/**
 * Generates an uppercase alphanumeric invite code excluding ambiguous
 * characters (0, O, I, 1).
 */
export function generateInviteCode(length = 8): string {
  if (!Number.isInteger(length) || length < 1) {
    throw new Error("Invite code length must be a positive integer.");
  }

  let code = "";
  for (let i = 0; i < length; i++) {
    code += INVITE_CODE_ALPHABET[randomInt(0, INVITE_CODE_ALPHABET.length)];
  }
  return code;
}
