import { isAssetPriority } from "@/lib/planner/catalog";
import { normalizeActionFlow } from "@/lib/planner/action-flow";
import { EMPTY_SITE_PLAN } from "@/lib/planner/site";
import type {
  AssetCategory,
  AssetPriority,
  BuildingPlan,
  Floor,
  FloorKind,
  NonRoomAreaLine,
  PlacedAsset,
  PlacedRoom,
  PlacedService,
  SitePlan,
} from "@/lib/types";

export const STORAGE_VERSION = 10;
export const SUPPORTED_STORAGE_VERSIONS = new Set([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
]);

const ASSET_CATEGORIES = new Set<AssetCategory>([
  "device",
  "equipment",
  "medical-furniture",
  "non-medical-furniture",
  "guest-furniture",
  "public-furniture",
  "machine",
]);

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
    footprintPercent: Math.min(
      100,
      nonNegativeNumber(candidate.footprintPercent),
    ),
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

type LegacyPlacedService = {
  id?: unknown;
  serviceId?: unknown;
  quantity?: unknown;
};

function normalizePlacedServices(
  value: unknown,
  roomIndex: number,
): PlacedService[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set<string>();
  const services: PlacedService[] = [];

  value.forEach((candidate, serviceIndex) => {
    if (!candidate || typeof candidate !== "object") {
      return;
    }

    const legacy = candidate as LegacyPlacedService;
    if (
      typeof legacy.serviceId !== "string" ||
      legacy.serviceId.length === 0
    ) {
      return;
    }
    if (isFiniteNumber(legacy.quantity) && legacy.quantity <= 0) {
      return;
    }
    if (seen.has(legacy.serviceId)) {
      return;
    }

    seen.add(legacy.serviceId);
    services.push({
      id:
        typeof legacy.id === "string" && legacy.id.length > 0
          ? legacy.id
          : `service-${roomIndex}-${serviceIndex}`,
      serviceId: legacy.serviceId,
    });
  });

  return services;
}

function normalizePlacedAssets(
  value: unknown,
  roomIndex: number,
): PlacedAsset[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((candidate, assetIndex) => {
    if (!candidate || typeof candidate !== "object") {
      return [];
    }

    const legacy = candidate as Partial<PlacedAsset> & {
      priority?: unknown;
    };
    if (
      typeof legacy.assetId !== "string" ||
      legacy.assetId.length === 0
    ) {
      return [];
    }

    return [
      {
        id:
          typeof legacy.id === "string" && legacy.id.length > 0
            ? legacy.id
            : `asset-${roomIndex}-${assetIndex}`,
        assetId: legacy.assetId,
        quantity: isFiniteNumber(legacy.quantity)
          ? Math.max(0, legacy.quantity)
          : 1,
        ...(isAssetPriority(legacy.priority)
          ? { priority: legacy.priority }
          : {}),
      },
    ];
  });
}

function normalizeCategoryPriorities(
  value: unknown,
): Partial<Record<AssetCategory, AssetPriority>> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  const priorities: Partial<Record<AssetCategory, AssetPriority>> = {};
  for (const [category, priority] of Object.entries(value)) {
    if (
      ASSET_CATEGORIES.has(category as AssetCategory) &&
      isAssetPriority(priority)
    ) {
      priorities[category as AssetCategory] = priority;
    }
  }

  return Object.keys(priorities).length > 0 ? priorities : undefined;
}

export function migrateBuildingPlan(
  value: unknown,
  version: number,
): BuildingPlan | null {
  if (!isBuildingPlan(value)) {
    return null;
  }

  const rooms: PlacedRoom[] = value.rooms.map((room, roomIndex) => ({
    ...room,
    assets: normalizePlacedAssets(room.assets, roomIndex),
    services: normalizePlacedServices(room.services, roomIndex),
    serviceDepartmentCode: migrateServiceDepartment(room, version),
    categoryPriorities: normalizeCategoryPriorities(room.categoryPriorities),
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
    const nonRoomAreas = normalizeNonRoomAreas(floor.nonRoomAreas);
    const nonRoomTotalPercent = nonRoomAreas.reduce(
      (total, line) => total + line.percentOfGross,
      0,
    );
    const suggestedGrossAreaSqm =
      fallbackGrossArea > 0 &&
      nonRoomTotalPercent > 0 &&
      nonRoomTotalPercent < 100
        ? Math.round(
            (fallbackGrossArea / (1 - nonRoomTotalPercent / 100)) * 100,
          ) / 100
        : null;
    let grossAreaSqm = isFiniteNumber(floor.grossAreaSqm)
      ? Math.max(0, floor.grossAreaSqm)
      : fallbackGrossArea;

    // Version 7 briefly seeded a floor's layout area with the net room area
    // when the first room was added, which made unallocated area permanently
    // zero. Repair those auto-seeded floors once when non-room percentages
    // exist by applying the suggested layout area.
    if (
      version < 8 &&
      fallbackGrossArea > 0 &&
      nonRoomTotalPercent > 0 &&
      Math.abs(grossAreaSqm - fallbackGrossArea) <= 0.5
    ) {
      grossAreaSqm = suggestedGrossAreaSqm ?? 0;
    }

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
      parkingSpaces: isFiniteNumber(floor.parkingSpaces)
        ? Math.max(0, floor.parkingSpaces)
        : undefined,
      nonRoomAreas,
    } satisfies Floor;
  });

  return {
    ...value,
    site: normalizeSite((value as Partial<BuildingPlan>).site),
    floors,
    rooms,
    actionFlow: normalizeActionFlow(
      (value as Partial<BuildingPlan>).actionFlow,
    ),
  };
}
