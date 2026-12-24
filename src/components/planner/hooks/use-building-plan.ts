"use client";

import { useReducer, useState } from "react";

import { createId } from "@/lib/id";
import {
  ACTION_NODE_KIND_DEFAULT_TEXT,
  ACTION_NODE_KIND_LABELS,
  nextActionNodePosition,
  tidyActionFlow,
  type RecommendedAssetView,
} from "@/lib/planner";
import type {
  ActionFlowNodeKind,
  AssetCategory,
  AssetPriority,
  BathroomType,
  BuildingPlan,
  Floor,
  FloorKind,
  FloorPatch,
  NonRoomAreaLinePatch,
  RoomTemplate,
  SitePlan,
} from "@/lib/types";

import {
  buildingReducer,
  createEmptyBuilding,
  type BuildingAction,
} from "../state/building-reducer";

type UseBuildingPlanOptions = {
  defaultBuildingName: string;
  /** Server-loaded database plan; null means start a new unsaved building. */
  initialBuilding?: BuildingPlan | null;
};

type PlannerState = {
  building: BuildingPlan;
  hydrated: boolean;
};

type PlannerAction = BuildingAction | { type: "hydrate"; building: BuildingPlan | null };

function plannerReducer(
  state: PlannerState,
  action: PlannerAction,
): PlannerState {
  if (action.type === "hydrate") {
    return {
      building: action.building ?? state.building,
      hydrated: true,
    };
  }

  return { ...state, building: buildingReducer(state.building, action) };
}

export type BuildingPlanActions = {
  renameBuilding: (name: string) => void;
  updateSite: (patch: Partial<SitePlan>) => void;
  addFloor: (kind: FloorKind) => void;
  updateFloor: (floorId: string, patch: FloorPatch) => void;
  addNonRoomArea: (floorId: string, label?: string) => void;
  updateNonRoomArea: (
    floorId: string,
    lineId: string,
    patch: NonRoomAreaLinePatch,
  ) => void;
  removeNonRoomArea: (floorId: string, lineId: string) => void;
  removeFloor: (floorId: string) => void;
  addRoom: (
    floorId: string,
    template: RoomTemplate,
    options?: { oxygenTankVolumeL?: number },
  ) => string | null;
  renameRoom: (roomId: string, name: string) => void;
  updateRoomArea: (roomId: string, areaSqm: number) => void;
  setOxygenTankVolume: (roomId: string, volumeL: number) => void;
  setRoomBedCount: (roomId: string, bedCount: number) => void;
  setRoomBedClass: (roomId: string, bedClassId?: string) => void;
  resetRoomBeds: (roomId: string) => void;
  setRoomStudentSeats: (roomId: string, studentSeats: number) => void;
  resetRoomStudentSeats: (roomId: string) => void;
  setRoomBathroomType: (roomId: string, bathroomType?: BathroomType) => void;
  setRoomAccessibleBathroom: (
    roomId: string,
    accessibleBathroom?: boolean,
  ) => void;
  setRoomAccessible: (roomId: string, accessible?: boolean) => void;
  toggleUniversityProgram: (programId: string) => void;
  removeRoom: (roomId: string) => void;
  addAsset: (roomId: string, assetId: string) => void;
  addRecommended: (
    roomId: string,
    recommended: RecommendedAssetView[],
  ) => void;
  addRecommendedItem: (
    roomId: string,
    assetId: string,
    quantity: number,
  ) => void;
  changeAssetQuantity: (
    roomId: string,
    placedAssetId: string,
    delta: number,
  ) => void;
  removeAsset: (roomId: string, placedAssetId: string) => void;
  setAssetPriority: (
    roomId: string,
    placedAssetId: string,
    priority: AssetPriority,
  ) => void;
  resetAssetPriority: (roomId: string, placedAssetId: string) => void;
  setCategoryPriority: (
    roomId: string,
    category: AssetCategory,
    priority: AssetPriority,
  ) => void;
  applyCategoryPriorityToAll: (
    roomId: string,
    category: AssetCategory,
    priority: AssetPriority,
    placedAssetIds: string[],
  ) => void;
  setServiceDepartment: (roomId: string, departmentCode?: string) => void;
  setStaffingDepartment: (roomId: string, departmentId?: string) => void;
  includeStaffingDepartment: (departmentId: string) => void;
  removeStaffingDepartment: (departmentId: string, lineIds?: string[]) => void;
  setStaffingLineCount: (lineId: string, staffCount: number) => void;
  resetStaffingLine: (lineId: string) => void;
  resetStaffingDepartment: (departmentId: string, lineIds: string[]) => void;
  resetStaffing: () => void;
  addService: (roomId: string, serviceId: string) => void;
  removeService: (roomId: string, placedServiceId: string) => void;
  addActionNode: (kind: ActionFlowNodeKind, text?: string) => void;
  setActionNodeText: (nodeId: string, text: string) => void;
  setActionNodeKind: (nodeId: string, kind: ActionFlowNodeKind) => void;
  moveActionNode: (nodeId: string, x: number, y: number) => void;
  removeActionNode: (nodeId: string) => void;
  addActionEdge: (from: string, to: string) => void;
  setActionEdgeLabel: (edgeId: string, label: string) => void;
  removeActionEdge: (edgeId: string) => void;
  resetActionFlow: () => void;
  insertActionHint: (hint: { title: string }) => void;
  tidyActionFlow: () => void;
  replaceBuilding: (building: BuildingPlan) => void;
  resetBuilding: () => void;
  announce: (message: string) => void;
};

