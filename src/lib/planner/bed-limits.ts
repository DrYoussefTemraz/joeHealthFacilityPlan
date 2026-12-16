import type { PlannerCatalog } from "../types";

/**
 * Room-specific bed limits. These are clinical briefs, not local planning
 * preferences, so they are enforced in code rather than stored on the room
 * template: an isolation room is single-patient and can never hold two beds,
 * even when an older saved plan or a mistaken override asks for more.
 */
export const ROOM_MAX_BED_COUNTS: Readonly<Record<string, number>> = {
  "isolation-negative-pressure": 1,
  "protective-isolation-room": 1,
  "isolation-icu-room": 1,
};

export function getRoomMaxBedCount(templateId: string): number | undefined {
  return ROOM_MAX_BED_COUNTS[templateId];
}

/**
 * Clamp a requested count to the room's limit. A saved 0 stays 0; the limit
 * only caps the upper bound.
 */
export function clampRoomBedCount(
  templateId: string,
  bedCount: number,
): number {
  const count = Math.max(0, Math.floor(bedCount));
  const max = getRoomMaxBedCount(templateId);
  return max === undefined ? count : Math.min(count, max);
}

/**
 * Fail the seed when a limited room's template default already exceeds its cap,
 * or when a limit references a template that no longer exists.
 */
export function assertValidRoomBedLimits(catalog: PlannerCatalog): void {
  if (catalog.vertical !== "healthcare") {
    return;
  }

  const roomById = new Map(
    catalog.roomTemplates.map((room) => [room.id, room]),
  );

  for (const [roomId, max] of Object.entries(ROOM_MAX_BED_COUNTS)) {
    const room = roomById.get(roomId);
    if (!room) {
      throw new Error(
        `Bed limit references unknown room template "${roomId}"`,
      );
    }
    if (room.patientBeds > max) {
      throw new Error(
        `Room "${roomId}" is limited to ${max} bed(s) but its template defaults to ${room.patientBeds}`,
      );
    }
  }
}
