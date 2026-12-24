import { describe, expect, it } from "vitest";

import {
  buildingReducer,
  createEmptyBuilding,
  EMPTY_BUILDING_NAME,
} from "@/components/planner/state/building-reducer";

import {
  makeBuildingPlan,
  makeFloor,
  makeRoom,
} from "../../../../tests/factories/planner";

describe("buildingReducer core plan actions", () => {
  it("creates a deterministic empty building and resets it", () => {
    const empty = createEmptyBuilding("Clinic");
    expect(empty.name).toBe("Clinic");
    expect(empty.floors.map((floor) => floor.id)).toEqual([
      "floor-ground",
      "floor-1",
      "floor-2",
    ]);
    expect(empty.staffing).toEqual({
      includedDepartmentIds: [],
      lineStaffCounts: {},
    });
    expect(empty.actionFlow.nodes[0]?.id).toBe("action-start");
    expect(createEmptyBuilding().name).toBe(EMPTY_BUILDING_NAME);

    const reset = buildingReducer(makeBuildingPlan({ name: "Old" }), {
      type: "reset",
      name: "Fresh",
    });
    expect(reset.name).toBe("Fresh");
    expect(reset.rooms).toEqual([]);
  });

  it("replaces and renames the plan and updates site patches", () => {
    const initial = makeBuildingPlan();
    const replacement = makeBuildingPlan({ name: "Replacement" });
    expect(
      buildingReducer(initial, { type: "replace", building: replacement }),
    ).toBe(replacement);
    expect(
      buildingReducer(initial, { type: "rename", name: "Renamed" }).name,
    ).toBe("Renamed");

    const site = buildingReducer(initial, {
      type: "updateSite",
      patch: {
        landAreaSqm: 5000,
        allowedFloorCount: 3,
        externalOxygenTank: { volumeL: 6000, areaSqm: 30 },
      },
    }).site;
    expect(site).toMatchObject({
      landAreaSqm: 5000,
      allowedFloorCount: 3,
      externalOxygenTank: { volumeL: 6000, areaSqm: 30 },
      footprintPercent: 0,
    });
  });

  it("manages floors and refuses to remove a floor with rooms", () => {
    const initial = makeBuildingPlan({
      floors: [makeFloor()],
      rooms: [makeRoom({ floorId: "floor-ground" })],
    });
    const withUpper = buildingReducer(initial, {
      type: "addFloor",
      floor: makeFloor({
        id: "floor-1",
        name: "Level 1",
        level: 1,
        kind: "upper",
      }),
    });
    expect(withUpper.floors).toHaveLength(2);

    const updated = buildingReducer(withUpper, {
      type: "updateFloor",
      floorId: "floor-1",
      patch: { name: "Renamed floor", kind: "parking", parkingSpaces: 40 },
    });
    expect(updated.floors[1]).toMatchObject({
      name: "Renamed floor",
      kind: "parking",
      parkingSpaces: 40,
    });

    expect(
      buildingReducer(updated, { type: "removeFloor", floorId: "floor-ground" }),
    ).toBe(updated);
    expect(
      buildingReducer(updated, { type: "removeFloor", floorId: "floor-1" })
        .floors,
    ).toHaveLength(1);
  });

  it("adds, updates and removes non-room area lines", () => {
    const initial = makeBuildingPlan({
      floors: [makeFloor({ id: "floor-ground" })],
    });
    const added = buildingReducer(initial, {
      type: "addNonRoomArea",
      floorId: "floor-ground",
      line: { id: "line-1", label: "Corridors", areaSqm: 120 },
    });
    expect(added.floors[0]?.nonRoomAreas).toEqual([
      { id: "line-1", label: "Corridors", areaSqm: 120 },
    ]);

    const updated = buildingReducer(added, {
      type: "updateNonRoomArea",
      floorId: "floor-ground",
      lineId: "line-1",
      patch: { areaSqm: 150, label: "Circulation" },
    });
    expect(updated.floors[0]?.nonRoomAreas[0]).toEqual({
      id: "line-1",
      label: "Circulation",
      areaSqm: 150,
    });

    const removed = buildingReducer(updated, {
      type: "removeNonRoomArea",
      floorId: "floor-ground",
      lineId: "line-1",
    });
    expect(removed.floors[0]?.nonRoomAreas).toEqual([]);
  });
});

