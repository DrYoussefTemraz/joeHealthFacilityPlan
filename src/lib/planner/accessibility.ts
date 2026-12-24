import type {
  AccessibilityCheck,
  AccessibilitySummary,
  BathroomType,
  BuildingPlan,
  PlacedRoom,
  PlannerCatalog,
  RoomTemplate,
} from "../types";

import { createRoomMap } from "./catalog";

export const BATHROOM_TYPE_ORDER: BathroomType[] = [
  "none",
  "shared-block",
  "ensuite",
  "accessible-ensuite",
];

export function isBathroomType(value: unknown): value is BathroomType {
  return (
    typeof value === "string" &&
    BATHROOM_TYPE_ORDER.includes(value as BathroomType)
  );
}

/** Effective bathroom type, with the room override taking priority. */
export function getRoomBathroomType(
  room: Pick<PlacedRoom, "bathroomType">,
  template: Pick<RoomTemplate, "bathroomType">,
): BathroomType {
  return room.bathroomType ?? template.bathroomType ?? "none";
}

export function isRoomAccessible(
  room: Pick<PlacedRoom, "accessible">,
  template: Pick<RoomTemplate, "accessible">,
): boolean {
  return room.accessible ?? template.accessible ?? false;
}

export function hasAccessibleBathroom(
  room: Pick<PlacedRoom, "accessibleBathroom">,
  template: Pick<RoomTemplate, "accessibleBathroom">,
): boolean {
  return room.accessibleBathroom ?? template.accessibleBathroom ?? false;
}

export function hasEnsuiteBathroom(type: BathroomType): boolean {
  return type === "ensuite" || type === "accessible-ensuite";
}

export function assertValidAccessibilityCatalog(
  catalog: PlannerCatalog,
): void {
  let accessibleBathroomRooms = 0;
  let accessibleRooms = 0;

  for (const room of catalog.roomTemplates) {
    const bathroomType = room.bathroomType ?? "none";
    if (!isBathroomType(bathroomType)) {
      throw new Error(
        `Room "${room.id}" has invalid bathroom type "${bathroomType}"`,
      );
    }
    if (bathroomType === "accessible-ensuite" && !room.accessibleBathroom) {
      throw new Error(
        `Room "${room.id}" has an accessible ensuite but is not marked as an accessible bathroom`,
      );
    }
    if (room.accessibleBathroom) {
      accessibleBathroomRooms += 1;
    }
    if (room.accessible) {
      accessibleRooms += 1;
    }
    const studentSeats = room.defaultStudentSeats ?? 0;
    if (!Number.isInteger(studentSeats) || studentSeats < 0) {
      throw new Error(
        `Room "${room.id}" has an invalid student seat count "${studentSeats}"`,
      );
    }
    if (catalog.vertical === "universities") {
      if (room.patientBeds !== 0) {
        throw new Error(
          `University room "${room.id}" must have patientBeds 0 (student seats are used instead)`,
        );
      }
    } else if (studentSeats !== 0) {
      throw new Error(
        `Room "${room.id}" in the ${catalog.vertical} planner must have 0 student seats`,
      );
    }
  }

  if (accessibleBathroomRooms === 0) {
    throw new Error(
      `The ${catalog.vertical} catalog needs at least one accessible bathroom or accessible restroom block`,
    );
  }
  if (accessibleRooms === 0) {
    throw new Error(
      `The ${catalog.vertical} catalog needs at least one accessible room`,
    );
  }
}

/**
 * Aggregate bathroom, accessibility and accessible-parking coverage for the
 * current plan. Used by the accessibility summary card and review checks.
 */
