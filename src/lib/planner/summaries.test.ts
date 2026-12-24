import { describe, expect, it } from "vitest";

import {
  calculateBillOfMaterials,
  calculateBuildingSummary,
  calculateServiceSchedule,
  calculateServiceSummary,
  createPlannerLookups,
  getAssetCategoryOrder,
  getCategoryAssetPriority,
  getCompatibleAssets,
  getCompatibleServices,
  getPlacedAssetPriority,
  getRecommendedAssets,
  getRoomAssetCost,
  getRoomAssetQuantity,
  getRoomCategoryOrder,
  groupAssetsByCategory,
  isCompatible,
  isServiceCompatible,
} from "@/lib/planner";
import {
  assertValidUniversityCatalog,
  getSelectedProgramIds,
  summarizeUniversityCoverage,
} from "@/lib/planner/university";
import type {
  AssetTemplate,
  ServiceTemplate,
  UniversityField,
  UniversityProgram,
} from "@/lib/types";

import {
  makeBuildingPlan,
  makeCatalog,
  makeExternalTank,
  makeFloor,
  makeRoom,
  makeRoomTemplate,
  makeSite,
} from "../../../tests/factories/planner";

function asset(
  overrides: Partial<AssetTemplate> & { id: string },
): AssetTemplate {
  return {
    name: overrides.id,
    category: "device",
    description: "Test asset",
    unitCostCents: 1000,
    utilities: [],
    roomCategories: "all",
    installation: "mobile",
    ...overrides,
  };
}

function service(
  overrides: Partial<ServiceTemplate> & { id: string },
): ServiceTemplate {
  return {
    code: overrides.id.toUpperCase(),
    name: overrides.id,
    category: "Imaging",
    serviceFamily: "Clinical",
    specialtyCode: "SPEC",
    specialty: "Specialty",
    departmentCode: "DEPT",
    department: "Radiology",
    departmentType: "Diagnostic",
    serviceSetting: "Inpatient",
    unit: "per visit",
    durationMinutes: 20,
    isClinical: true,
    isBillable: true,
    priceStatus: "Priced",
    chargeAmountEgp: 100,
    chargeCurrency: "EGP",
    isRoomBased: true,
    roomCategories: ["inpatient"],
    roomTemplateIds: [],
    dataQuality: "test",
    ...overrides,
  };
}

describe("catalog ordering and lookups", () => {
  it("returns the vertical-specific five asset categories and room category order", () => {
    expect(getAssetCategoryOrder("healthcare")).toEqual([
      "device",
      "equipment",
      "medical-furniture",
      "non-medical-furniture",
      "machine",
    ]);
    expect(getAssetCategoryOrder("hospitality")).toEqual([
      "device",
      "equipment",
      "guest-furniture",
      "public-furniture",
      "machine",
    ]);
    expect(getAssetCategoryOrder("universities")).toEqual([
      "device",
      "equipment",
      "teaching-furniture",
      "campus-furniture",
      "machine",
    ]);
    expect(getRoomCategoryOrder("healthcare")[0]).toBe("inpatient");
    expect(getRoomCategoryOrder("hospitality")[0]).toBe("guest-rooms");
    expect(getRoomCategoryOrder("universities")[0]).toBe("teaching-spaces");
  });

  it("builds lookup maps and category orders once per catalog", () => {
    const catalog = makeCatalog("hospitality", {
      roomTemplates: [makeRoomTemplate({ id: "room-a" })],
      assetTemplates: [asset({ id: "asset-a", category: "guest-furniture" })],
      serviceCategories: [
        { name: "Guest services", definition: "..." },
        { name: "Front desk", definition: "..." },
      ],
    });

    const lookups = createPlannerLookups(catalog);
    expect(lookups.roomMap.get("room-a")?.id).toBe("room-a");
    expect(lookups.assetMap.get("asset-a")?.id).toBe("asset-a");
    expect(lookups.assetCategoryOrder[2]).toBe("guest-furniture");
    expect(lookups.serviceCategoryOrder).toEqual([
      "Guest services",
      "Front desk",
    ]);
  });
});