describe("buildingReducer room settings", () => {
  it("adds, renames, resizes and removes rooms", () => {
    const added = buildingReducer(makeBuildingPlan({ rooms: [] }), {
      type: "addRoom",
      room: makeRoom({ id: "room-1", name: "Ward" }),
    });
    const renamed = buildingReducer(added, {
      type: "renameRoom",
      roomId: "room-1",
      name: "Ward A",
    });
    expect(renamed.rooms[0]?.name).toBe("Ward A");

    const resized = buildingReducer(renamed, {
      type: "updateRoomArea",
      roomId: "room-1",
      areaSqm: -10,
    });
    expect(resized.rooms[0]?.areaSqm).toBe(0);
    expect(
      buildingReducer(resized, { type: "removeRoom", roomId: "room-1" }).rooms,
    ).toEqual([]);
  });

  it("sets, floors and resets bed counts and classes while preserving zero", () => {
    const initial = makeBuildingPlan({
      rooms: [makeRoom({ id: "room-1" })],
    });
    const counted = buildingReducer(initial, {
      type: "setRoomBedCount",
      roomId: "room-1",
      bedCount: 2.9,
    });
    expect(counted.rooms[0]?.bedCount).toBe(2);

    const zeroed = buildingReducer(counted, {
      type: "setRoomBedCount",
      roomId: "room-1",
      bedCount: 0,
    });
    expect(zeroed.rooms[0]?.bedCount).toBe(0);

    const negative = buildingReducer(zeroed, {
      type: "setRoomBedCount",
      roomId: "room-1",
      bedCount: -4,
    });
    expect(negative.rooms[0]?.bedCount).toBe(0);

    const classed = buildingReducer(negative, {
      type: "setRoomBedClass",
      roomId: "room-1",
      bedClassId: "icu",
    });
    expect(classed.rooms[0]?.bedClassId).toBe("icu");
    const cleared = buildingReducer(classed, {
      type: "setRoomBedClass",
      roomId: "room-1",
      bedClassId: undefined,
    });
    expect(cleared.rooms[0]?.bedClassId).toBeUndefined();

    const reset = buildingReducer(cleared, {
      type: "resetRoomBeds",
      roomId: "room-1",
    });
    expect(reset.rooms[0]).not.toHaveProperty("bedCount");
    expect(reset.rooms[0]).not.toHaveProperty("bedClassId");
  });

  it("sets and resets student seats, oxygen volume and accessibility", () => {
    const initial = makeBuildingPlan({ rooms: [makeRoom({ id: "room-1" })] });
    const withSeats = buildingReducer(initial, {
      type: "setRoomStudentSeats",
      roomId: "room-1",
      studentSeats: 45.8,
    });
    expect(withSeats.rooms[0]?.studentSeats).toBe(45);
    const zeroSeats = buildingReducer(withSeats, {
      type: "setRoomStudentSeats",
      roomId: "room-1",
      studentSeats: -1,
    });
    expect(zeroSeats.rooms[0]?.studentSeats).toBe(0);
    const resetSeats = buildingReducer(zeroSeats, {
      type: "resetRoomStudentSeats",
      roomId: "room-1",
    });
    expect(resetSeats.rooms[0]).not.toHaveProperty("studentSeats");

    const withVolume = buildingReducer(resetSeats, {
      type: "setOxygenTankVolume",
      roomId: "room-1",
      volumeL: 5000,
    });
    expect(withVolume.rooms[0]?.oxygenTankVolumeL).toBe(5000);
    expect(
      buildingReducer(withVolume, {
        type: "setOxygenTankVolume",
        roomId: "room-1",
        volumeL: -5,
      }).rooms[0]?.oxygenTankVolumeL,
    ).toBe(0);

    let state = buildingReducer(withVolume, {
      type: "setRoomBathroomType",
      roomId: "room-1",
      bathroomType: "accessible-ensuite",
    });
    state = buildingReducer(state, {
      type: "setRoomAccessibleBathroom",
      roomId: "room-1",
      accessibleBathroom: true,
    });
    state = buildingReducer(state, {
      type: "setRoomAccessible",
      roomId: "room-1",
      accessible: false,
    });
    expect(state.rooms[0]).toMatchObject({
      bathroomType: "accessible-ensuite",
      accessibleBathroom: true,
      accessible: false,
    });

    state = buildingReducer(state, {
      type: "setRoomBathroomType",
      roomId: "room-1",
      bathroomType: undefined,
    });
    state = buildingReducer(state, {
      type: "setRoomAccessibleBathroom",
      roomId: "room-1",
      accessibleBathroom: undefined,
    });
    state = buildingReducer(state, {
      type: "setRoomAccessible",
      roomId: "room-1",
      accessible: undefined,
    });
    expect(state.rooms[0]).not.toHaveProperty("bathroomType");
    expect(state.rooms[0]).not.toHaveProperty("accessibleBathroom");
    expect(state.rooms[0]).not.toHaveProperty("accessible");
  });

  it("toggles selected university programmes", () => {
    const initial = makeBuildingPlan({
      university: { selectedProgramIds: ["program-a"] },
    });
    const added = buildingReducer(initial, {
      type: "toggleUniversityProgram",
      programId: "program-b",
    });
    expect(added.university?.selectedProgramIds).toEqual([
      "program-a",
      "program-b",
    ]);
    expect(
      buildingReducer(added, {
        type: "toggleUniversityProgram",
        programId: "program-a",
      }).university?.selectedProgramIds,
    ).toEqual(["program-b"]);
  });
});

