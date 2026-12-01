import type { BuildingPlan, PlacedRoom } from "@/lib/types";

export const STORAGE_VERSION = 3;
export const SUPPORTED_STORAGE_VERSIONS = new Set([1, 2, 3]);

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

export function migrateBuildingPlan(
  value: unknown,
  version: number,
): BuildingPlan | null {
  if (!isBuildingPlan(value)) {
    return null;
  }

  return {
    ...value,
    rooms: value.rooms.map((room) => ({
      ...room,
      assets: Array.isArray(room.assets) ? room.assets : [],
      services: Array.isArray(room.services) ? room.services : [],
      serviceDepartmentCode: migrateServiceDepartment(room, version),
    })),
  };
}