export function summarizeAccessibility(
  building: BuildingPlan,
  catalog: PlannerCatalog,
): AccessibilitySummary {
  const roomMap = createRoomMap(catalog);
  let ensuiteRoomCount = 0;
  let roomsWithBathroomCount = 0;
  let roomsWithoutBathroomCount = 0;
  let accessibleRoomCount = 0;
  let accessibleBathroomCount = 0;
  let accessibleRestroomBlockCount = 0;
  let roomsWithBedsOrSeats = 0;
  let roomsWithBedsOrSeatsMissingBathroom = 0;

  for (const room of building.rooms) {
    const template = roomMap.get(room.templateId);
    if (!template) {
      continue;
    }

    const bathroomType = getRoomBathroomType(room, template);
    const accessible = isRoomAccessible(room, template);
    const accessibleBathroom = hasAccessibleBathroom(room, template);

    if (hasEnsuiteBathroom(bathroomType)) {
      ensuiteRoomCount += 1;
    }
    if (bathroomType === "none") {
      roomsWithoutBathroomCount += 1;
    } else {
      roomsWithBathroomCount += 1;
    }
    if (accessible) {
      accessibleRoomCount += 1;
    }
    if (accessibleBathroom) {
      accessibleBathroomCount += 1;
    }
    if (bathroomType === "shared-block" && accessibleBathroom) {
      accessibleRestroomBlockCount += 1;
    }

    const hasPeople = (template.patientBeds ?? 0) > 0 || (template.defaultStudentSeats ?? 0) > 0;
    if (hasPeople) {
      roomsWithBedsOrSeats += 1;
      if (bathroomType === "none") {
        roomsWithBedsOrSeatsMissingBathroom += 1;
      }
    }
  }

  const parkingSpaces = building.floors
    .filter((floor) => floor.kind === "parking")
    .reduce((total, floor) => total + (floor.parkingSpaces ?? 0), 0);
  const accessibleParkingSpaces = Math.max(
    0,
    Math.floor(building.site?.accessibleParkingSpaces ?? 0),
  );
  const recommendedAccessibleParkingSpaces =
    parkingSpaces > 0 ? Math.ceil(parkingSpaces / 50) : 0;

  const checks: AccessibilityCheck[] = [
    {
      id: "accessible-restroom",
      label: "Accessible restroom",
      detail:
        accessibleBathroomCount > 0
          ? `${accessibleBathroomCount} room${
              accessibleBathroomCount === 1 ? "" : "s"
            } provide an accessible bathroom or restroom block.`
          : "Add an accessible restroom block (or an accessible bathroom kit) so every building has step-free sanitary provision.",
      status:
        accessibleBathroomCount > 0
          ? "ok"
          : building.rooms.length > 0
            ? "attention"
            : "recommend",
    },
    {
      id: "room-bathrooms",
      label: "Bathrooms for occupied rooms",
      detail:
        roomsWithBedsOrSeats === 0
          ? "Add occupied rooms to check their bathroom provision."
          : roomsWithBedsOrSeatsMissingBathroom === 0
            ? "Every room with beds or student seats has an ensuite or shared-block bathroom."
            : `${roomsWithBedsOrSeatsMissingBathroom} of ${roomsWithBedsOrSeats} occupied rooms have no bathroom. Add an ensuite or shared block in room settings.`,
      status:
        roomsWithBedsOrSeats === 0
          ? "recommend"
          : roomsWithBedsOrSeatsMissingBathroom === 0
            ? "ok"
            : "attention",
    },
    {
      id: "accessible-room",
      label: "Accessible rooms",
      detail:
        accessibleRoomCount > 0
          ? `${accessibleRoomCount} room${
              accessibleRoomCount === 1 ? "" : "s"
            } marked as step-free and wheelchair accessible.`
          : "Mark at least one room (or add an accessible room template) as accessible.",
      status: accessibleRoomCount > 0 ? "ok" : "recommend",
    },
    {
      id: "accessible-parking",
      label: "Accessible parking",
      detail:
        parkingSpaces === 0
          ? "No parking floors yet. If parking is added, reserve accessible bays."
          : accessibleParkingSpaces >= recommendedAccessibleParkingSpaces
            ? `${accessibleParkingSpaces} accessible bays for ${parkingSpaces} parking spaces (guide: ${recommendedAccessibleParkingSpaces}).`
            : `Provide at least ${recommendedAccessibleParkingSpaces} accessible bay${
                recommendedAccessibleParkingSpaces === 1 ? "" : "s"
              } for ${parkingSpaces} parking spaces (guide: 1 per 50).`,
      status:
        parkingSpaces === 0
          ? "recommend"
          : accessibleParkingSpaces >= recommendedAccessibleParkingSpaces
            ? "ok"
            : "attention",
    },
  ];

  return {
    roomCount: building.rooms.length,
    ensuiteRoomCount,
    roomsWithBathroomCount,
    roomsWithoutBathroomCount,
    accessibleRoomCount,
    accessibleBathroomCount,
    accessibleRestroomBlockCount,
    parkingSpaces,
    accessibleParkingSpaces,
    recommendedAccessibleParkingSpaces,
    checks,
  };
}