describe("buildingReducer assets and services", () => {
  const roomPlan = () =>
    makeBuildingPlan({
      rooms: [
        makeRoom({
          id: "room-1",
          assets: [
            { id: "p1", assetId: "monitor", quantity: 2 },
            { id: "p2", assetId: "bed", quantity: 1, priority: "future" },
          ],
          services: [{ id: "s1", serviceId: "ct-scan" }],
        }),
      ],
    });

  it("adds assets once, merges batches and increments duplicates", () => {
    const initial = makeBuildingPlan({ rooms: [makeRoom({ id: "room-1" })] });
    const added = buildingReducer(initial, {
      type: "addAsset",
      roomId: "room-1",
      assetId: "monitor",
      placedAssetId: "p1",
    });
    expect(added.rooms[0]?.assets).toEqual([
      { id: "p1", assetId: "monitor", quantity: 1 },
    ]);
    expect(
      buildingReducer(added, {
        type: "addAsset",
        roomId: "room-1",
        assetId: "monitor",
        placedAssetId: "p2",
      }).rooms[0]?.assets,
    ).toEqual([{ id: "p1", assetId: "monitor", quantity: 2 }]);

    const batched = buildingReducer(added, {
      type: "addAssets",
      roomId: "room-1",
      assets: [
        { assetId: "monitor", quantity: 2, placedAssetId: "p3" },
        { assetId: "bed", quantity: 1, placedAssetId: "p4" },
      ],
    });
    expect(batched.rooms[0]?.assets).toEqual([
      { id: "p1", assetId: "monitor", quantity: 3 },
      { id: "p4", assetId: "bed", quantity: 1 },
    ]);
  });

  it("changes quantities, drops zero lines and removes assets", () => {
    const decreased = buildingReducer(roomPlan(), {
      type: "changeQuantity",
      roomId: "room-1",
      placedAssetId: "p2",
      delta: -1,
    });
    expect(decreased.rooms[0]?.assets.map((asset) => asset.id)).toEqual([
      "p1",
    ]);
    const clamped = buildingReducer(roomPlan(), {
      type: "changeQuantity",
      roomId: "room-1",
      placedAssetId: "p1",
      delta: -10,
    });
    expect(clamped.rooms[0]?.assets.map((asset) => asset.id)).toEqual(["p2"]);
    expect(
      buildingReducer(roomPlan(), {
        type: "removeAsset",
        roomId: "room-1",
        placedAssetId: "p2",
      }).rooms[0]?.assets,
    ).toEqual([{ id: "p1", assetId: "monitor", quantity: 2 }]);
  });

  it("sets and resets item and category priorities", () => {
    const prioritized = buildingReducer(roomPlan(), {
      type: "setAssetPriority",
      roomId: "room-1",
      placedAssetId: "p1",
      priority: "critical",
    });
    expect(prioritized.rooms[0]?.assets[0]?.priority).toBe("critical");
    const reset = buildingReducer(prioritized, {
      type: "resetAssetPriority",
      roomId: "room-1",
      placedAssetId: "p1",
    });
    expect(reset.rooms[0]?.assets[0]).not.toHaveProperty("priority");
    const category = buildingReducer(reset, {
      type: "setCategoryPriority",
      roomId: "room-1",
      category: "device",
      priority: "essential",
    });
    expect(category.rooms[0]?.categoryPriorities).toEqual({
      device: "essential",
    });
    const applied = buildingReducer(category, {
      type: "applyCategoryPriorityToAll",
      roomId: "room-1",
      category: "equipment",
      priority: "supporting",
      placedAssetIds: ["p2"],
    });
    expect(applied.rooms[0]?.categoryPriorities).toEqual({
      device: "essential",
      equipment: "supporting",
    });
    expect(
      applied.rooms[0]?.assets.find((asset) => asset.id === "p2"),
    ).not.toHaveProperty("priority");
  });

  it("sets and clears service departments and adds/removes unique services", () => {
    const assigned = buildingReducer(roomPlan(), {
      type: "setServiceDepartment",
      roomId: "room-1",
      departmentCode: "ICU",
    });
    expect(assigned.rooms[0]?.serviceDepartmentCode).toBe("ICU");
    expect(
      buildingReducer(assigned, {
        type: "setServiceDepartment",
        roomId: "room-1",
        departmentCode: undefined,
      }).rooms[0]?.serviceDepartmentCode,
    ).toBeUndefined();

    const room = makeBuildingPlan({
      rooms: [makeRoom({ id: "room-1", services: [] })],
    });
    const added = buildingReducer(room, {
      type: "addService",
      roomId: "room-1",
      serviceId: "ct-scan",
      placedServiceId: "s1",
    });
    expect(added.rooms[0]?.services).toEqual([
      { id: "s1", serviceId: "ct-scan" },
    ]);
    expect(
      buildingReducer(added, {
        type: "addService",
        roomId: "room-1",
        serviceId: "ct-scan",
        placedServiceId: "s2",
      }),
    ).toEqual(added);
    expect(
      buildingReducer(added, {
        type: "removeService",
        roomId: "room-1",
        placedServiceId: "s1",
      }).rooms[0]?.services,
    ).toEqual([]);
  });
});