describe("asset compatibility, priorities and picker helpers", () => {
  const room = makeRoomTemplate({
    id: "room-er",
    category: "emergency-trauma",
    utilities: ["oxygen"],
  });

  it("matches universal and room-category assets", () => {
    expect(
      isCompatible(asset({ id: "bin", roomCategories: "all" }), room),
    ).toBe(true);
    expect(
      isCompatible(
        asset({ id: "vent", roomCategories: ["critical-care"] }),
        room,
      ),
    ).toBe(false);
    expect(
      isCompatible(
        asset({ id: "monitor", roomCategories: ["emergency-trauma"] }),
        room,
      ),
    ).toBe(true);
  });

  it("filters and sorts compatible assets by vertical category order and name", () => {
    const catalog = makeCatalog("healthcare", {
      assetTemplates: [
        asset({ id: "z-device", name: "Z device", category: "device", roomCategories: "all" }),
        asset({ id: "a-machine", name: "A machine", category: "machine", roomCategories: ["emergency-trauma"] }),
        asset({ id: "b-device", name: "B device", category: "device", roomCategories: "all" }),
        asset({ id: "other", name: "Other", category: "equipment", roomCategories: ["inpatient"] }),
      ],
    });

    expect(getCompatibleAssets(catalog, room).map((item) => item.id)).toEqual([
      "b-device",
      "z-device",
      "a-machine",
    ]);

    const groups = groupAssetsByCategory(
      getCompatibleAssets(catalog, room),
      getAssetCategoryOrder("healthcare"),
    );
    expect(groups.map((group) => group.category)).toEqual(["device", "machine"]);
  });

  it("resolves category and item priority overrides", () => {
    expect(getCategoryAssetPriority({}, "device")).toBe("essential");
    expect(
      getCategoryAssetPriority(
        { categoryPriorities: { device: "future" } },
        "device",
      ),
    ).toBe("future");

    const device = asset({ id: "monitor", category: "device" });
    expect(
      getPlacedAssetPriority(
        { id: "p1", assetId: "monitor", quantity: 1 },
        device,
        {},
      ),
    ).toBe("essential");
    expect(
      getPlacedAssetPriority(
        { id: "p1", assetId: "monitor", quantity: 1 },
        device,
        { categoryPriorities: { device: "critical" } },
      ),
    ).toBe("critical");
    expect(
      getPlacedAssetPriority(
        {
          id: "p1",
          assetId: "monitor",
          quantity: 1,
          priority: "supporting",
        },
        device,
        { categoryPriorities: { device: "critical" } },
      ),
    ).toBe("supporting");
  });

  it("resolves recommended assets and skips missing ids", () => {
    const catalog = makeCatalog("healthcare", {
      assetTemplates: [asset({ id: "bin" }), asset({ id: "bed" })],
    });
    const template = makeRoomTemplate({
      recommendedSetup: [
        { assetId: "bin", quantity: 2 },
        { assetId: "missing", quantity: 1 },
        { assetId: "bed", quantity: 1 },
      ],
    });

    expect(
      getRecommendedAssets(catalog, template).map((item) => [
        item.asset.id,
        item.quantity,
      ]),
    ).toEqual([
      ["bin", 2],
      ["bed", 1],
    ]);
  });

  it("calculates room asset cost and quantity while ignoring unknown assets", () => {
    const catalog = makeCatalog("healthcare", {
      assetTemplates: [
        asset({ id: "monitor", unitCostCents: 1000 }),
        asset({ id: "bed", unitCostCents: 5000 }),
      ],
    });
    const room = makeRoom({
      assets: [
        { id: "p1", assetId: "monitor", quantity: 2 },
        { id: "p2", assetId: "bed", quantity: 1 },
        { id: "p3", assetId: "unknown", quantity: 4 },
      ],
    });

    expect(getRoomAssetQuantity(room)).toBe(7);
    expect(getRoomAssetCost(room, catalog)).toBe(7000);
  });
});

