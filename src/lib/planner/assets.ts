import type {
  AssetCategory,
  AssetPriority,
  AssetTemplate,
  BuildingPlan,
  MedicalUtility,
  PlacedAsset,
  PlacedRoom,
  PlannerCatalog,
  RoomTemplate,
} from "../types";

import {
  ASSET_CATEGORY_ORDER,
  ASSET_PRIORITY_ORDER,
  DEFAULT_ASSET_PRIORITY_BY_CATEGORY,
  MEDICAL_UTILITY_ORDER,
  createAssetMap,
  createRoomMap,
  getAssetCategoryOrder,
} from "./catalog";
import { getRoomStudentSeats, summarizeBeds, type BedSummary } from "./beds";
import {
  EXTERNAL_OXYGEN_TANK_LOCATION_ID,
  EXTERNAL_OXYGEN_TANK_SETUP,
} from "./oxygen-storage";

export interface AssetCategoryBreakdown {
  category: AssetCategory;
  quantity: number;
  costCents: number;
}

export interface AssetPriorityBreakdown {
  priority: AssetPriority;
  quantity: number;
  costCents: number;
}

export interface BuildingSummary {
  floorCount: number;
  roomCount: number;
  /** Headline figure: classes marked includeInBedCount. */
  includedBeds: number;
  /** Every bed/space with a count, including excluded and unclassified. */
  allBedSpaces: number;
  bedSummary: BedSummary;
  /** University student seats across the plan. */
  studentSeats: number;
  roomsWithSeats: number;
  areaSqm: number;
  assetQuantity: number;
  assetCostCents: number;
  categories: AssetCategoryBreakdown[];
  priorities: AssetPriorityBreakdown[];
  utilities: MedicalUtility[];
}

export interface BillOfMaterialsRow {
  asset: AssetTemplate;
  priority: AssetPriority;
  quantity: number;
  roomCount: number;
  extendedCostCents: number;
}

export interface RecommendedAssetView {
  asset: AssetTemplate;
  quantity: number;
}
export function isCompatible(asset: AssetTemplate, room: RoomTemplate): boolean {
  return (
    asset.roomCategories === "all" ||
    asset.roomCategories.includes(room.category)
  );
}

/** The default priority for an asset category inside a specific room. */
export function getCategoryAssetPriority(
  room: Pick<PlacedRoom, "categoryPriorities">,
  category: AssetCategory,
): AssetPriority {
  return (
    room.categoryPriorities?.[category] ??
    DEFAULT_ASSET_PRIORITY_BY_CATEGORY[category]
  );
}

/** Item override first, then the room category default, then the catalogue default. */
export function getPlacedAssetPriority(
  placed: PlacedAsset,
  asset: AssetTemplate,
  room: Pick<PlacedRoom, "categoryPriorities">,
): AssetPriority {
  return placed.priority ?? getCategoryAssetPriority(room, asset.category);
}

/**
 * Items offered inside a room. The category check keeps imaging systems out of
 * patient rooms and office furniture out of operating theatres while still
 * allowing deliberate `"all"` items such as waste bins.
 */
export function getCompatibleAssets(
  catalog: PlannerCatalog,
  room: RoomTemplate,
): AssetTemplate[] {
  const order = getAssetCategoryOrder(catalog.vertical);

  return catalog.assetTemplates
    .filter((asset) => isCompatible(asset, room))
    .sort(
      (a, b) =>
        order.indexOf(a.category) - order.indexOf(b.category) ||
        a.name.localeCompare(b.name),
    );
}

export function groupAssetsByCategory(
  assets: AssetTemplate[],
  order: AssetCategory[] = ASSET_CATEGORY_ORDER,
): Array<{ category: AssetCategory; assets: AssetTemplate[] }> {
  return order
    .map((category) => ({
      category,
      assets: assets.filter((asset) => asset.category === category),
    }))
    .filter((group) => group.assets.length > 0);
}

export function getRecommendedAssets(
  catalog: PlannerCatalog,
  room: RoomTemplate,
): RecommendedAssetView[] {
  const assets = createAssetMap(catalog);

  return room.recommendedSetup.flatMap((item) => {
    const asset = assets.get(item.assetId);
    return asset ? [{ asset, quantity: item.quantity }] : [];
  });
}

export function getRoomAssetCost(
  room: PlacedRoom,
  catalog: PlannerCatalog,
): number {
  const assets = createAssetMap(catalog);
  return room.assets.reduce((total, placed) => {
    const asset = assets.get(placed.assetId);
    return total + (asset ? asset.unitCostCents * placed.quantity : 0);
  }, 0);
}

export function getRoomAssetQuantity(room: PlacedRoom): number {
  return room.assets.reduce((total, asset) => total + asset.quantity, 0);
}