describe("buildingReducer staffing actions", () => {
  it("assigns and clears room staffing department overrides", () => {
    const initial = makeBuildingPlan({ rooms: [makeRoom({ id: "room-1" })] });
    const assigned = buildingReducer(initial, {
      type: "setStaffingDepartment",
      roomId: "room-1",
      departmentId: "dept-icu",
    });
    expect(assigned.rooms[0]?.staffingDepartmentId).toBe("dept-icu");
    expect(
      buildingReducer(assigned, {
        type: "setStaffingDepartment",
        roomId: "room-1",
        departmentId: undefined,
      }).rooms[0],
    ).not.toHaveProperty("staffingDepartmentId");
  });

  it("includes, removes and resets staffing departments and overrides", () => {
    const included = buildingReducer(makeBuildingPlan(), {
      type: "includeStaffingDepartment",
      departmentId: "dept-support",
    });
    expect(included.staffing.includedDepartmentIds).toEqual(["dept-support"]);
    expect(
      buildingReducer(included, {
        type: "includeStaffingDepartment",
        departmentId: "dept-support",
      }),
    ).toBe(included);

    const set = buildingReducer(included, {
      type: "setStaffingLineCount",
      lineId: "line-1",
      staffCount: 4.9,
    });
    expect(set.staffing.lineStaffCounts).toEqual({ "line-1": 4 });
    expect(
      buildingReducer(set, {
        type: "setStaffingLineCount",
        lineId: "line-1",
        staffCount: 99_999,
      }).staffing.lineStaffCounts["line-1"],
    ).toBe(10_000);
    expect(
      buildingReducer(set, {
        type: "setStaffingLineCount",
        lineId: "line-1",
        staffCount: Number.NaN,
      }).staffing.lineStaffCounts["line-1"],
    ).toBe(0);

    const two = buildingReducer(set, {
      type: "setStaffingLineCount",
      lineId: "line-2",
      staffCount: 2,
    });
    expect(
      buildingReducer(two, { type: "resetStaffingLine", lineId: "line-1" })
        .staffing.lineStaffCounts,
    ).toEqual({ "line-2": 2 });
    expect(
      buildingReducer(two, {
        type: "resetStaffingDepartment",
        departmentId: "dept-icu",
        lineIds: ["line-1"],
      }).staffing.lineStaffCounts,
    ).toEqual({ "line-2": 2 });
    expect(
      buildingReducer(two, {
        type: "removeStaffingDepartment",
        departmentId: "dept-support",
        lineIds: ["line-1"],
      }).staffing,
    ).toEqual({ includedDepartmentIds: [], lineStaffCounts: { "line-2": 2 } });

    expect(
      buildingReducer(two, { type: "resetStaffing" }).staffing,
    ).toEqual({ includedDepartmentIds: [], lineStaffCounts: {} });
  });
});

