import type { BuildingPlan, Floor, SitePlan } from "../types";

export const EMPTY_SITE_PLAN: SitePlan = {
  landAreaSqm: 0,
  footprintPercent: 0,
  allowedFloorCount: 0,
  futureExtensionPercent: 0,
  accessibleParkingSpaces: 0,
};

export interface SiteSummary {
  landAreaSqm: number;
  footprintPercent: number;
  footprintAreaSqm: number;
  allowedFloorCount: number;
  allowedBuildingAreaSqm: number;
  futureExtensionPercent: number;
  futureExtensionAreaSqm: number;
  totalAllowedBuildingAreaSqm: number;
  totalBuildingAreaSqm: number;
  floorLayoutAreaSqm: number;
  externalOxygenVolumeL: number;
  externalOxygenAreaSqm: number;
  deductibleBuildingAreaSqm: number;
  excludedBuildingAreaSqm: number;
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
  countedFloorCount: number;
  parkingFloorCount: number;
  basementFloorCount: number;
  floorsOverFootprintCount: number;
  floorsOverLandAreaCount: number;
  overLandAreaSqm: number;
  maxFloorLayoutAreaSqm: number;
  isFootprintConfigured: boolean;
  isConfigured: boolean;
  isOverFootprint: boolean;
  isOverLandArea: boolean;
  isOverBuildingArea: boolean;
  isOverLimit: boolean;
}

function nonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

/** Parking and basement floors are not deducted from the building allowance. */
export function isAllowanceExcludedFloor(
  floor: Pick<Floor, "kind">,
): boolean {
  return floor.kind === "parking" || floor.kind === "basement";
}

