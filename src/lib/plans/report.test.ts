import { describe, expect, it } from "vitest";

import { buildPlanReport } from "@/lib/plans/report";
import type {
  AssetTemplate,
  BedClass,
  PlannerCatalog,
  ServiceTemplate,
} from "@/lib/types";

import {
  makeBuildingPlan,
  makeCatalog,
  makeFloor,
  makeRoom,
  makeRoomTemplate,
} from "../../../tests/factories/planner";
import { makeStaffingCatalog } from "../../../tests/fixtures/catalog";

const bedClass: BedClass = {
  id: "inpatient",
  vertical: "healthcare",
  name: "Inpatient bed",
  shortName: "Inpatient",
  group: "inpatient",
  includeInBedCount: true,
  unitLabel: "bed",
  sortOrder: 1,
};

const asset: AssetTemplate = {
  id: "monitor",
  name: "Bedside monitor",
  category: "device",
  description: "Vital signs monitor",
  unitCostCents: 50_000,
  utilities: ["emergency-power"],
  roomCategories: "all",
  installation: "mobile",
};

const oxygenAsset: AssetTemplate = {
  id: "oxygen-bulk-tank",
  name: "Bulk oxygen tank",
  category: "equipment",
  description: "Site oxygen tank",
  unitCostCents: 900_000,
  utilities: [],
  roomCategories: "all",
  installation: "fixed",
};

const service: ServiceTemplate = {
  id: "ct-scan",
  code: "CT",
  name: "CT scan",
  category: "Imaging",
  serviceFamily: "Diagnostic",
  specialtyCode: "RAD",
  specialty: "Radiology",
  departmentCode: "RAD",
  department: "Radiology",
  departmentType: "Diagnostic",
  serviceSetting: "Outpatient",
  unit: "scan",
  durationMinutes: 30,
  isClinical: true,
  isBillable: true,
  priceStatus: "Priced",
  chargeAmountEgp: 750,
  chargeCurrency: "EGP",
  isRoomBased: true,
  roomCategories: ["emergency-trauma"],
  roomTemplateIds: ["room-er"],
  dataQuality: "test",
};

function makeReportCatalog(): PlannerCatalog {
  return makeStaffingCatalog({
    bedClasses: [bedClass],
    assetTemplates: [asset, oxygenAsset],
    serviceTemplates: [service],
    roomTemplates: [
      makeRoomTemplate({
        id: "room-er",
        name: "Emergency room",
        category: "emergency-trauma",
        description: "ER",
        defaultAreaSqm: 35,
        minimumAreaSqm: 30,
        ihfgCode: "ER-1",
        ihfgMatchType: "exact",
        patientBeds: 2,
        defaultBedClassId: "inpatient",
        defaultStaffingDepartmentId: "dept-clinical",
        bathroomType: "ensuite",
        accessibleBathroom: true,
        accessible: true,
        utilities: ["emergency-power"],
      }),
      makeRoomTemplate({
        id: "room-office",
        name: "Office",
        category: "administrative-staff",
        defaultAreaSqm: 15,
        patientBeds: 0,
        defaultStaffingDepartmentId: "dept-support",
        bathroomType: "none",
      }),
      makeRoomTemplate({
        id: "room-unassigned",
        name: "Unassigned room",
        defaultAreaSqm: 12,
        patientBeds: 0,
        defaultStaffingDepartmentId: undefined,
        bathroomType: "none",
      }),
      makeRoomTemplate({
        id: "room-oxygen",
        name: "Oxygen tank",
        category: "plant-engineering",
        defaultAreaSqm: 20,
        patientBeds: 0,
      }),
    ],
  });
}