describe("buildingReducer action flow", () => {
  const base = makeBuildingPlan({
    actionFlow: {
      nodes: [
        { id: "n1", kind: "start-end", text: "Start", x: 32, y: 32 },
        { id: "n2", kind: "process", text: "Step", x: 300, y: 32 },
      ],
      edges: [{ id: "e1", from: "n1", to: "n2", label: "Go" }],
    },
  });

  it("adds, edits, moves and removes nodes and connected edges", () => {
    const added = buildingReducer(base, {
      type: "addActionNode",
      node: { id: "n3", kind: "note", text: "Note", x: 32, y: 200 },
    });
    expect(added.actionFlow.nodes).toHaveLength(3);

    const renamed = buildingReducer(added, {
      type: "setActionNodeText",
      nodeId: "n2",
      text: "x".repeat(400),
    });
    expect(
      renamed.actionFlow.nodes.find((node) => node.id === "n2")?.text,
    ).toHaveLength(280);

    const resized = buildingReducer(renamed, {
      type: "setActionNodeKind",
      nodeId: "n2",
      kind: "decision",
    });
    expect(
      resized.actionFlow.nodes.find((node) => node.id === "n2"),
    ).toMatchObject({ kind: "decision", x: 300, y: 32 });

    const moved = buildingReducer(resized, {
      type: "moveActionNode",
      nodeId: "n2",
      x: 500,
      y: 400,
    });
    expect(
      moved.actionFlow.nodes.find((node) => node.id === "n2"),
    ).toMatchObject({ x: 500, y: 400 });

    const removed = buildingReducer(moved, {
      type: "removeActionNode",
      nodeId: "n2",
    });
    expect(removed.actionFlow.nodes.map((node) => node.id)).toEqual([
      "n1",
      "n3",
    ]);
    expect(removed.actionFlow.edges).toEqual([]);
  });

  it("rejects invalid/duplicate edges and labels or removes valid edges", () => {
    expect(
      buildingReducer(base, {
        type: "addActionEdge",
        edge: { id: "e-bad", from: "n1", to: "n1" },
      }),
    ).toBe(base);
    expect(
      buildingReducer(base, {
        type: "addActionEdge",
        edge: { id: "e-bad", from: "n1", to: "missing" },
      }),
    ).toBe(base);
    expect(
      buildingReducer(base, {
        type: "addActionEdge",
        edge: { id: "e-dup", from: "n1", to: "n2" },
      }),
    ).toBe(base);

    const labelled = buildingReducer(base, {
      type: "setActionEdgeLabel",
      edgeId: "e1",
      label: "y".repeat(100),
    });
    expect(labelled.actionFlow.edges[0]?.label).toHaveLength(40);
    const unlabelled = buildingReducer(labelled, {
      type: "setActionEdgeLabel",
      edgeId: "e1",
      label: "",
    });
    expect(unlabelled.actionFlow.edges[0]).not.toHaveProperty("label");
    expect(
      buildingReducer(unlabelled, {
        type: "removeActionEdge",
        edgeId: "e1",
      }).actionFlow.edges,
    ).toEqual([]);
  });

  it("resets and replaces the flow", () => {
    expect(
      buildingReducer(base, { type: "resetActionFlow" }).actionFlow.nodes.map(
        (node) => node.id,
      ),
    ).toEqual(["action-start"]);
    const flow = { nodes: [], edges: [] };
    expect(
      buildingReducer(base, { type: "setActionFlow", flow }).actionFlow,
    ).toBe(flow);
  });
});