describe("building summary and bill of materials", () => {
  const catalog = makeCatalog("healthcare", {
    bedClasses: [
      {
        id: "bed-class-internal",
        vertical: "healthcare",
        name: "Internal medicine bed",
        shortName: "Internal",
        group: "inpatient",
        includeInBedCount: true,
        unitLabel: "bed",
        sortOrder: 1,
      },
    ],
    roomTemplates: [
      makeRoomTemplate({
        id: "room-inpatient",
        name: "Inpatient room",
        category: "inpatient",
        patientBeds: 2,
        defaultBedClassId: "bed-class-internal",
        utilities: ["oxygen"],
      }),
      makeRoomTemplate({
        id: "room-office",
        name: "Office",
        category: "administrative-staff",
        patientBeds: 0,
        utilities: [],
      }),
    ],
    assetTemplates: [
      asset({
        id: "monitor",
        name: "Monitor",
        category: "device",
        unitCostCents: 1000,
        utilities: ["emergency-power"],
        roomCategories: ["inpatient"],
      }),
      asset({
        id: "bed",
        name: "Bed",
        category: "equipment",
        unitCostCents: 5000,
        roomCategories: "all",
      }),
      asset({
        id: "oxygen-bulk-tank",
        name: "Oxygen bulk tank",
        category: "machine",
        unitCostCents: 20000,
        utilities: ["oxygen"],
      }),
      asset({
        id: "medical-gas-alarm-panel",
        name: "Medical gas alarm panel",
        category: "device",
        unitCostCents: 3000,
      }),
    ],
  });

  const building = makeBuildingPlan({
    rooms: [
      makeRoom({
        id: "room-1",
        templateId: "room-inpatient",
        areaSqm: 40,
        assets: [
          { id: "p1", assetId: "monitor", quantity: 1 },
          { id: "p2", assetId: "bed", quantity: 2 },
        ],
      }),
      makeRoom({
        id: "room-2",
        templateId: "room-inpatient",
        areaSqm: 50,
        bedCount: 0,
        assets: [{ id: "p3", assetId: "monitor", quantity: 2 }],
      }),
      makeRoom({
        id: "room-3",
        templateId: "room-office",
        areaSqm: 10,
        assets: [],
      }),
    ],
    floors: [makeFloor()],
    site: makeSite({ externalOxygenTank: makeExternalTank() }),
  });

  it("aggregates beds, areas, asset categories, priorities, utilities and external oxygen", () => {
    const summary = calculateBuildingSummary(building, catalog);

    expect(summary.floorCount).toBe(1);
    expect(summary.roomCount).toBe(3);
    expect(summary.includedBeds).toBe(2);
    expect(summary.allBedSpaces).toBe(2);
    expect(summary.bedSummary.roomsWithBeds).toBe(1);
    expect(summary.bedSummary.unclassifiedBeds).toBe(0);
    expect(summary.areaSqm).toBe(100);
    expect(summary.assetQuantity).toBe(7);
    expect(summary.assetCostCents).toBe(36000);
    expect(summary.utilities).toEqual(["oxygen", "emergency-power"]);

    expect(summary.categories).toEqual([
      { category: "device", quantity: 4, costCents: 6000 },
      { category: "equipment", quantity: 2, costCents: 10000 },
      { category: "medical-furniture", quantity: 0, costCents: 0 },
      { category: "non-medical-furniture", quantity: 0, costCents: 0 },
      { category: "machine", quantity: 1, costCents: 20000 },
    ]);
    expect(summary.priorities).toEqual([
      { priority: "critical", quantity: 3, costCents: 30000 },
      { priority: "essential", quantity: 4, costCents: 6000 },
      { priority: "supporting", quantity: 0, costCents: 0 },
      { priority: "future", quantity: 0, costCents: 0 },
    ]);
  });

  it("summarizes student seats for the university planner, honoring a saved 0", () => {
    const universityCatalog = makeCatalog("universities", {
      roomTemplates: [
        makeRoomTemplate({
          id: "lecture",
          category: "teaching-spaces",
          patientBeds: 0,
          defaultStudentSeats: 30,
        }),
      ],
    });
    const universityBuilding = makeBuildingPlan({
      rooms: [
        makeRoom({ id: "r1", templateId: "lecture", areaSqm: 60 }),
        makeRoom({ id: "r2", templateId: "lecture", areaSqm: 40, studentSeats: 0 }),
      ],
    });

    const summary = calculateBuildingSummary(
      universityBuilding,
      universityCatalog,
    );
    expect(summary.studentSeats).toBe(30);
    expect(summary.roomsWithSeats).toBe(1);
  });

  it("aggregates the bill of materials by asset and priority and includes external oxygen", () => {
    const rows = calculateBillOfMaterials(building, catalog);

    expect(
      rows.map((row) => ({
        id: row.asset.id,
        priority: row.priority,
        quantity: row.quantity,
        roomCount: row.roomCount,
        extendedCostCents: row.extendedCostCents,
      })),
    ).toEqual([
      {
        id: "bed",
        priority: "critical",
        quantity: 2,
        roomCount: 1,
        extendedCostCents: 10000,
      },
      {
        id: "oxygen-bulk-tank",
        priority: "critical",
        quantity: 1,
        roomCount: 1,
        extendedCostCents: 20000,
      },
      {
        id: "medical-gas-alarm-panel",
        priority: "essential",
        quantity: 1,
        roomCount: 1,
        extendedCostCents: 3000,
      },
      {
        id: "monitor",
        priority: "essential",
        quantity: 3,
        roomCount: 2,
        extendedCostCents: 3000,
      },
    ]);
  });
});