export function calculateSiteSummary(building: BuildingPlan): SiteSummary {
  const site = building.site ?? EMPTY_SITE_PLAN;
  const landAreaSqm = nonNegative(site.landAreaSqm);
  const externalOxygenVolumeL = nonNegative(
    site.externalOxygenTank?.volumeL ?? 0,
  );
  const externalOxygenAreaSqm = nonNegative(
    site.externalOxygenTank?.areaSqm ?? 0,
  );
  const footprintPercent = Math.min(
    100,
    nonNegative(site.footprintPercent),
  );
  const footprintAreaSqm = (landAreaSqm * footprintPercent) / 100;
  const allowedFloorCount = Math.max(
    0,
    Math.floor(nonNegative(site.allowedFloorCount)),
  );
  // The government allowance is expressed as a number of ground and upper
  // floors, so its area is the Foot Print area multiplied by that count.
  const allowedBuildingAreaSqm = footprintAreaSqm * allowedFloorCount;
  const futureExtensionPercent = Math.min(
    100,
    nonNegative(site.futureExtensionPercent),
  );
  // The extension allowance is a percentage of one floor's Foot Print area,
  // not of the government total building area.
  const futureExtensionAreaSqm =
    (footprintAreaSqm * futureExtensionPercent) / 100;
  const totalAllowedBuildingAreaSqm =
    allowedBuildingAreaSqm + futureExtensionAreaSqm;
  const isFootprintConfigured =
    landAreaSqm > 0 && footprintPercent > 0;

  let totalBuildingAreaSqm = 0;
  let floorLayoutAreaSqm = 0;
  let deductibleBuildingAreaSqm = 0;
  let excludedBuildingAreaSqm = 0;
  let maxFloorLayoutAreaSqm = 0;
  let countedFloorCount = 0;
  let floorsOverFootprintCount = 0;
  let floorsOverLandAreaCount = 0;
  let overLandAreaSqm = 0;
  let parkingFloorCount = 0;
  let basementFloorCount = 0;

  for (const floor of building.floors) {
    const grossArea = nonNegative(floor.grossAreaSqm);
    // Parking and basement floors are excluded from the government allowance
    // and are limited by the land area instead of the Foot Print.
    const isExcludedFloor = isAllowanceExcludedFloor(floor);

    totalBuildingAreaSqm += grossArea;
    floorLayoutAreaSqm += grossArea;
    maxFloorLayoutAreaSqm = Math.max(maxFloorLayoutAreaSqm, grossArea);

    if (isExcludedFloor) {
      excludedBuildingAreaSqm += grossArea;
      if (landAreaSqm > 0 && grossArea > landAreaSqm + 0.5) {
        floorsOverLandAreaCount += 1;
        overLandAreaSqm += grossArea - landAreaSqm;
      }
    } else {
      deductibleBuildingAreaSqm += grossArea;
      countedFloorCount += 1;
      if (
        isFootprintConfigured &&
        grossArea > footprintAreaSqm + 0.5
      ) {
        floorsOverFootprintCount += 1;
      }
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
  // The external oxygen compound is part of total building area, but it is not
  // interior floor area and is not deducted from the government allowance.
  totalBuildingAreaSqm += externalOxygenAreaSqm;
  const isTotalBuildingAreaConfigured = totalBuildingAreaSqm > 0;
  const unallocatedAreaSqm = floorLayoutAreaSqm > 0
    ? Math.max(floorLayoutAreaSqm - netRoomAreaSqm, 0)
    : null;
  const overAllocatedAreaSqm = floorLayoutAreaSqm > 0
    ? Math.max(netRoomAreaSqm - floorLayoutAreaSqm, 0)
    : 0;

  const baseUsedAreaSqm = Math.min(
    deductibleBuildingAreaSqm,
    allowedBuildingAreaSqm,
  );
  const extensionUsedAreaSqm = Math.min(
    Math.max(deductibleBuildingAreaSqm - allowedBuildingAreaSqm, 0),
    futureExtensionAreaSqm,
  );
  const remainingBaseAreaSqm = Math.max(
    allowedBuildingAreaSqm - deductibleBuildingAreaSqm,
    0,
  );
  const remainingExtensionAreaSqm = Math.max(
    totalAllowedBuildingAreaSqm -
      Math.max(deductibleBuildingAreaSqm, allowedBuildingAreaSqm),
    0,
  );
  const remainingBuildingAreaSqm = Math.max(
    totalAllowedBuildingAreaSqm - deductibleBuildingAreaSqm,
    0,
  );
  const overBuildingAreaSqm = Math.max(
    deductibleBuildingAreaSqm - totalAllowedBuildingAreaSqm,
    0,
  );
  const utilizationPct =
    totalAllowedBuildingAreaSqm > 0
      ? (deductibleBuildingAreaSqm / totalAllowedBuildingAreaSqm) * 100
      : 0;
  const isOverFootprint = floorsOverFootprintCount > 0;
  const isOverLandArea = floorsOverLandAreaCount > 0;
  const isOverBuildingArea =
    deductibleBuildingAreaSqm > totalAllowedBuildingAreaSqm;

  return {
    landAreaSqm,
    footprintPercent,
    footprintAreaSqm,
    allowedFloorCount,
    allowedBuildingAreaSqm,
    futureExtensionPercent,
    futureExtensionAreaSqm,
    totalAllowedBuildingAreaSqm,
    totalBuildingAreaSqm,
    floorLayoutAreaSqm,
    externalOxygenVolumeL,
    externalOxygenAreaSqm,
    deductibleBuildingAreaSqm,
    excludedBuildingAreaSqm,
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
    countedFloorCount,
    parkingFloorCount,
    basementFloorCount,
    floorsOverFootprintCount,
    floorsOverLandAreaCount,
    overLandAreaSqm,
    maxFloorLayoutAreaSqm,
    isFootprintConfigured,
    isConfigured:
      isFootprintConfigured && allowedFloorCount > 0,
    isOverFootprint,
    isOverLandArea,
    isOverBuildingArea,
    isOverLimit:
      isOverFootprint || isOverLandArea || isOverBuildingArea,
  };
}
