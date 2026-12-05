import type { BuildingPlan, SitePlan } from "../types";

export const EMPTY_SITE_PLAN: SitePlan = {
  landAreaSqm: 0,
  allowedBuildingAreaSqm: 0,
  futureExtensionPercent: 0,
};

export interface SiteSummary {
  landAreaSqm: number;
  allowedBuildingAreaSqm: number;
  futureExtensionPercent: number;
  futureExtensionAreaSqm: number;
  totalAllowedAreaSqm: number;
  totalBuiltAreaSqm: number;
  plannedGfaSqm: number;
  netRoomAreaSqm: number;
  unallocatedAreaSqm: number;
  baseUsedAreaSqm: number;
  extensionUsedAreaSqm: number;
  remainingBaseAreaSqm: number;
  remainingExtensionAreaSqm: number;
  remainingGfaSqm: number;
  overLimitAreaSqm: number;
  utilizationPct: number;
  floorCount: number;
  gfaFloorCount: number;
  parkingFloorCount: number;
  basementFloorCount: number;
  isConfigured: boolean;
  isOverLimit: boolean;
}

function nonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function calculateSiteSummary(building: BuildingPlan): SiteSummary {
  const site = building.site ?? EMPTY_SITE_PLAN;
  const landAreaSqm = nonNegative(site.landAreaSqm);
  const allowedBuildingAreaSqm = nonNegative(site.allowedBuildingAreaSqm);
  const futureExtensionPercent = Math.min(
    100,
    nonNegative(site.futureExtensionPercent),
  );
  const futureExtensionAreaSqm =
    (allowedBuildingAreaSqm * futureExtensionPercent) / 100;
  const totalAllowedAreaSqm =
    allowedBuildingAreaSqm + futureExtensionAreaSqm;

  let totalBuiltAreaSqm = 0;
  let plannedGfaSqm = 0;
  let gfaFloorCount = 0;
  let parkingFloorCount = 0;
  let basementFloorCount = 0;

  for (const floor of building.floors) {
    const grossArea = nonNegative(floor.grossAreaSqm);
    totalBuiltAreaSqm += grossArea;
    if (floor.countsTowardGfa) {
      plannedGfaSqm += grossArea;
      gfaFloorCount += 1;
    }
    if (floor.kind === "parking") {
      parkingFloorCount += 1;
    }
    if (floor.kind === "basement") {
      basementFloorCount += 1;
    }
  }

  const netRoomAreaSqm = building.rooms.reduce(
    (total, room) => total + nonNegative(room.areaSqm),
    0,
  );

  const baseUsedAreaSqm = Math.min(plannedGfaSqm, allowedBuildingAreaSqm);
  const extensionUsedAreaSqm = Math.min(
    Math.max(plannedGfaSqm - allowedBuildingAreaSqm, 0),
    futureExtensionAreaSqm,
  );
  const remainingBaseAreaSqm = Math.max(
    allowedBuildingAreaSqm - plannedGfaSqm,
    0,
  );
  const remainingExtensionAreaSqm = Math.max(
    totalAllowedAreaSqm - Math.max(plannedGfaSqm, allowedBuildingAreaSqm),
    0,
  );
  const remainingGfaSqm = Math.max(totalAllowedAreaSqm - plannedGfaSqm, 0);
  const overLimitAreaSqm = Math.max(
    plannedGfaSqm - totalAllowedAreaSqm,
    0,
  );
  const utilizationPct =
    totalAllowedAreaSqm > 0
      ? (plannedGfaSqm / totalAllowedAreaSqm) * 100
      : 0;

  return {
    landAreaSqm,
    allowedBuildingAreaSqm,
    futureExtensionPercent,
    futureExtensionAreaSqm,
    totalAllowedAreaSqm,
    totalBuiltAreaSqm,
    plannedGfaSqm,
    netRoomAreaSqm,
    unallocatedAreaSqm: totalBuiltAreaSqm - netRoomAreaSqm,
    baseUsedAreaSqm,
    extensionUsedAreaSqm,
    remainingBaseAreaSqm,
    remainingExtensionAreaSqm,
    remainingGfaSqm,
    overLimitAreaSqm,
    utilizationPct,
    floorCount: building.floors.length,
    gfaFloorCount,
    parkingFloorCount,
    basementFloorCount,
    isConfigured: landAreaSqm > 0 && allowedBuildingAreaSqm > 0,
    isOverLimit: plannedGfaSqm > totalAllowedAreaSqm,
  };
}