describe("services compatibility and summaries", () => {
  const room = makeRoomTemplate({
    id: "room-er",
    category: "emergency-trauma",
  });

  const catalog = makeCatalog("healthcare", {
    serviceCategories: [
      { name: "Imaging", definition: "..." },
      { name: "Laboratory", definition: "..." },
    ],
    serviceTemplates: [
      service({
        id: "ct-scan",
        name: "CT scan",
        category: "Imaging",
        roomTemplateIds: ["room-er"],
        chargeAmountEgp: 100,
        durationMinutes: 20,
      }),
      service({
        id: "blood-test",
        name: "Blood test",
        category: "Laboratory",
        department: "Pathology",
        roomCategories: ["emergency-trauma"],
        isClinical: false,
        priceStatus: "Unpriced",
        chargeAmountEgp: null,
        durationMinutes: null,
      }),
      service({
        id: "triage-fee",
        name: "Triage fee",
        category: "Imaging",
        department: "Emergency",
        roomCategories: ["emergency-trauma"],
        isClinical: false,
        priceStatus: "Not Billable",
        chargeAmountEgp: 50,
        durationMinutes: 5,
      }),
      service({
        id: "non-room",
        name: "Teleconsult",
        category: "Imaging",
        roomCategories: ["emergency-trauma"],
        isRoomBased: false,
      }),
    ],
  });

  it("matches room-based services by template list or room category", () => {
    expect(isServiceCompatible(catalog.serviceTemplates[0], room)).toBe(true);
    expect(isServiceCompatible(catalog.serviceTemplates[1], room)).toBe(true);
    expect(isServiceCompatible(catalog.serviceTemplates[3], room)).toBe(false);

    expect(getCompatibleServices(catalog, room).map((item) => item.id)).toEqual([
      "triage-fee",
      "ct-scan",
      "blood-test",
    ]);
  });

  it("aggregates service totals including priced, unpriced, not-billable and duration", () => {
    const building = makeBuildingPlan({
      rooms: [
        makeRoom({
          id: "r1",
          templateId: "room-er",
          services: [
            { id: "s1", serviceId: "ct-scan" },
            { id: "s2", serviceId: "blood-test" },
          ],
        }),
        makeRoom({
          id: "r2",
          templateId: "room-er",
          services: [
            { id: "s3", serviceId: "ct-scan" },
            { id: "s4", serviceId: "triage-fee" },
            { id: "s5", serviceId: "missing-service" },
          ],
        }),
      ],
    });

    expect(calculateServiceSummary(building, catalog)).toEqual({
      serviceCount: 4,
      distinctServices: 3,
      clinicalServiceCount: 2,
      pricedServiceCount: 2,
      unpricedServiceCount: 1,
      notBillableServiceCount: 1,
      totalDurationMinutes: 45,
      chargeEgp: 200,
    });

    const schedule = calculateServiceSchedule(building, catalog);
    expect(schedule.map((row) => row.service.id)).toEqual([
      "triage-fee",
      "ct-scan",
      "blood-test",
    ]);
    expect(schedule.find((row) => row.service.id === "ct-scan")).toMatchObject({
      roomCount: 2,
      durationMinutes: 40,
      chargeEgp: 200,
    });
    expect(
      schedule.find((row) => row.service.id === "blood-test"),
    ).toMatchObject({
      roomCount: 1,
      durationMinutes: 0,
      chargeEgp: 0,
    });
  });
});