describe("buildPlanReport", () => {
  it("maps rooms, staff, assets, services, floors and action flow consistently", () => {
    const catalog = makeReportCatalog();
    const building = makeBuildingPlan({
      name: "Clinic plan",
      site: {
        landAreaSqm: 2000,
        footprintPercent: 20,
        allowedFloorCount: 3,
        futureExtensionPercent: 10,
        accessibleParkingSpaces: 2,
        externalOxygenTank: { volumeL: 6000, areaSqm: 30 },
      },
      floors: [
        makeFloor({
          id: "floor-upper",
          name: "Level 1",
          level: 1,
          kind: "upper",
          grossAreaSqm: 300,
        }),
        makeFloor({
          id: "floor-ground",
          name: "Ground floor",
          level: 0,
          grossAreaSqm: 200,
          nonRoomAreas: [{ id: "n1", label: "Corridors", areaSqm: 25 }],
        }),
      ],
      rooms: [
        makeRoom({
          id: "room-er-1",
          name: "ER A",
          templateId: "room-er",
          floorId: "floor-ground",
          areaSqm: 28,
          bedCount: 2,
          bathroomType: "accessible-ensuite",
          accessibleBathroom: true,
          accessible: true,
          assets: [
            { id: "a1", assetId: "monitor", quantity: 2 },
            { id: "a2", assetId: "missing-asset", quantity: 4 },
          ],
          services: [
            { id: "s1", serviceId: "ct-scan" },
            { id: "s2", serviceId: "missing-service" },
          ],
        }),
        makeRoom({
          id: "room-orphan",
          name: "Orphan room",
          templateId: "room-unassigned",
          floorId: "missing-floor",
          areaSqm: 12,
        }),
        makeRoom({
          id: "room-office-1",
          name: "Office B",
          templateId: "room-office",
          floorId: "floor-upper",
          areaSqm: 15,
        }),
        makeRoom({
          id: "room-missing-template",
          name: "Legacy room",
          templateId: "deleted-template",
          floorId: "floor-ground",
          areaSqm: 18,
        }),
      ],
      staffing: {
        includedDepartmentIds: [],
        lineStaffCounts: {},
      },
      actionFlow: {
        nodes: [
          {
            id: "node-b",
            kind: "process",
            text: "Review brief",
            x: 10,
            y: 20,
          },
          {
            id: "node-a",
            kind: "start-end",
            text: "Start",
            x: 10,
            y: 5,
          },
        ],
        edges: [
          { id: "edge-1", from: "node-a", to: "node-b", label: "Go" },
          { id: "edge-2", from: "node-a", to: "missing-node" },
        ],
      },
    });

    const report = buildPlanReport(
      building,
      catalog,
      new Date("2026-12-24T10:00:00.000Z"),
    );

    expect(report.reportTitle).toBe("Clinic plan");
    expect(report.generatedAt).toBe("2026-12-24T10:00:00.000Z");
    expect(report.vertical).toBe("healthcare");
    expect(report.building).toBe(building);
    expect(report.site.landAreaSqm).toBe(2000);
    expect(report.serviceSummary?.distinctServices).toBe(1);

    // Room mapping with bed/area/accessibility/staff/asset/service resolution.
    const er = report.rooms.find((room) => room.id === "room-er-1");
    expect(er).toBeDefined();
    expect(er).toMatchObject({
      name: "ER A",
      templateId: "room-er",
      templateName: "Emergency room",
      category: "emergency-trauma",
      floorId: "floor-ground",
      floorName: "Ground floor",
      level: 0,
      areaSqm: 28,
      bedCount: 2,
      bedClassId: "inpatient",
      bedClassName: "Inpatient bed",
      studentSeats: 0,
      bathroomType: "accessible-ensuite",
      accessible: true,
      accessibleBathroom: true,
      staffingDepartmentName: "Emergency clinical",
    });
    expect(er?.areaAssessment).toMatchObject({
      status: "below-minimum",
      areaSqm: 28,
      minimumAreaSqm: 30,
      recommendedAreaSqm: 35,
      source: "ihfg",
      bedCount: 2,
      bedUnit: "bed",
    });
    expect(er?.design).toMatchObject({
      roomId: "room-er-1",
      isMapped: true,
      ihfgCode: "ER-1",
      areaStatus: "below-minimum",
    });
    expect(er?.egyCode).toMatchObject({
      roomId: "room-er-1",
      category: "emergency-trauma",
      area: { status: "not-specified", basisType: "none" },
    });
    expect(report.egyCode?.roomCount).toBe(4);
    expect(report.egyCode?.missingSpecCount).toBe(3);
    expect(er?.ipc).toMatchObject({
      roomId: "room-er-1",
      category: "emergency-trauma",
      isHighRisk: true,
    });
    expect(er?.assets).toEqual([
      {
        name: "Bedside monitor",
        category: "device",
        priority: "essential",
        quantity: 2,
        unitCostCents: 50_000,
        extendedCostCents: 100_000,
      },
    ]);
    expect(er?.services).toEqual([
      {
        name: "CT scan",
        department: "Radiology",
        category: "Imaging",
        unit: "scan",
        priceStatus: "Priced",
        chargeAmountEgp: 750,
        durationMinutes: 30,
      },
    ]);

    const office = report.rooms.find((room) => room.id === "room-office-1");
    expect(office?.staffingDepartmentName).toBe("Administration");
    expect(office?.areaAssessment?.source).toBe("template");

    const legacy = report.rooms.find(
      (room) => room.id === "room-missing-template",
    );
    expect(legacy).toMatchObject({
      templateName: "deleted-template",
      category: "unknown",
      bedCount: 0,
      studentSeats: 0,
      bathroomType: "none",
      staffingDepartmentName: null,
      areaAssessment: null,
      design: null,
      ipc: null,
      assets: [],
      services: [],
    });

    // Staffing includes rooms and reports unassigned rooms.
    expect(report.staffing.departments.map((dept) => dept.departmentId)).toEqual(
      ["dept-clinical", "dept-support"],
    );
    expect(report.staffing.unassignedRooms.map((room) => room.roomId).sort()).toEqual(
      ["room-missing-template", "room-orphan"],
    );

    // Bill of materials includes external oxygen compound assets.
    expect(report.billOfMaterials.map((row) => row.asset.id)).toContain(
      "oxygen-bulk-tank",
    );

    // Floors sorted by level; orphan rooms append an unassigned floor.
    expect(report.floors.map((floor) => floor.id)).toEqual([
      "floor-ground",
      "floor-upper",
      "__unassigned",
    ]);
    expect(report.floors[0]).toMatchObject({
      name: "Ground floor",
      roomCount: 2,
      netRoomAreaSqm: 46,
      nonRoomAreas: [{ label: "Corridors", areaSqm: 25 }],
    });
    expect(report.floors[0]?.rooms.map((room) => room.name)).toEqual([
      "ER A",
      "Legacy room",
    ]);
    expect(report.floors[2]).toMatchObject({
      name: "Unassigned floor",
      roomCount: 1,
      netRoomAreaSqm: 12,
    });

    // Action nodes sorted top-to-bottom; edges resolve node text and labels.
    expect(report.actionFlow.nodes).toEqual([
      {
        id: "node-a",
        kind: "start-end",
        kindLabel: "Start or end",
        text: "Start",
        x: 10,
        y: 5,
      },
      {
        id: "node-b",
        kind: "process",
        kindLabel: "Process",
        text: "Review brief",
        x: 10,
        y: 20,
      },
    ]);
    expect(report.actionFlow.edges).toEqual([
      {
        id: "edge-1",
        fromText: "Start",
        toText: "Review brief",
        label: "Go",
      },
      {
        id: "edge-2",
        fromText: "Start",
        toText: "Unknown step",
        label: null,
      },
    ]);
  });

  it("omits vertical-specific sections for hospitality and includes university coverage", () => {
    const hospitalityCatalog = makeCatalog("hospitality", {
      roomTemplates: [
        makeRoomTemplate({
          id: "hotel-room",
          name: "Guest room",
          category: "guest-rooms",
          defaultAreaSqm: 25,
          patientBeds: 2,
          bathroomType: "ensuite",
        }),
      ],
    });
    const hospitalityReport = buildPlanReport(
      makeBuildingPlan({
        rooms: [
          makeRoom({
            id: "room-guest",
            templateId: "hotel-room",
            name: "Suite 101",
            areaSqm: 30,
          }),
        ],
      }),
      hospitalityCatalog,
      new Date("2026-01-01T00:00:00.000Z"),
    );
    expect(hospitalityReport.serviceSummary).toBeNull();
    expect(hospitalityReport.designRequirements).toBeNull();
    expect(hospitalityReport.egyCode).toBeNull();
    expect(hospitalityReport.infectionControl).toBeNull();
    expect(hospitalityReport.universityCoverage).toBeNull();
    expect(hospitalityReport.rooms[0]?.areaAssessment?.status).toBe(
      "above-recommended",
    );

    const universityCatalog = makeCatalog("universities", {
      roomTemplates: [
        makeRoomTemplate({
          id: "teaching-room",
          name: "Teaching room",
          category: "teaching-spaces",
          defaultAreaSqm: 60,
          patientBeds: 0,
          defaultStudentSeats: 30,
        }),
      ],
    });
    const universityReport = buildPlanReport(
      makeBuildingPlan({
        name: "Campus plan",
        rooms: [
          makeRoom({
            id: "class-1",
            templateId: "teaching-room",
            name: "Classroom 1",
            areaSqm: 70,
            studentSeats: 40,
          }),
        ],
      }),
      universityCatalog,
      new Date("2026-01-01T00:00:00.000Z"),
    );
    expect(universityReport.vertical).toBe("universities");
    expect(universityReport.serviceSummary).toBeNull();
    expect(universityReport.designRequirements).toBeNull();
    expect(universityReport.egyCode).toBeNull();
    expect(universityReport.infectionControl).toBeNull();
    expect(universityReport.universityCoverage).not.toBeNull();
    expect(universityReport.rooms[0]?.studentSeats).toBe(40);
  });
});
