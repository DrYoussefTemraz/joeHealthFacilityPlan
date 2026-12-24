import { describe, expect, it } from "vitest";

import {
  migrateBuildingPlan,
  STORAGE_VERSION,
  SUPPORTED_STORAGE_VERSIONS,
} from "@/components/planner/state/building-migrations";

import {
  makeBuildingPlan,
  makeFloor,
  makeRoom,
} from "../../../../tests/factories/planner";

describe("building plan migrations", () => {
  it("supports versions 1 through the current version and rejects invalid plans", () => {
    expect(SUPPORTED_STORAGE_VERSIONS.has(1)).toBe(true);
    expect(SUPPORTED_STORAGE_VERSIONS.has(STORAGE_VERSION)).toBe(true);
    expect(SUPPORTED_STORAGE_VERSIONS.has(0)).toBe(false);
    expect(migrateBuildingPlan(null, STORAGE_VERSION)).toBeNull();
    expect(migrateBuildingPlan({}, STORAGE_VERSION)).toBeNull();
    expect(
      migrateBuildingPlan({ name: 123, floors: [], rooms: [] }, STORAGE_VERSION),
    ).toBeNull();
  });

  it("round-trips a current plan without changing meaningful fields", () => {
    const plan = makeBuildingPlan({
      name: "Current",
      floors: [
        makeFloor({
          id: "floor-ground",
          grossAreaSqm: 500,
          nonRoomAreas: [{ id: "line-1", label: "Corridors", areaSqm: 80 }],
        }),
        makeFloor({
          id: "floor-basement",
          name: "Basement",
          level: -1,
          kind: "basement",
          grossAreaSqm: 200,
          nonRoomAreas: [],
        }),
      ],
      rooms: [
        makeRoom({
          id: "room-1",
          templateId: "med-surg-double-room",
          areaSqm: 36,
          bedCount: 0,
          bedClassId: "internal-medicine",
          studentSeats: 0,
          bathroomType: "accessible-ensuite",
          accessibleBathroom: true,
          accessible: false,
          oxygenTankVolumeL: 5000,
          staffingDepartmentId: "dept-inpatient-wards",
          categoryPriorities: { device: "critical", equipment: "essential" },
          assets: [
            { id: "a1", assetId: "monitor", quantity: 2, priority: "future" },
          ],
          services: [{ id: "s1", serviceId: "ct-scan" }],
        }),
      ],
      staffing: {
        includedDepartmentIds: ["dept-hr"],
        lineStaffCounts: { "line-admin-day": 3 },
      },
      university: { selectedProgramIds: ["program-med"] },
      actionFlow: {
        nodes: [
          {
            id: "action-start",
            kind: "start-end",
            text: "Start",
            x: 384,
            y: 32,
          },
        ],
        edges: [],
      },
    });
    const copy = structuredClone(plan);

    expect(migrateBuildingPlan(copy, STORAGE_VERSION)).toEqual(plan);
  });

  it("converts legacy service departments and cleans room overrides", () => {
    const legacy = {
      name: "Legacy",
      floors: [
        {
          id: "floor-ground",
          name: "",
          level: 0,
          kind: "unknown",
          nonRoomAreas: [],
        },
      ],
      rooms: [
        {
          id: "r1",
          templateId: "burn-unit-room",
          name: "Burn",
          floorId: "floor-ground",
          areaSqm: 30,
          serviceDepartmentCode: "ICU",
          bedCount: -3.2,
          studentSeats: -1.5,
          oxygenTankVolumeL: -10,
          bathroomType: "invalid",
          accessibleBathroom: "yes",
          accessible: "yes",
          staffingDepartmentId: "",
          categoryPriorities: {
            device: "critical",
            equipment: "nope",
            unknown: "future",
          },
          assets: [
            null,
            { assetId: "", quantity: 1 },
            { assetId: "monitor", quantity: 3, priority: "future" },
            { assetId: "monitor", quantity: -1, priority: "bogus" },
          ],
          services: [
            null,
            { serviceId: "", quantity: 1 },
            { id: "legacy-s", serviceId: "ct-scan", quantity: 2 },
            { serviceId: "ct-scan", quantity: 3 },
            { serviceId: "zero-qty", quantity: 0 },
            { serviceId: "default-qty" },
          ],
        },
        {
          id: "r2",
          templateId: "ccu-bay",
          name: "CCU",
          floorId: "floor-ground",
          areaSqm: 20,
          serviceDepartmentCode: "CCU",
        },
      ],
    };

    const migrated = migrateBuildingPlan(legacy, 2);
    expect(migrated?.floors[0]).toMatchObject({
      name: "Ground floor",
      kind: "ground",
      grossAreaSqm: 50,
    });
    const burn = migrated?.rooms.find((room) => room.id === "r1");
    expect(burn).toMatchObject({
      serviceDepartmentCode: undefined,
      bedCount: 0,
      studentSeats: 0,
      oxygenTankVolumeL: 0,
      bathroomType: undefined,
      accessibleBathroom: undefined,
      accessible: undefined,
      staffingDepartmentId: undefined,
      categoryPriorities: { device: "critical" },
      assets: [
        { id: "asset-0-2", assetId: "monitor", quantity: 3, priority: "future" },
        { id: "asset-0-3", assetId: "monitor", quantity: 0 },
      ],
      services: [
        { id: "legacy-s", serviceId: "ct-scan" },
        { id: "service-0-5", serviceId: "default-qty" },
      ],
    });
    expect(migrated?.rooms.find((room) => room.id === "r2")?.serviceDepartmentCode).toBe(
      "ICU",
    );

    const current = migrateBuildingPlan(legacy, STORAGE_VERSION);
    expect(
      current?.rooms.find((room) => room.id === "r2")?.serviceDepartmentCode,
    ).toBe("CCU");
    expect(
      current?.rooms.find((room) => room.id === "r1")?.serviceDepartmentCode,
    ).toBe("ICU");
  });

  it("normalizes legacy non-room percentages and repairs version 7 areas", () => {
    const legacy = {
      name: "Legacy non-room",
      floors: [
        {
          id: "floor-ground",
          name: "Ground",
          level: 0,
          kind: "ground",
          nonRoomAreas: [
            { id: "l1", label: "Corridors", percentOfGross: 10 },
            { id: "l2", label: "MEP", areaSqm: 40 },
            { label: "", percentOfGross: 25 },
          ],
        },
        {
          id: "floor-1",
          name: "Level 1",
          level: 1,
          kind: "upper",
          nonRoomAreas: [{ id: "l3", label: "Circulation", percentOfGross: 5 }],
        },
      ],
      rooms: [
        {
          id: "r1",
          templateId: "room-a",
          name: "Room 1",
          floorId: "floor-ground",
          areaSqm: 60,
          assets: [],
          services: [],
        },
        {
          id: "r2",
          templateId: "room-a",
          name: "Room 2",
          floorId: "floor-1",
          areaSqm: 20,
          assets: [],
          services: [],
        },
      ],
    };

    const migrated = migrateBuildingPlan(legacy, 12);
    expect(migrated?.floors[0]?.grossAreaSqm).toBe(60);
    expect(migrated?.floors[0]?.nonRoomAreas).toEqual([
      { id: "l1", label: "Corridors", areaSqm: 6 },
      { id: "l2", label: "MEP", areaSqm: 40 },
      { id: "nonroom-2", label: "Non-room area", areaSqm: 15 },
    ]);
    expect(migrated?.floors[1]?.nonRoomAreas[0]?.areaSqm).toBe(1);

    const legacySeeded = {
      ...legacy,
      floors: [
        {
          ...legacy.floors[0],
          grossAreaSqm: 60,
          nonRoomAreas: [{ id: "l1", label: "Corridors", areaSqm: 30 }],
        },
      ],
    };
    expect(migrateBuildingPlan(legacySeeded, 7)?.floors[0]?.grossAreaSqm).toBe(
      90,
    );
    expect(migrateBuildingPlan(legacySeeded, 8)?.floors[0]?.grossAreaSqm).toBe(
      60,
    );

    const noBasis = migrateBuildingPlan(
      {
        name: "No basis",
        floors: [
          {
            id: "f",
            level: 0,
            kind: "ground",
            nonRoomAreas: [
              { id: "l", label: "Corridors", percentOfGross: 10 },
            ],
          },
        ],
        rooms: [],
      },
      STORAGE_VERSION,
    );
    expect(noBasis?.floors[0]?.nonRoomAreas[0]).toEqual({
      id: "l",
      label: "Corridors",
      areaSqm: 0,
      legacyPercentOfGross: 10,
    });
  });

  it("converts legacy allowed building area into an allowed floor count", () => {
    const legacy = {
      name: "Site",
      floors: [],
      rooms: [],
      site: {
        landAreaSqm: 10_000,
        footprintPercent: 20,
        allowedBuildingAreaSqm: 6000,
        futureExtensionPercent: 150,
        accessibleParkingSpaces: 3.8,
        externalOxygenTank: { volumeL: 6000, areaSqm: 30 },
      },
    };

    expect(migrateBuildingPlan(legacy, 13)?.site).toEqual({
      landAreaSqm: 10_000,
      footprintPercent: 20,
      allowedFloorCount: 3,
      futureExtensionPercent: 100,
      accessibleParkingSpaces: 3,
      externalOxygenTank: { volumeL: 6000, areaSqm: 30 },
    });

    expect(
      migrateBuildingPlan(
        { ...legacy, site: { ...legacy.site, allowedFloorCount: 4.9 } },
        14,
      )?.site.allowedFloorCount,
    ).toBe(4);

    const emptyTank = migrateBuildingPlan(
      {
        ...legacy,
        site: { ...legacy.site, externalOxygenTank: { volumeL: 0, areaSqm: 0 } },
      },
      13,
    );
    expect(emptyTank?.site.externalOxygenTank).toBeUndefined();
  });

  it("normalizes staffing, university and action flow defaults", () => {
    const legacy = {
      name: "State",
      floors: [],
      rooms: [],
      staffing: {
        includedDepartmentIds: ["dept-a", "dept-a", "", 42, "dept-b"],
        lineStaffCounts: {
          "line-a": 2.9,
          "line-b": -1,
          "line-c": "3",
          "line-d": 20_000,
          "line-e": Number.NaN,
        },
      },
      university: {
        selectedProgramIds: ["program-a", "program-a", "", 2, "program-b"],
      },
      actionFlow: {
        nodes: [
          { id: "n1", kind: "process", text: "Process", x: -10, y: 9999 },
          { id: "bad", kind: "unknown", text: "Bad", x: 0, y: 0 },
        ],
        edges: [{ id: "e1", from: "n1", to: "missing" }],
      },
    };

    const migrated = migrateBuildingPlan(legacy, STORAGE_VERSION);
    expect(migrated?.staffing).toEqual({
      includedDepartmentIds: ["dept-a", "dept-b"],
      lineStaffCounts: { "line-a": 2, "line-d": 10_000 },
    });
    expect(migrated?.university?.selectedProgramIds).toEqual([
      "program-a",
      "program-b",
    ]);
    expect(migrated?.actionFlow.nodes).toHaveLength(2);
    expect(migrated?.actionFlow.nodes[0]).toMatchObject({ id: "n1" });
    expect(migrated?.actionFlow.nodes[0]?.x).toBeGreaterThanOrEqual(0);
    expect(migrated?.actionFlow.nodes[1]).toMatchObject({
      id: "bad",
      kind: "process",
    });
    expect(migrated?.actionFlow.edges).toEqual([]);

    const empty = migrateBuildingPlan(
      { name: "Empty", floors: [], rooms: [] },
      STORAGE_VERSION,
    );
    expect(empty?.staffing).toEqual({
      includedDepartmentIds: [],
      lineStaffCounts: {},
    });
    expect(empty?.university).toEqual({ selectedProgramIds: [] });
    expect(empty?.site.allowedFloorCount).toBe(0);
    expect(empty?.actionFlow.nodes.length).toBeGreaterThan(0);
  });

  it("infers floor kinds and names when missing", () => {
    const migrated = migrateBuildingPlan(
      {
        name: "Floors",
        floors: [
          { id: "b1", level: -2, nonRoomAreas: [] },
          { id: "g", level: 0, nonRoomAreas: [] },
          { id: "u1", level: 3, nonRoomAreas: [] },
          {
            id: "p",
            level: -1,
            kind: "parking",
            parkingSpaces: 12,
            nonRoomAreas: [],
          },
        ],
        rooms: [],
      },
      STORAGE_VERSION,
    );

    expect(
      migrated?.floors.map((floor) => ({
        id: floor.id,
        name: floor.name,
        kind: floor.kind,
        parkingSpaces: floor.parkingSpaces,
      })),
    ).toEqual([
      {
        id: "b1",
        name: "Basement 2",
        kind: "basement",
        parkingSpaces: undefined,
      },
      {
        id: "g",
        name: "Ground floor",
        kind: "ground",
        parkingSpaces: undefined,
      },
      { id: "u1", name: "Level 3", kind: "upper", parkingSpaces: undefined },
      { id: "p", name: "Basement 1", kind: "parking", parkingSpaces: 12 },
    ]);
  });
});
