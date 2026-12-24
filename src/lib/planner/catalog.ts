import type {
  AssetCategory,
  AssetPriority,
  AssetTemplate,
  BedClass,
  MedicalUtility,
  PlannerCatalog,
  PlannerVertical,
  RoomCategory,
  RoomTemplate,
  ServiceTemplate,
} from "../types";

/** Presentation order for room setup priority groups. */
export const ASSET_PRIORITY_ORDER: AssetPriority[] = [
  "critical",
  "essential",
  "supporting",
  "future",
];

/**
 * Sensible starting priority for each asset group. A room-level category
 * priority can override this, and an individual item can override both.
 */
export const DEFAULT_ASSET_PRIORITY_BY_CATEGORY: Record<
  AssetCategory,
  AssetPriority
> = {
  device: "essential",
  equipment: "critical",
  "medical-furniture": "essential",
  "non-medical-furniture": "supporting",
  "guest-furniture": "supporting",
  "public-furniture": "supporting",
  "teaching-furniture": "essential",
  "campus-furniture": "supporting",
  machine: "critical",
};

export function isAssetPriority(value: unknown): value is AssetPriority {
  return (
    typeof value === "string" &&
    ASSET_PRIORITY_ORDER.includes(value as AssetPriority)
  );
}

/** Presentation order for the five healthcare asset groups. */
export const ASSET_CATEGORY_ORDER: AssetCategory[] = [
  "device",
  "equipment",
  "medical-furniture",
  "non-medical-furniture",
  "machine",
];

/** Presentation order for the five hospitality asset groups. */
export const HOSPITALITY_ASSET_CATEGORY_ORDER: AssetCategory[] = [
  "device",
  "equipment",
  "guest-furniture",
  "public-furniture",
  "machine",
];

/** Presentation order for the five university asset groups. */
export const UNIVERSITY_ASSET_CATEGORY_ORDER: AssetCategory[] = [
  "device",
  "equipment",
  "teaching-furniture",
  "campus-furniture",
  "machine",
];

export function getAssetCategoryOrder(
  vertical: PlannerVertical,
): AssetCategory[] {
  if (vertical === "hospitality") {
    return HOSPITALITY_ASSET_CATEGORY_ORDER;
  }
  if (vertical === "universities") {
    return UNIVERSITY_ASSET_CATEGORY_ORDER;
  }
  return ASSET_CATEGORY_ORDER;
}

/** Presentation order for the healthcare room dropdown groups. */
export const ROOM_CATEGORY_ORDER: RoomCategory[] = [
  "inpatient",
  "critical-care",
  "maternal-pediatric",
  "surgical-procedural",
  "emergency-trauma",
  "diagnostic-imaging",
  "laboratory-pathology",
  "pharmacy",
  "sterile-processing",
  "renal-infusion",
  "rehabilitation",
  "ambulatory",
  "support-logistics",
  "administrative-staff",
  "plant-engineering",
];

/** Presentation order for the hospitality room dropdown groups. */
export const HOSPITALITY_ROOM_CATEGORY_ORDER: RoomCategory[] = [
  "guest-rooms",
  "suites",
  "front-office",
  "food-beverage",
  "kitchen",
  "meeting-events",
  "wellness-leisure",
  "housekeeping-laundry",
  "back-of-house",
  "guest-services",
  "health-safety",
  "parking-transport",
  "outdoor-leisure",
  "engineering-plant",
  "administrative-staff",
];

/** Presentation order for the university room dropdown groups. */
export const UNIVERSITY_ROOM_CATEGORY_ORDER: RoomCategory[] = [
  "teaching-spaces",
  "medical-labs",
  "clinical-skills",
  "computing-labs",
  "business-labs",
  "library-study",
  "faculty-offices",
  "student-services",
  "support-logistics",
  "administrative-staff",
  "plant-engineering",
];

export function getRoomCategoryOrder(
  vertical: PlannerVertical,
): RoomCategory[] {
  if (vertical === "hospitality") {
    return HOSPITALITY_ROOM_CATEGORY_ORDER;
  }
  if (vertical === "universities") {
    return UNIVERSITY_ROOM_CATEGORY_ORDER;
  }
  return ROOM_CATEGORY_ORDER;
}

/** Presentation order for utility badges. */
export const MEDICAL_UTILITY_ORDER: MedicalUtility[] = [
  "oxygen",
  "medical-air",
  "vacuum",
  "nitrous-oxide",
  "nitrogen",
  "emergency-power",
  "isolated-power",
  "data",
  "water",
  "drain",
  "steam",
  "natural-gas",
  "compressed-air",
  "cooling",
  "negative-pressure",
  "hepa-filtration",
  "radiation-shielding",
  "rf-shielding",
  "exhaust",
];

export type PlannerLookups = {
  roomMap: Map<string, RoomTemplate>;
  assetMap: Map<string, AssetTemplate>;
  bedClassMap: Map<string, BedClass>;
  serviceMap: Map<string, ServiceTemplate>;
  assetCategoryOrder: AssetCategory[];
  serviceCategoryOrder: string[];
};

/**
 * Create the shared lookup tables once per catalog instead of rebuilding them
 * inside every room card and picker.
 */
export function createPlannerLookups(
  catalog: PlannerCatalog,
): PlannerLookups {
  return {
    roomMap: createRoomMap(catalog),
    assetMap: createAssetMap(catalog),
    bedClassMap: createBedClassMap(catalog),
    serviceMap: createServiceMap(catalog),
    assetCategoryOrder: getAssetCategoryOrder(catalog.vertical),
    serviceCategoryOrder: catalog.serviceCategories.map(
      (category) => category.name,
    ),
  };
}

export function createAssetMap(catalog: PlannerCatalog): Map<string, AssetTemplate> {
  return new Map(catalog.assetTemplates.map((asset) => [asset.id, asset]));
}

export function createRoomMap(catalog: PlannerCatalog): Map<string, RoomTemplate> {
  return new Map(catalog.roomTemplates.map((room) => [room.id, room]));
}

export function createBedClassMap(
  catalog: PlannerCatalog,
): Map<string, BedClass> {
  return new Map(catalog.bedClasses.map((bedClass) => [bedClass.id, bedClass]));
}

export function createServiceMap(
  catalog: PlannerCatalog,
): Map<string, ServiceTemplate> {
  return new Map(catalog.serviceTemplates.map((service) => [service.id, service]));
}