export function calculateBuildingSummary(
  building: BuildingPlan,
  catalog: PlannerCatalog,
): BuildingSummary {
  const rooms = createRoomMap(catalog);
  const assets = createAssetMap(catalog);
  const categoryOrder = getAssetCategoryOrder(catalog.vertical);
  const categoryTotals = new Map<AssetCategory, AssetCategoryBreakdown>(
    categoryOrder.map((category) => [
      category,
      { category, quantity: 0, costCents: 0 },
    ]),
  );
  const priorityTotals = new Map<AssetPriority, AssetPriorityBreakdown>(
    ASSET_PRIORITY_ORDER.map((priority) => [
      priority,
      { priority, quantity: 0, costCents: 0 },
    ]),
  );
  const utilities = new Set<MedicalUtility>();
  const bedSummary = summarizeBeds(building.rooms, catalog);
  let areaSqm = 0;
  let assetQuantity = 0;
  let assetCostCents = 0;
  let studentSeats = 0;
  let roomsWithSeats = 0;

  for (const room of building.rooms) {
    const template = rooms.get(room.templateId);
    if (template) {
      areaSqm += room.areaSqm;
      template.utilities.forEach((utility) => utilities.add(utility));
      const seats = getRoomStudentSeats(room, template);
      if (seats > 0) {
        roomsWithSeats += 1;
        studentSeats += seats;
      }
    }

    for (const placed of room.assets) {
      const asset = assets.get(placed.assetId);
      if (!asset) {
        continue;
      }

      assetQuantity += placed.quantity;
      const cost = asset.unitCostCents * placed.quantity;
      assetCostCents += cost;

      const category = categoryTotals.get(asset.category);
      if (category) {
        category.quantity += placed.quantity;
        category.costCents += cost;
      }

      const priority = priorityTotals.get(
        getPlacedAssetPriority(placed, asset, room),
      );
      if (priority) {
        priority.quantity += placed.quantity;
        priority.costCents += cost;
      }

      asset.utilities.forEach((utility) => utilities.add(utility));
    }
  }

  if (building.site?.externalOxygenTank) {
    for (const item of EXTERNAL_OXYGEN_TANK_SETUP) {
      const asset = assets.get(item.assetId);
      if (!asset) {
        continue;
      }

      assetQuantity += item.quantity;
      const cost = asset.unitCostCents * item.quantity;
      assetCostCents += cost;

      const category = categoryTotals.get(asset.category);
      if (category) {
        category.quantity += item.quantity;
        category.costCents += cost;
      }

      const priority = priorityTotals.get(
        getCategoryAssetPriority({}, asset.category),
      );
      if (priority) {
        priority.quantity += item.quantity;
        priority.costCents += cost;
      }

      asset.utilities.forEach((utility) => utilities.add(utility));
    }
  }

  return {
    floorCount: building.floors.length,
    roomCount: building.rooms.length,
    includedBeds: bedSummary.includedBeds,
    allBedSpaces: bedSummary.allBedSpaces,
    bedSummary,
    studentSeats,
    roomsWithSeats,
    areaSqm,
    assetQuantity,
    assetCostCents,
    categories: categoryOrder.map(
      (category) => categoryTotals.get(category)!,
    ),
    priorities: ASSET_PRIORITY_ORDER.map(
      (priority) => priorityTotals.get(priority)!,
    ),
    utilities: MEDICAL_UTILITY_ORDER.filter((utility) => utilities.has(utility)),
  };
}

export function calculateBillOfMaterials(
  building: BuildingPlan,
  catalog: PlannerCatalog,
): BillOfMaterialsRow[] {
  const assets = createAssetMap(catalog);
  const categoryOrder = getAssetCategoryOrder(catalog.vertical);
  const rows = new Map<
    string,
    {
      asset: AssetTemplate;
      priority: AssetPriority;
      quantity: number;
      roomIds: Set<string>;
    }
  >();

  for (const room of building.rooms) {
    for (const placed of room.assets) {
      const asset = assets.get(placed.assetId);
      if (!asset) {
        continue;
      }

      const priority = getPlacedAssetPriority(placed, asset, room);
      const key = `${asset.id}:${priority}`;
      const existing = rows.get(key);
      if (existing) {
        existing.quantity += placed.quantity;
        existing.roomIds.add(room.id);
      } else {
        rows.set(key, {
          asset,
          priority,
          quantity: placed.quantity,
          roomIds: new Set([room.id]),
        });
      }
    }
  }

  if (building.site?.externalOxygenTank) {
    for (const item of EXTERNAL_OXYGEN_TANK_SETUP) {
      const asset = assets.get(item.assetId);
      if (!asset) {
        continue;
      }

      const priority = getCategoryAssetPriority({}, asset.category);
      const key = `${asset.id}:${priority}`;
      const existing = rows.get(key);
      if (existing) {
        existing.quantity += item.quantity;
        existing.roomIds.add(EXTERNAL_OXYGEN_TANK_LOCATION_ID);
      } else {
        rows.set(key, {
          asset,
          priority,
          quantity: item.quantity,
          roomIds: new Set([EXTERNAL_OXYGEN_TANK_LOCATION_ID]),
        });
      }
    }
  }

  return Array.from(rows.values())
    .map((row) => ({
      asset: row.asset,
      priority: row.priority,
      quantity: row.quantity,
      roomCount: row.roomIds.size,
      extendedCostCents: row.asset.unitCostCents * row.quantity,
    }))
    .sort(
      (a, b) =>
        ASSET_PRIORITY_ORDER.indexOf(a.priority) -
          ASSET_PRIORITY_ORDER.indexOf(b.priority) ||
        categoryOrder.indexOf(a.asset.category) -
          categoryOrder.indexOf(b.asset.category) ||
        a.asset.name.localeCompare(b.asset.name),
    );
}
