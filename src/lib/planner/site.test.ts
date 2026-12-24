import { describe, expect, it } from "vitest";

import {
  calculateSiteSummary,
  isAllowanceExcludedFloor,
} from "@/lib/planner/site";

import {
  makeBuildingPlan,
  makeExternalTank,
  makeFloor,
  makeRoom,
  makeSite,
} from "../../../tests/factories/planner";

describe("calculateSiteSummary", () => {
  it("derives the government allowance from Foot Print × allowed floor count", () => {
    const summary = calculateSiteSummary(
      makeBuildingPlan({
        site: makeSite({
          landAreaSqm: 1000,
          footprintPercent: 40,
          allowedFloorCount: 3,
          futureExtensionPercent: 10,
          externalOxygenTank: makeExternalTank(),
        }),
        floors: [
          makeFloor({ id: "ground", kind: "ground", grossAreaSqm: 400 }),
          makeFloor({ id: "upper", kind: "upper", grossAreaSqm: 400 }),
          makeFloor({ id: "parking", kind: "parking", grossAreaSqm: 500 }),
          makeFloor({ id: "basement", kind: "basement", grossAreaSqm: 300 }),
        ],
        rooms: [
          makeRoom({ id: "r1", floorId: "ground", areaSqm: 150 }),
          makeRoom({ id: "r2", floorId: "upper", areaSqm: 150 }),
        ],
      }),
    );

    expect(summary.footprintAreaSqm).toBe(400);
    expect(summary.allowedBuildingAreaSqm).toBe(1200);
    // Extension is a share of one floor's Foot Print, not the building total.
    expect(summary.futureExtensionAreaSqm).toBe(40);
    expect(summary.totalAllowedBuildingAreaSqm).toBe(1240);
    expect(summary.deductibleBuildingAreaSqm).toBe(800);
    expect(summary.excludedBuildingAreaSqm).toBe(800);
    // External tank area counts in total building area but not the allowance.
    expect(summary.totalBuildingAreaSqm).toBe(1630);
    expect(summary.floorLayoutAreaSqm).toBe(1600);
    expect(summary.netRoomAreaSqm).toBe(300);
    expect(summary.unallocatedAreaSqm).toBe(1300);
    expect(summary.overAllocatedAreaSqm).toBe(0);
    expect(summary.baseUsedAreaSqm).toBe(800);
    expect(summary.extensionUsedAreaSqm).toBe(0);
    expect(summary.remainingBaseAreaSqm).toBe(400);
    expect(summary.remainingExtensionAreaSqm).toBe(40);
    expect(summary.remainingBuildingAreaSqm).toBe(440);
    expect(summary.overBuildingAreaSqm).toBe(0);
    expect(summary.utilizationPct).toBeCloseTo((800 / 1240) * 100);
    expect(summary.floorCount).toBe(4);
    expect(summary.countedFloorCount).toBe(2);
    expect(summary.parkingFloorCount).toBe(1);
    expect(summary.basementFloorCount).toBe(1);
    expect(summary.floorsOverFootprintCount).toBe(0);
    expect(summary.floorsOverLandAreaCount).toBe(0);
    expect(summary.maxFloorLayoutAreaSqm).toBe(500);
    expect(summary.isFootprintConfigured).toBe(true);
    expect(summary.isConfigured).toBe(true);
    expect(summary.isOverFootprint).toBe(false);
    expect(summary.isOverLandArea).toBe(false);
    expect(summary.isOverBuildingArea).toBe(false);
    expect(summary.isOverLimit).toBe(false);
  });

  it("flags floors above the Foot Print, land area and building allowance", () => {
    const overFootprint = calculateSiteSummary(
      makeBuildingPlan({
        site: makeSite({
          landAreaSqm: 1000,
          footprintPercent: 40,
          allowedFloorCount: 2,
        }),
        floors: [makeFloor({ kind: "ground", grossAreaSqm: 450 })],
      }),
    );
    expect(overFootprint.floorsOverFootprintCount).toBe(1);
    expect(overFootprint.isOverFootprint).toBe(true);
    expect(overFootprint.isOverLimit).toBe(true);

    const overLand = calculateSiteSummary(
      makeBuildingPlan({
        site: makeSite({
          landAreaSqm: 1000,
          footprintPercent: 40,
          allowedFloorCount: 2,
        }),
        floors: [makeFloor({ kind: "parking", grossAreaSqm: 1100 })],
      }),
    );
    expect(overLand.floorsOverLandAreaCount).toBe(1);
    expect(overLand.overLandAreaSqm).toBe(100);
    expect(overLand.isOverLandArea).toBe(true);
    expect(overLand.deductibleBuildingAreaSqm).toBe(0);

    const overBuilding = calculateSiteSummary(
      makeBuildingPlan({
        site: makeSite({
          landAreaSqm: 1000,
          footprintPercent: 40,
          allowedFloorCount: 2,
        }),
        floors: [makeFloor({ kind: "ground", grossAreaSqm: 1300 })],
      }),
    );
    expect(overBuilding.allowedBuildingAreaSqm).toBe(800);
    expect(overBuilding.baseUsedAreaSqm).toBe(800);
    expect(overBuilding.remainingBaseAreaSqm).toBe(0);
    expect(overBuilding.overBuildingAreaSqm).toBe(500);
    expect(overBuilding.isOverBuildingArea).toBe(true);
    expect(overBuilding.utilizationPct).toBe(162.5);
  });

  it("treats parking and basement floors as excluded from the allowance", () => {
    expect(isAllowanceExcludedFloor({ kind: "parking" })).toBe(true);
    expect(isAllowanceExcludedFloor({ kind: "basement" })).toBe(true);
    expect(isAllowanceExcludedFloor({ kind: "ground" })).toBe(false);
    expect(isAllowanceExcludedFloor({ kind: "upper" })).toBe(false);

    const summary = calculateSiteSummary(
      makeBuildingPlan({
        site: makeSite({
          landAreaSqm: 1000,
          footprintPercent: 30,
          allowedFloorCount: 1,
        }),
        floors: [
          makeFloor({ kind: "parking", grossAreaSqm: 600 }),
          makeFloor({ kind: "basement", grossAreaSqm: 200 }),
        ],
      }),
    );
    expect(summary.deductibleBuildingAreaSqm).toBe(0);
    expect(summary.baseUsedAreaSqm).toBe(0);
    expect(summary.isOverBuildingArea).toBe(false);
    expect(summary.remainingBuildingAreaSqm).toBe(300);
  });

  it("clamps footprint and extension percentages to 0–100 and ignores invalid values", () => {
    const summary = calculateSiteSummary(
      makeBuildingPlan({
        site: {
          landAreaSqm: 1000,
          footprintPercent: 150,
          allowedFloorCount: 2.9,
          futureExtensionPercent: -5,
          accessibleParkingSpaces: 0,
        },
      }),
    );
    expect(summary.footprintPercent).toBe(100);
    expect(summary.allowedFloorCount).toBe(2);
    expect(summary.footprintAreaSqm).toBe(1000);
    expect(summary.allowedBuildingAreaSqm).toBe(2000);
    expect(summary.futureExtensionPercent).toBe(0);
    expect(summary.futureExtensionAreaSqm).toBe(0);
  });
});
