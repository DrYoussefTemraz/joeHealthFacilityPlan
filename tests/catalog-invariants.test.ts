import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  assertValidBedAreaRules,
  BED_AREA_RULES,
  hotelPlannerCatalog,
  plannerCatalog,
  universityPlannerCatalog,
} from "@/lib/planner-data";
import {
  assertValidBedClassCatalog,
  BED_CLASS_ROOM_MAP,
  healthcareBedClasses,
} from "@/lib/planner-data/bed-classes";
import {
  ROOM_STAFFING_DEPARTMENT,
  assertValidStaffingCatalog,
  healthcareStaffingCatalog,
  hospitalityStaffingCatalog,
  universityStaffingCatalog,
} from "@/lib/staffing-data";

const ROOT = path.resolve(__dirname, "..");

function readCsvIds(relativePath: string): string[] {
  const raw = fs.readFileSync(path.join(ROOT, relativePath), "utf8");
  const lines = raw.split(/\r?\n/).filter((line) => line.trim().length > 0);
  return lines.slice(1).map((line) => {
    const first = line.split(",")[0] ?? "";
    return first.replace(/^"|"$/g, "");
  });
}

describe("catalog invariants", () => {
  it("has unique room, asset and preset IDs in each vertical", () => {
    const catalogs = [
      { name: "healthcare", catalog: plannerCatalog },
      { name: "hospitality", catalog: hotelPlannerCatalog },
      { name: "universities", catalog: universityPlannerCatalog },
    ];

    for (const { name, catalog } of catalogs) {
      for (const [label, items] of [
        ["rooms", catalog.roomTemplates],
        ["assets", catalog.assetTemplates],
        ["presets", catalog.buildingPresets],
        ["bed classes", catalog.bedClasses],
        ["staffing departments", catalog.staffingDepartments],
        ["staff roles", catalog.staffRoles],
        ["staffing lines", catalog.staffingLines],
      ] as const) {
        const ids = items.map((item) => item.id);
        expect(new Set(ids).size, `${name} ${label} ids are unique`).toBe(
          ids.length,
        );
      }
    }
  });

  it("keeps every vertical catalog populated", () => {
    for (const catalog of [
      plannerCatalog,
      hotelPlannerCatalog,
      universityPlannerCatalog,
    ]) {
      expect(catalog.roomTemplates.length).toBeGreaterThan(0);
      expect(catalog.assetTemplates.length).toBeGreaterThan(0);
      expect(catalog.buildingPresets.length).toBeGreaterThan(0);
    }
  });

  it("resolves every recommended setup asset reference", () => {
    for (const catalog of [
      plannerCatalog,
      hotelPlannerCatalog,
      universityPlannerCatalog,
    ]) {
      const assetIds = new Set(catalog.assetTemplates.map((item) => item.id));
      for (const room of catalog.roomTemplates) {
        for (const item of room.recommendedSetup) {
          expect(
            assetIds.has(item.assetId),
            `${room.id} recommends missing asset ${item.assetId}`,
          ).toBe(true);
          expect(item.quantity).toBeGreaterThan(0);
        }
      }
    }
  });

  it("resolves every preset room template reference", () => {
    for (const catalog of [
      plannerCatalog,
      hotelPlannerCatalog,
      universityPlannerCatalog,
    ]) {
      const roomIds = new Set(catalog.roomTemplates.map((item) => item.id));
      for (const preset of catalog.buildingPresets) {
        for (const item of preset.rooms) {
          expect(
            roomIds.has(item.templateId),
            `${preset.id} references missing room ${item.templateId}`,
          ).toBe(true);
          expect(item.floorIndex).toBeGreaterThanOrEqual(0);
          expect(item.floorIndex).toBeLessThan(preset.floors.length);
        }
      }
    }
  });

  it("maps every room to a staffing department in its own vertical catalog", () => {
    assertValidStaffingCatalog(
      healthcareStaffingCatalog,
      plannerCatalog.roomTemplates,
      ROOM_STAFFING_DEPARTMENT,
    );
    assertValidStaffingCatalog(
      hospitalityStaffingCatalog,
      hotelPlannerCatalog.roomTemplates,
      ROOM_STAFFING_DEPARTMENT,
    );
    assertValidStaffingCatalog(
      universityStaffingCatalog,
      universityPlannerCatalog.roomTemplates,
      ROOM_STAFFING_DEPARTMENT,
    );

    for (const catalog of [plannerCatalog, hotelPlannerCatalog, universityPlannerCatalog]) {
      const departmentIds = new Set(
        catalog.staffingDepartments.map((department) => department.id),
      );
      for (const room of catalog.roomTemplates) {
        const mapped = ROOM_STAFFING_DEPARTMENT[room.id];
        expect(mapped, `${room.id} has a staffing department`).toBeTruthy();
        expect(departmentIds.has(mapped)).toBe(true);
      }
    }
  });

  it("assigns a valid bed class to every bed-bearing room", () => {
    for (const catalog of [plannerCatalog, hotelPlannerCatalog]) {
      expect(() =>
        assertValidBedClassCatalog(catalog, BED_CLASS_ROOM_MAP[catalog.vertical]),
      ).not.toThrow();
      const classIds = new Set(catalog.bedClasses.map((item) => item.id));
      for (const room of catalog.roomTemplates) {
        if (room.patientBeds > 0) {
          const classId = BED_CLASS_ROOM_MAP[catalog.vertical][room.id];
          expect(classId, `${room.id} needs a default bed class`).toBeTruthy();
          expect(classIds.has(classId ?? "")).toBe(true);
        }
      }
    }
  });

  it("requires a bed-area rule for every multi-bed hospital room", () => {
    for (const room of plannerCatalog.roomTemplates) {
      if (room.patientBeds > 1) {
        expect(
          BED_AREA_RULES[room.id],
          `${room.id} needs a bed-area rule`,
        ).toBeTruthy();
      }
    }
    expect(() => assertValidBedAreaRules(plannerCatalog, BED_AREA_RULES)).not.toThrow();
    expect(healthcareBedClasses.length).toBeGreaterThan(0);
  });

  it("keeps asset price and source CSV coverage aligned with catalog IDs", () => {
    const catalogIds = new Set(
      [plannerCatalog, hotelPlannerCatalog, universityPlannerCatalog].flatMap(
        (catalog) => catalog.assetTemplates.map((asset) => asset.id),
      ),
    );
    const pricedIds = new Set(readCsvIds("prisma/data/catalog-assets-priced.csv"));
    const sourceIds = new Set(
      readCsvIds("prisma/data/catalog-assets-sources.csv"),
    );

    expect([...catalogIds].sort()).toEqual([...pricedIds].sort());
    expect([...catalogIds].sort()).toEqual([...sourceIds].sort());
  });

  it("keeps university rooms bed-free and seat-bearing where expected", () => {
    for (const room of universityPlannerCatalog.roomTemplates) {
      expect(room.patientBeds, `${room.id} has no patient beds`).toBe(0);
    }
    expect(
      universityPlannerCatalog.roomTemplates.some(
        (room) => (room.defaultStudentSeats ?? 0) > 0,
      ),
    ).toBe(true);
  });

  it("keeps catalog data isolated by vertical", () => {
    expect(plannerCatalog.vertical).toBe("healthcare");
    expect(hotelPlannerCatalog.vertical).toBe("hospitality");
    expect(universityPlannerCatalog.vertical).toBe("universities");
    for (const room of hotelPlannerCatalog.roomTemplates) {
      expect(room.id.startsWith("hotel-"), `${room.id} has hotel prefix`).toBe(
        true,
      );
    }
    for (const asset of hotelPlannerCatalog.assetTemplates) {
      expect(
        asset.id.startsWith("hotel-"),
        `${asset.id} has hotel prefix`,
      ).toBe(true);
    }
    expect(plannerCatalog.infectionControlMeasures).toHaveLength(0);
    expect(plannerCatalog.designRequirements).toHaveLength(0);
    expect(hotelPlannerCatalog.infectionControlMeasures).toHaveLength(0);
    expect(universityPlannerCatalog.universityFields.length).toBeGreaterThan(0);
  });
});
