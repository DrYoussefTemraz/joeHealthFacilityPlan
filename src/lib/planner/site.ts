import type { BuildingPlan, SitePlan } from "../types";

export const EMPTY_SITE_PLAN: SitePlan = {
  landAreaSqm: 0,
  footprintPercent: 0,
  allowedBuildingAreaSqm: 0,
  futureExtensionPercent: 0,
};

export interface SiteSummary {
  landAreaSqm: number;
  footprintPercent: number;
  footprintAreaSqm: number;
  allowedBuildingAreaSqm: number;
  futureExtensionPercent: number;
  futureExtensionAreaSqm: number;
  totalAllowedBuildingAreaSqm: number;
  totalBuildingAreaSqm: number;
  netRoomAreaSqm: number;
  unallocatedAreaSqm: number | null;
  overAllocatedAreaSqm: number;
  isTotalBuildingAreaConfigured: boolean;
  baseUsedAreaSqm: number;
  extensionUsedAreaSqm: number;
  remainingBaseAreaSqm: number;
  remainingExtensionAreaSqm: number;
  remainingBuildingAreaSqm: number;
  overBuildingAreaSqm: number;
  utilizationPct: number;
  floorCount: number;
  parkingFloorCount: number;
  basementFloorCount: number;
  floorsOverFootprintCount: number;
  maxFloorLayoutAreaSqm: number;
  isFootprintConfigured: boolean;
  isConfigured: boolean;
  isOverFootprint: boolean;
  isOverBuildingArea: boolean;
  isOverLimit: boolean;
}

function nonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function calculateSiteSummary(building: BuildingPlan): SiteSummary {
  const site = building.site ?? EMPTY_SITE_PLAN;
  const landAreaSqm = nonNegative(site.landAreaSqm);
  const footprintPercent = Math.min(
    100,
    nonNegative(site.footprintPercent),
  );
  const footprintAreaSqm = (landAreaSqm * footprintPercent) / 100;
  const allowedBuildingAreaSqm = nonNegative(site.allowedBuildingAreaSqm);
  const futureExtensionPercent = Math.min(
    100,
    nonNegative(site.futureExtensionPercent),
  );
  const futureExtensionAreaSqm =
    (allowedBuildingAreaSqm * futureExtensionPercent) / 100;
  const totalAllowedBuildingAreaSqm =
    allowedBuildingAreaSqm + futureExtensionAreaSqm;
  const isFootprintConfigured =
    landAreaSqm > 0 && footprintPercent > 0;

  let totalBuildingAreaSqm = 0;
  let maxFloorLayoutAreaSqm = 0;
  let floorsOverFootprintCount = 0;
  let parkingFloorCount = 0;
  let basementFloorCount = 0;

  for (const floor of building.floors) {
    const grossArea = nonNegative(floor.grossAreaSqm);
    totalBuildingAreaSqm += grossArea;
    maxFloorLayoutAreaSqm = Math.max(maxFloorLayoutAreaSqm, grossArea);

    if (
      isFootprintConfigured &&
      grossArea > footprintAreaSqm + 0.5
    ) {
      floorsOverFootprintCount += 1;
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
  const isTotalBuildingAreaConfigured = totalBuildingAreaSqm > 0;
  const unallocatedAreaSqm = isTotalBuildingAreaConfigured
    ? Math.max(totalBuildingAreaSqm - netRoomAreaSqm, 0)
    : null;
  const overAllocatedAreaSqm = isTotalBuildingAreaConfigured
    ? Math.max(netRoomAreaSqm - totalBuildingAreaSqm, 0)
    : 0;

  const baseUsedAreaSqm = Math.min(
    totalBuildingAreaSqm,
    allowedBuildingAreaSqm,
  );
  const extensionUsedAreaSqm = Math.min(
    Math.max(totalBuildingAreaSqm - allowedBuildingAreaSqm, 0),
    futureExtensionAreaSqm,
  );
  const remainingBaseAreaSqm = Math.max(
    allowedBuildingAreaSqm - totalBuildingAreaSqm,
    0,
  );
  const remainingExtensionAreaSqm = Math.max(
    totalAllowedBuildingAreaSqm -
      Math.max(totalBuildingAreaSqm, allowedBuildingAreaSqm),
    0,
  );
  const remainingBuildingAreaSqm = Math.max(
    totalAllowedBuildingAreaSqm - totalBuildingAreaSqm,
    0,
  );
  const overBuildingAreaSqm = Math.max(
    totalBuildingAreaSqm - totalAllowedBuildingAreaSqm,
    0,
  );
  const utilizationPct =
    totalAllowedBuildingAreaSqm > 0
      ? (totalBuildingAreaSqm / totalAllowedBuildingAreaSqm) * 100
      : 0;
  const isOverFootprint = floorsOverFootprintCount > 0;
  const isOverBuildingArea =
    totalBuildingAreaSqm > totalAllowedBuildingAreaSqm;

  return {
    landAreaSqm,
    footprintPercent,
    footprintAreaSqm,
    allowedBuildingAreaSqm,
    futureExtensionPercent,
    futureExtensionAreaSqm,
    totalAllowedBuildingAreaSqm,
    totalBuildingAreaSqm,
    netRoomAreaSqm,
    unallocatedAreaSqm,
    overAllocatedAreaSqm,
    isTotalBuildingAreaConfigured,
    baseUsedAreaSqm,
    extensionUsedAreaSqm,
    remainingBaseAreaSqm,
    remainingExtensionAreaSqm,
    remainingBuildingAreaSqm,
    overBuildingAreaSqm,
    utilizationPct,
    floorCount: building.floors.length,
    parkingFloorCount,
    basementFloorCount,
    floorsOverFootprintCount,
    maxFloorLayoutAreaSqm,
    isFootprintConfigured,
    isConfigured:
      isFootprintConfigured && allowedBuildingAreaSqm > 0,
    isOverFootprint,
    isOverBuildingArea,
    isOverLimit: isOverFootprint || isOverBuildingArea,
  };
}
