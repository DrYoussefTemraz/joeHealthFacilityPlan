"use client";

import { useEffect, useReducer, useState } from "react";

import { createId } from "@/lib/id";
import type { RecommendedAssetView } from "@/lib/planner";
import type {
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
import { readStoredBuilding, writeStoredBuilding } from "../state/building-storage";

type UseBuildingPlanOptions = {
  storageKey: string;
  defaultBuildingName: string;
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
  addRoom: (floorId: string, template: RoomTemplate) => void;
  renameRoom: (roomId: string, name: string) => void;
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
  setServiceDepartment: (roomId: string, departmentCode?: string) => void;
  addService: (roomId: string, serviceId: string) => void;
  changeServiceQuantity: (
    roomId: string,
    placedServiceId: string,
    delta: number,
  ) => void;
  removeService: (roomId: string, placedServiceId: string) => void;
  replaceBuilding: (building: BuildingPlan) => void;
  resetBuilding: () => void;
  announce: (message: string) => void;
};

export function useBuildingPlan({
  storageKey,
  defaultBuildingName,
}: UseBuildingPlanOptions): {
  building: BuildingPlan;
  hydrated: boolean;
  status: string;
  actions: BuildingPlanActions;
} {
  const [{ building, hydrated }, dispatch] = useReducer(
    plannerReducer,
    defaultBuildingName,
    (name) => ({
      building: createEmptyBuilding(name),
      hydrated: false,
    }),
  );
  const [status, setStatus] = useState("");

  useEffect(() => {
    dispatch({
      type: "hydrate",
      building: readStoredBuilding(storageKey),
    });
  }, [storageKey]);

  useEffect(() => {
    if (hydrated) {
      writeStoredBuilding(storageKey, building);
    }
  }, [building, hydrated, storageKey]);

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
      countsTowardGfa: true,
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
        percentOfGross: 0,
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

  function addRoom(floorId: string, template: RoomTemplate) {
    const floor = building.floors.find((candidate) => candidate.id === floorId);
    if (!floor) {
      return;
    }

    const existingCount = building.rooms.filter(
      (room) => room.templateId === template.id,
    ).length;
    const name =
      existingCount === 0
        ? template.name
        : `${template.name} ${existingCount + 1}`;

    dispatch({
      type: "addRoom",
      room: {
        id: createId("room"),
        templateId: template.id,
        name,
        floorId,
        areaSqm: template.defaultAreaSqm,
        assets: [],
        services: [],
        serviceDepartmentCode: template.defaultServiceDepartmentCode,
      },
    });
    setStatus(`Added ${name} to ${floor.name}.`);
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
    setServiceDepartment: (roomId, departmentCode) =>
      dispatch({
        type: "setServiceDepartment",
        roomId,
        departmentCode,
      }),
    addService: (roomId, serviceId) =>
      dispatch({
        type: "addService",
        roomId,
        serviceId,
        placedServiceId: createId("service"),
      }),
    changeServiceQuantity: (roomId, placedServiceId, delta) =>
      dispatch({
        type: "changeServiceQuantity",
        roomId,
        placedServiceId,
        delta,
      }),
    removeService: (roomId, placedServiceId) =>
      dispatch({ type: "removeService", roomId, placedServiceId }),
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
