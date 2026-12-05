import { EMPTY_SITE_PLAN } from "@/lib/planner/site";
import type {
  BuildingPlan,
  Floor,
  FloorKind,
  NonRoomAreaLine,
  PlacedRoom,
  SitePlan,
} from "@/lib/types";

export const STORAGE_VERSION = 5;
export const SUPPORTED_STORAGE_VERSIONS = new Set([1, 2, 3, 4, 5]);

function isBuildingPlan(value: unknown): value is BuildingPlan {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as BuildingPlan;
  return (
    typeof candidate.name === "string" &&
    Array.isArray(candidate.floors) &&
    Array.isArray(candidate.rooms)
  );
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function nonNegativeNumber(value: unknown): number {
  return isFiniteNumber(value) ? Math.max(0, value) : 0;
}

function migrateServiceDepartment(
  room: PlacedRoom,
  version: number,
): string | undefined {
  const existing =
    typeof room.serviceDepartmentCode === "string" &&
    room.serviceDepartmentCode.length > 0
      ? room.serviceDepartmentCode
      : undefined;

  // Before version 3, CCU had no services of its own and the burn unit was
  // pinned to ICU, which hid burn-specific services.
  if (version < 3) {
    if (room.templateId === "burn-unit-room") {
      return undefined;
    }
    if (room.templateId === "ccu-bay" && existing === "CCU") {
      return "ICU";
    }
  }

  return existing;
}

function normalizeSite(value: unknown): SitePlan {
  const candidate =
    value && typeof value === "object"
      ? (value as Partial<SitePlan>)
      : EMPTY_SITE_PLAN;

  return {
    landAreaSqm: nonNegativeNumber(candidate.landAreaSqm),
    allowedBuildingAreaSqm: nonNegativeNumber(
      candidate.allowedBuildingAreaSqm,
    ),
    futureExtensionPercent: Math.min(
      100,
      nonNegativeNumber(candidate.futureExtensionPercent),
    ),
  };
}

function normalizeNonRoomAreas(value: unknown): NonRoomAreaLine[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item, index) => {
    const candidate =
      item && typeof item === "object"
        ? (item as Partial<NonRoomAreaLine>)
        : {};

    return {
      id:
        typeof candidate.id === "string"
          ? candidate.id
          : `nonroom-${index}`,
      label:
        typeof candidate.label === "string" && candidate.label.length > 0
          ? candidate.label
          : "Non-room area",
      percentOfGross: Math.min(
        100,
        nonNegativeNumber(candidate.percentOfGross),
      ),
    };
  });
}

function inferFloorKind(level: number): FloorKind {
  if (level < 0) {
    return "basement";
  }
  if (level === 0) {
    return "ground";
  }
  return "upper";
}

function normalizeFloorKind(value: unknown, level: number): FloorKind {
  return value === "parking" ||
    value === "basement" ||
    value === "ground" ||
    value === "upper"
    ? value
    : inferFloorKind(level);
}

export function migrateBuildingPlan(
  value: unknown,
  version: number,
): BuildingPlan | null {
  if (!isBuildingPlan(value)) {
    return null;
  }

  const rooms = value.rooms.map((room) => ({
    ...room,
    assets: Array.isArray(room.assets) ? room.assets : [],
    services: Array.isArray(room.services) ? room.services : [],
    serviceDepartmentCode: migrateServiceDepartment(room, version),
  }));

  const roomAreaByFloor = new Map<string, number>();
  for (const room of rooms) {
    if (
      typeof room.floorId === "string" &&
      isFiniteNumber(room.areaSqm)
    ) {
      roomAreaByFloor.set(
        room.floorId,
        (roomAreaByFloor.get(room.floorId) ?? 0) +
          Math.max(0, room.areaSqm),
      );
    }
  }

  const floors = (
    value.floors as Array<
      Partial<Floor> & {
        id?: unknown;
        name?: unknown;
        level?: unknown;
      }
    >
  ).map((floor, index) => {
    const level = isFiniteNumber(floor.level) ? floor.level : index;
    const kind = normalizeFloorKind(floor.kind, level);
    const fallbackGrossArea = roomAreaByFloor.get(String(floor.id)) ?? 0;
    const grossAreaSqm = isFiniteNumber(floor.grossAreaSqm)
      ? Math.max(0, floor.grossAreaSqm)
      : fallbackGrossArea;

    return {
      id: typeof floor.id === "string" ? floor.id : `floor-${index}`,
      name:
        typeof floor.name === "string" && floor.name.length > 0
          ? floor.name
          : level === 0
            ? "Ground floor"
            : level < 0
              ? `Basement ${Math.abs(level)}`
              : `Level ${level}`,
      level,
      kind,
      grossAreaSqm,
      countsTowardGfa:
        typeof floor.countsTowardGfa === "boolean"
          ? floor.countsTowardGfa
          : true,
      parkingSpaces: isFiniteNumber(floor.parkingSpaces)
        ? Math.max(0, floor.parkingSpaces)
        : undefined,
      nonRoomAreas: normalizeNonRoomAreas(floor.nonRoomAreas),
    } satisfies Floor;
  });

  return {
    ...value,
    site: normalizeSite((value as Partial<BuildingPlan>).site),
    floors,
    rooms,
  };
}