export function useBuildingPlan({
  defaultBuildingName,
  initialBuilding,
}: UseBuildingPlanOptions): {
  building: BuildingPlan;
  hydrated: boolean;
  status: string;
  actions: BuildingPlanActions;
} {
  const [{ building, hydrated }, dispatch] = useReducer(
    plannerReducer,
    undefined,
    () => ({
      building: initialBuilding ?? createEmptyBuilding(defaultBuildingName),
      hydrated: true,
    }),
  );
  const [status, setStatus] = useState("");

  function addFloor(kind: FloorKind) {
    const levels = building.floors.map((floor) => floor.level);
    const minLevel = levels.length > 0 ? Math.min(...levels) : 0;
    const maxLevel = levels.length > 0 ? Math.max(...levels) : -1;

    if (
      kind === "ground" &&
      building.floors.some((floor) => floor.level === 0)
    ) {
      setStatus("A ground floor already exists.");
      return;
    }

    let level = 0;
    let name = "Ground floor";

    switch (kind) {
      case "ground":
        level = 0;
        name = "Ground floor";
        break;
      case "basement":
        level = Math.min(minLevel, 0) - 1;
        name = `Basement ${Math.abs(level)}`;
        break;
      case "parking":
        level = Math.min(minLevel, 0) - 1;
        name = `Parking ${Math.abs(level)}`;
        break;
      case "upper":
        level = Math.max(maxLevel, 0) + 1;
        name = `Level ${level}`;
        break;
    }

    const floor: Floor = {
      id: createId("floor"),
      name,
      level,
      kind,
      grossAreaSqm: 0,
      nonRoomAreas: [],
    };
    dispatch({ type: "addFloor", floor });
    setStatus(`Added ${floor.name}.`);
  }

  function addNonRoomArea(floorId: string, label = "Custom non-room area") {
    const floor = building.floors.find((candidate) => candidate.id === floorId);
    if (!floor) {
      return;
    }

    const name = label.trim() || "Non-room area";
    dispatch({
      type: "addNonRoomArea",
      floorId,
      line: {
        id: createId("nonroom"),
        label: name,
        areaSqm: 0,
      },
    });
    setStatus(`Added ${name} to ${floor.name}.`);
  }

  function removeFloor(floorId: string) {
    if (building.floors.length <= 1) {
      setStatus("Keep at least one floor in the building.");
      return;
    }
    dispatch({ type: "removeFloor", floorId });
    setStatus("Removed the empty floor.");
  }

  function addRoom(
    floorId: string,
    template: RoomTemplate,
    options?: { oxygenTankVolumeL?: number },
  ): string | null {
    const floor = building.floors.find((candidate) => candidate.id === floorId);
    if (!floor) {
      return null;
    }

    const existingCount = building.rooms.filter(
      (room) => room.templateId === template.id,
    ).length;
    const name =
      existingCount === 0
        ? template.name
        : `${template.name} ${existingCount + 1}`;
    const roomId = createId("room");

    dispatch({
      type: "addRoom",
      room: {
        id: roomId,
        templateId: template.id,
        name,
        floorId,
        areaSqm: template.defaultAreaSqm,
        assets: [],
        services: [],
        serviceDepartmentCode: template.defaultServiceDepartmentCode,
        oxygenTankVolumeL: options?.oxygenTankVolumeL,
      },
    });
    setStatus(`Added ${name} to ${floor.name}.`);
    return roomId;
  }

  function addRecommended(
    roomId: string,
    recommended: RecommendedAssetView[],
  ) {
    const room = building.rooms.find((candidate) => candidate.id === roomId);
    if (!room) {
      return;
    }

    if (recommended.length === 0) {
      setStatus("This room has no recommended setup.");
      return;
    }

    const placedAssetIds = new Set(
      room.assets.map((asset) => asset.assetId),
    );
    const missing = recommended.filter(
      (item) => !placedAssetIds.has(item.asset.id),
    );

    if (missing.length === 0) {
      setStatus(`The recommended setup is already in ${room.name}.`);
      return;
    }

    dispatch({
      type: "addAssets",
      roomId,
      assets: missing.map((item) => ({
        assetId: item.asset.id,
        quantity: item.quantity,
        placedAssetId: createId("asset"),
      })),
    });
    setStatus(`Added the recommended setup to ${room.name}.`);
  }

  function addActionNode(kind: ActionFlowNodeKind, text?: string) {
    const flow = building.actionFlow ?? { nodes: [], edges: [] };
    dispatch({
      type: "addActionNode",
      node: {
        id: createId("action-node"),
        kind,
        text: text ?? ACTION_NODE_KIND_DEFAULT_TEXT[kind],
        ...nextActionNodePosition(flow.nodes, kind),
      },
    });
    setStatus(
      `Added ${ACTION_NODE_KIND_LABELS[kind].toLowerCase()} to the plan of action.`,
    );
  }

  function insertActionHint(hint: { title: string }) {
    addActionNode("process", hint.title);
    setStatus(`Added the suggested step “${hint.title}”.`);
  }

  const actions: BuildingPlanActions = {
    renameBuilding: (name) => dispatch({ type: "rename", name }),
    updateSite: (patch) => dispatch({ type: "updateSite", patch }),
    addFloor,
    updateFloor: (floorId, patch) =>
      dispatch({ type: "updateFloor", floorId, patch }),
    addNonRoomArea,
    updateNonRoomArea: (floorId, lineId, patch) =>
      dispatch({ type: "updateNonRoomArea", floorId, lineId, patch }),
    removeNonRoomArea: (floorId, lineId) =>
      dispatch({ type: "removeNonRoomArea", floorId, lineId }),
    removeFloor,
    addRoom,
    renameRoom: (roomId, name) =>
      dispatch({ type: "renameRoom", roomId, name }),
    updateRoomArea: (roomId, areaSqm) =>
      dispatch({ type: "updateRoomArea", roomId, areaSqm }),
    setOxygenTankVolume: (roomId, volumeL) =>
      dispatch({ type: "setOxygenTankVolume", roomId, volumeL }),
    setRoomBedCount: (roomId, bedCount) =>
      dispatch({ type: "setRoomBedCount", roomId, bedCount }),
    setRoomBedClass: (roomId, bedClassId) =>
      dispatch({ type: "setRoomBedClass", roomId, bedClassId }),
    resetRoomBeds: (roomId) => {
      dispatch({ type: "resetRoomBeds", roomId });
      setStatus("Room bed count and class reset to the template defaults.");
    },
    setRoomStudentSeats: (roomId, studentSeats) =>
      dispatch({ type: "setRoomStudentSeats", roomId, studentSeats }),
    resetRoomStudentSeats: (roomId) => {
      dispatch({ type: "resetRoomStudentSeats", roomId });
      setStatus("Student seats reset to the template default.");
    },
    setRoomBathroomType: (roomId, bathroomType) =>
      dispatch({ type: "setRoomBathroomType", roomId, bathroomType }),
    setRoomAccessibleBathroom: (roomId, accessibleBathroom) =>
      dispatch({ type: "setRoomAccessibleBathroom", roomId, accessibleBathroom }),
    setRoomAccessible: (roomId, accessible) =>
      dispatch({ type: "setRoomAccessible", roomId, accessible }),
    toggleUniversityProgram: (programId) => {
      dispatch({ type: "toggleUniversityProgram", programId });
    },
    removeRoom: (roomId) => {
      const room = building.rooms.find((candidate) => candidate.id === roomId);
      dispatch({ type: "removeRoom", roomId });
      if (room) {
        setStatus(`Removed ${room.name}.`);
      }
    },
    addAsset: (roomId, assetId) =>
      dispatch({
        type: "addAsset",
        roomId,
        assetId,
        placedAssetId: createId("asset"),
      }),
    addRecommended,
    addRecommendedItem: (roomId, assetId, quantity) =>
      dispatch({
        type: "addAssets",
        roomId,
        assets: [{ assetId, quantity, placedAssetId: createId("asset") }],
      }),
    changeAssetQuantity: (roomId, placedAssetId, delta) =>
      dispatch({
        type: "changeQuantity",
        roomId,
        placedAssetId,
        delta,
      }),
    removeAsset: (roomId, placedAssetId) =>
      dispatch({ type: "removeAsset", roomId, placedAssetId }),
    setAssetPriority: (roomId, placedAssetId, priority) => {
      dispatch({
        type: "setAssetPriority",
        roomId,
        placedAssetId,
        priority,
      });
      setStatus("Updated the item setup priority.");
    },
    resetAssetPriority: (roomId, placedAssetId) => {
      dispatch({ type: "resetAssetPriority", roomId, placedAssetId });
      setStatus("Item now follows its category priority.");
    },
    setCategoryPriority: (roomId, category, priority) => {
      dispatch({
        type: "setCategoryPriority",
        roomId,
        category,
        priority,
      });
      setStatus("Updated the category setup priority.");
    },
    applyCategoryPriorityToAll: (
      roomId,
      category,
      priority,
      placedAssetIds,
    ) => {
      dispatch({
        type: "applyCategoryPriorityToAll",
        roomId,
        category,
        priority,
        placedAssetIds,
      });
      setStatus("Applied the category priority to every item in the group.");
    },
    setServiceDepartment: (roomId, departmentCode) =>
      dispatch({
        type: "setServiceDepartment",
        roomId,
        departmentCode,
      }),
    setStaffingDepartment: (roomId, departmentId) =>
      dispatch({
        type: "setStaffingDepartment",
        roomId,
        departmentId,
      }),
    includeStaffingDepartment: (departmentId) =>
      dispatch({ type: "includeStaffingDepartment", departmentId }),
    removeStaffingDepartment: (departmentId, lineIds) =>
      dispatch({
        type: "removeStaffingDepartment",
        departmentId,
        lineIds,
      }),
    setStaffingLineCount: (lineId, staffCount) =>
      dispatch({ type: "setStaffingLineCount", lineId, staffCount }),
    resetStaffingLine: (lineId) =>
      dispatch({ type: "resetStaffingLine", lineId }),
    resetStaffingDepartment: (departmentId, lineIds) =>
      dispatch({ type: "resetStaffingDepartment", departmentId, lineIds }),
    resetStaffing: () => {
      dispatch({ type: "resetStaffing" });
      setStatus("Staffing overrides reset to the admin baseline.");
    },
    addService: (roomId, serviceId) =>
      dispatch({
        type: "addService",
        roomId,
        serviceId,
        placedServiceId: createId("service"),
      }),
    removeService: (roomId, placedServiceId) =>
      dispatch({ type: "removeService", roomId, placedServiceId }),
    addActionNode,
    setActionNodeText: (nodeId, text) =>
      dispatch({ type: "setActionNodeText", nodeId, text }),
    setActionNodeKind: (nodeId, kind) => {
      dispatch({ type: "setActionNodeKind", nodeId, kind });
      setStatus(`Changed the shape to ${ACTION_NODE_KIND_LABELS[kind].toLowerCase()}.`);
    },
    moveActionNode: (nodeId, x, y) =>
      dispatch({ type: "moveActionNode", nodeId, x, y }),
    removeActionNode: (nodeId) => {
      dispatch({ type: "removeActionNode", nodeId });
      setStatus("Removed the shape and its arrows.");
    },
    addActionEdge: (from, to) => {
      if (from === to) {
        setStatus("Connect two different shapes.");
        return;
      }
      if (
        (building.actionFlow?.edges ?? []).some(
          (edge) => edge.from === from && edge.to === to,
        )
      ) {
        setStatus("That arrow already exists.");
        return;
      }
      dispatch({
        type: "addActionEdge",
        edge: { id: createId("action-edge"), from, to },
      });
      setStatus("Added an arrow.");
    },
    setActionEdgeLabel: (edgeId, label) =>
      dispatch({ type: "setActionEdgeLabel", edgeId, label }),
    removeActionEdge: (edgeId) => {
      dispatch({ type: "removeActionEdge", edgeId });
      setStatus("Removed the arrow.");
    },
    resetActionFlow: () => {
      dispatch({ type: "resetActionFlow" });
      setStatus("Plan of action reset to a single start shape.");
    },
    insertActionHint,
    tidyActionFlow: () => {
      dispatch({
        type: "setActionFlow",
        flow: tidyActionFlow(building.actionFlow),
      });
      setStatus("Arranged the plan of action into a tidy grid.");
    },
    replaceBuilding: (nextBuilding) =>
      dispatch({ type: "replace", building: nextBuilding }),
    resetBuilding: () => {
      dispatch({ type: "reset", name: defaultBuildingName });
      setStatus("Building reset.");
    },
    announce: setStatus,
  };

  return { building, hydrated, status, actions };
}
