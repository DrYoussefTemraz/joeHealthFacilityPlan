import { isBathroomType } from "@/lib/planner/accessibility";
import { isAssetPriority } from "@/lib/planner/catalog";
import { normalizeActionFlow } from "@/lib/planner/action-flow";
import { EMPTY_SITE_PLAN } from "@/lib/planner/site";
import type {
  AssetCategory,
  AssetPriority,
  BathroomType,
  BuildingPlan,
  ExternalOxygenTank,
  Floor,
  FloorKind,
  NonRoomAreaLine,
  PlanStaffing,
  PlacedAsset,
  PlacedRoom,
  PlacedService,
  PlanUniversity,
  SitePlan,
} from "@/lib/types";

export const STORAGE_VERSION = 16;
export const SUPPORTED_STORAGE_VERSIONS = new Set([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
]);

const ASSET_CATEGORIES = new Set<AssetCategory>([
  "device",
  "equipment",
  "medical-furniture",
  "non-medical-furniture",
  "guest-furniture",
  "public-furniture",
  "teaching-furniture",
  "campus-furniture",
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

function normalizeExternalOxygenTank(
  value: unknown,
): ExternalOxygenTank | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const candidate = value as Partial<ExternalOxygenTank>;
  const volumeL = nonNegativeNumber(candidate.volumeL);
  const areaSqm = nonNegativeNumber(candidate.areaSqm);

  if (volumeL <= 0 && areaSqm <= 0) {
    return undefined;
  }

  return { volumeL, areaSqm };
}

function normalizeAllowedFloorCount(
  value: unknown,
  footprintAreaSqm: number,
  legacyAllowedBuildingAreaSqm: unknown,
): number {
  if (isFiniteNumber(value)) {
    return Math.max(0, Math.floor(value));
  }

  // Saved plans before storage version 14 stored the allowance as an area.
  // Convert it back to a floor count when the Foot Print is known.
  if (
    footprintAreaSqm > 0 &&
    isFiniteNumber(legacyAllowedBuildingAreaSqm) &&
    legacyAllowedBuildingAreaSqm > 0
  ) {
    return Math.max(
      0,
      Math.round(legacyAllowedBuildingAreaSqm / footprintAreaSqm),
    );
  }

  return 0;
}

function normalizeSite(value: unknown): SitePlan {
  const candidate = (
    value && typeof value === "object" ? value : EMPTY_SITE_PLAN
  ) as Partial<SitePlan> & {
    allowedBuildingAreaSqm?: unknown;
  };
  const landAreaSqm = nonNegativeNumber(candidate.landAreaSqm);
  const footprintPercent = Math.min(
    100,
    nonNegativeNumber(candidate.footprintPercent),
  );
  const footprintAreaSqm = (landAreaSqm * footprintPercent) / 100;

  return {
    landAreaSqm,
    footprintPercent,
    allowedFloorCount: normalizeAllowedFloorCount(
      candidate.allowedFloorCount,
      footprintAreaSqm,
      candidate.allowedBuildingAreaSqm,
    ),
    futureExtensionPercent: Math.min(
      100,
      nonNegativeNumber(candidate.futureExtensionPercent),
    ),
    accessibleParkingSpaces: Math.max(
      0,
      Math.floor(nonNegativeNumber(candidate.accessibleParkingSpaces)),
    ),
    externalOxygenTank: normalizeExternalOxygenTank(
      candidate.externalOxygenTank,
    ),
  };
}

function normalizeUniversity(value: unknown): PlanUniversity {
  const candidate =
    value && typeof value === "object"
      ? (value as Partial<PlanUniversity>)
      : {};
  const selectedProgramIds = Array.isArray(candidate.selectedProgramIds)
    ? Array.from(
        new Set(
          candidate.selectedProgramIds.filter(
            (programId): programId is string =>
              typeof programId === "string" && programId.length > 0,
          ),
        ),
      )
    : [];

  return { selectedProgramIds };
}

function normalizeBathroomType(value: unknown): BathroomType | undefined {
  return isBathroomType(value) ? value : undefined;
}

function normalizeNonRoomAreas(
  value: unknown,
  basisAreaSqm: number,
): NonRoomAreaLine[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item, index) => {
    const candidate =
      item && typeof item === "object"
        ? (item as Partial<NonRoomAreaLine> & {
            percentOfGross?: unknown;
          })
        : {};

    // Versions before 12 stored a percentage of the layout area. Convert it
    // with the area the user was seeing at the time. If neither a layout area
    // nor net room area exists, keep the percentage until one is available.
    const storedAreaSqm = isFiniteNumber(candidate.areaSqm)
      ? candidate.areaSqm
      : null;
    const legacyPercent = nonNegativeNumber(candidate.percentOfGross);
    const areaSqm =
      storedAreaSqm !== null
        ? Math.max(0, storedAreaSqm)
        : basisAreaSqm > 0
          ? (basisAreaSqm * legacyPercent) / 100
          : 0;
    const legacyPercentOfGross =
      storedAreaSqm !== null
        ? isFiniteNumber(candidate.legacyPercentOfGross)
          ? Math.max(0, candidate.legacyPercentOfGross)
          : undefined
        : basisAreaSqm <= 0 && legacyPercent > 0
          ? legacyPercent
          : undefined;

    return {
      id:
        typeof candidate.id === "string"
          ? candidate.id
          : `nonroom-${index}`,
      label:
        typeof candidate.label === "string" && candidate.label.length > 0
          ? candidate.label
          : "Non-room area",
      areaSqm,
      ...(legacyPercentOfGross !== undefined
        ? { legacyPercentOfGross }
        : {}),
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

function normalizeStaffing(value: unknown): PlanStaffing {
  const candidate =
    value && typeof value === "object"
      ? (value as Partial<PlanStaffing>)
      : {};

  const includedDepartmentIds = Array.isArray(
    candidate.includedDepartmentIds,
  )
    ? Array.from(
        new Set(
          candidate.includedDepartmentIds.filter(
            (departmentId): departmentId is string =>
              typeof departmentId === "string" && departmentId.length > 0,
          ),
        ),
      )
    : [];

  const lineStaffCounts: Record<string, number> = {};
  if (
    candidate.lineStaffCounts &&
    typeof candidate.lineStaffCounts === "object"
  ) {
    for (const [lineId, raw] of Object.entries(candidate.lineStaffCounts)) {
      if (isFiniteNumber(raw) && raw >= 0) {
        lineStaffCounts[lineId] = Math.min(10_000, Math.floor(raw));
      }
    }
  }

  return { includedDepartmentIds, lineStaffCounts };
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
    staffingDepartmentId:
      typeof room.staffingDepartmentId === "string" &&
      room.staffingDepartmentId.length > 0
        ? room.staffingDepartmentId
        : undefined,
    bedCount: isFiniteNumber(room.bedCount)
      ? Math.max(0, Math.floor(room.bedCount))
      : undefined,
    bedClassId:
      typeof room.bedClassId === "string" && room.bedClassId.length > 0
        ? room.bedClassId
        : undefined,
    oxygenTankVolumeL: isFiniteNumber(room.oxygenTankVolumeL)
      ? Math.max(0, room.oxygenTankVolumeL)
      : undefined,
    studentSeats: isFiniteNumber(room.studentSeats)
      ? Math.max(0, Math.floor(room.studentSeats))
      : undefined,
    bathroomType: normalizeBathroomType(room.bathroomType),
    accessibleBathroom:
      typeof room.accessibleBathroom === "boolean"
        ? room.accessibleBathroom
        : undefined,
    accessible:
      typeof room.accessible === "boolean" ? room.accessible : undefined,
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
    let grossAreaSqm = isFiniteNumber(floor.grossAreaSqm)
      ? Math.max(0, floor.grossAreaSqm)
      : fallbackGrossArea;
    const nonRoomAreas = normalizeNonRoomAreas(
      floor.nonRoomAreas,
      grossAreaSqm > 0 ? grossAreaSqm : fallbackGrossArea,
    );
    const nonRoomTotalAreaSqm = nonRoomAreas.reduce(
      (total, line) => total + line.areaSqm,
      0,
    );
    const suggestedGrossAreaSqm =
      fallbackGrossArea > 0 && nonRoomTotalAreaSqm > 0
        ? Math.round(
            (fallbackGrossArea + nonRoomTotalAreaSqm) * 100,
          ) / 100
        : null;

    // Version 7 briefly seeded a floor's layout area with the net room area
    // when the first room was added, which made unallocated area permanently
    // zero. Repair those auto-seeded floors once when non-room areas exist by
    // applying the suggested layout area.
    if (
      version < 8 &&
      fallbackGrossArea > 0 &&
      nonRoomTotalAreaSqm > 0 &&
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
    staffing: normalizeStaffing((value as Partial<BuildingPlan>).staffing),
    university: normalizeUniversity(
      (value as Partial<BuildingPlan>).university,
    ),
    actionFlow: normalizeActionFlow(
      (value as Partial<BuildingPlan>).actionFlow,
    ),
  };
}