describe("university coverage and catalog validation", () => {
  const field: UniversityField = {
    id: "field-med",
    name: "Medicine",
    description: "Medical programmes",
    sortOrder: 1,
  };
  const programs: UniversityProgram[] = [
    {
      id: "program-med",
      fieldId: "field-med",
      name: "Medicine",
      description: "MBBS",
      requiredRooms: [
        { templateId: "room-lecture", quantity: 2 },
        { templateId: "room-lab", quantity: 1 },
      ],
      recommendedRooms: [],
      sortOrder: 1,
    },
  ];
  const universityCatalog = makeCatalog("universities", {
    roomTemplates: [
      makeRoomTemplate({
        id: "room-lecture",
        name: "Lecture hall",
        category: "teaching-spaces",
        patientBeds: 0,
        defaultStudentSeats: 100,
      }),
      makeRoomTemplate({
        id: "room-lab",
        name: "Skills lab",
        category: "clinical-skills",
        patientBeds: 0,
        defaultStudentSeats: 20,
      }),
    ],
    universityFields: [field],
    universityPrograms: programs,
  });

  it("reads selected programme ids defensively", () => {
    expect(getSelectedProgramIds(makeBuildingPlan())).toEqual([]);
    expect(
      getSelectedProgramIds(
        makeBuildingPlan({
          university: { selectedProgramIds: ["program-med"] },
        }),
      ),
    ).toEqual(["program-med"]);
  });

  it("reports programme room coverage and missing required rooms", () => {
    const building = makeBuildingPlan({
      university: { selectedProgramIds: ["program-med"] },
      rooms: [
        makeRoom({ id: "r1", templateId: "room-lecture" }),
        makeRoom({ id: "r2", templateId: "room-lecture" }),
      ],
    });

    const coverage = summarizeUniversityCoverage(building, universityCatalog);
    expect(coverage).toEqual({
      selectedProgramIds: ["program-med"],
      selectedProgramCount: 1,
      programCount: 1,
      missingRoomCount: 1,
      programs: [
        {
          programId: "program-med",
          fieldId: "field-med",
          programName: "Medicine",
          isSelected: true,
          requiredRoomCount: 2,
          coveredRoomCount: 1,
          missingRooms: [
            {
              templateId: "room-lab",
              templateName: "Skills lab",
              requiredQuantity: 1,
              placedQuantity: 0,
            },
          ],
        },
      ],
    });
  });

  it("validates university catalog structure and room references", () => {
    expect(() =>
      assertValidUniversityCatalog(
        makeCatalog("healthcare", { universityFields: [] }),
      ),
    ).not.toThrow();
    expect(() => assertValidUniversityCatalog(universityCatalog)).not.toThrow();

    expect(() =>
      assertValidUniversityCatalog(
        makeCatalog("universities", { universityFields: [] }),
      ),
    ).toThrow(/at least one field/);

    expect(() =>
      assertValidUniversityCatalog(
        makeCatalog("universities", {
          universityFields: [field, { ...field }],
        }),
      ),
    ).toThrow(/Duplicate university field/);

    expect(() =>
      assertValidUniversityCatalog(
        makeCatalog("universities", {
          universityFields: [field],
          universityPrograms: [
            { ...programs[0], fieldId: "missing-field" },
          ],
        }),
      ),
    ).toThrow(/unknown field/);

    expect(() =>
      assertValidUniversityCatalog(
        makeCatalog("universities", {
          universityFields: [field],
          roomTemplates: universityCatalog.roomTemplates,
          universityPrograms: [
            { ...programs[0], requiredRooms: [] },
          ],
        }),
      ),
    ).toThrow(/at least one required room/);

    expect(() =>
      assertValidUniversityCatalog(
        makeCatalog("universities", {
          universityFields: [field],
          roomTemplates: universityCatalog.roomTemplates,
          universityPrograms: [
            {
              ...programs[0],
              requiredRooms: [{ templateId: "missing-room", quantity: 1 }],
            },
          ],
        }),
      ),
    ).toThrow(/unknown room template/);

    expect(() =>
      assertValidUniversityCatalog(
        makeCatalog("universities", {
          universityFields: [field],
          roomTemplates: universityCatalog.roomTemplates,
          universityPrograms: [
            {
              ...programs[0],
              requiredRooms: [{ templateId: "room-lecture", quantity: 0 }],
            },
          ],
        }),
      ),
    ).toThrow(/invalid quantity/);

    expect(() =>
      assertValidUniversityCatalog(
        makeCatalog("universities", {
          universityFields: [field],
          roomTemplates: universityCatalog.roomTemplates,
          universityPrograms: [
            {
              ...programs[0],
              requiredRooms: [
                { templateId: "room-lecture", quantity: 1 },
                { templateId: "room-lecture", quantity: 2 },
              ],
            },
          ],
        }),
      ),
    ).toThrow(/more than once/);

    expect(() =>
      assertValidUniversityCatalog(
        makeCatalog("universities", {
          universityFields: [field],
          roomTemplates: universityCatalog.roomTemplates,
          universityPrograms: programs,
          buildingPresets: [
            {
              id: "preset-1",
              name: "Preset",
              description: "Test",
              floors: ["Ground"],
              rooms: [{ templateId: "missing", floorIndex: 0 }],
            },
          ],
        }),
      ),
    ).toThrow(/unknown room template/);
  });
});
