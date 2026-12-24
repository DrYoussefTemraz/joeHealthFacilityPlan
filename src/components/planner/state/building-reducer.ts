import { EMPTY_SITE_PLAN } from "@/lib/planner/site";
import {
  clampActionNodePosition,
  createEmptyActionFlow,
} from "@/lib/planner/action-flow";
import type {
  ActionFlow,
  ActionFlowEdge,
  ActionFlowNode,
  ActionFlowNodeKind,
  AssetCategory,
  AssetPriority,
  BathroomType,
  BuildingPlan,
  Floor,
  FloorPatch,
  NonRoomAreaLine,
  NonRoomAreaLinePatch,
  PlanStaffing,
  PlacedRoom,
  SitePlan,
} from "@/lib/types";

export const EMPTY_BUILDING_NAME = "New virtual hospital";

/** Static ids keep the first server render deterministic. */
const DEFAULT_FLOORS: Floor[] = [
  {
    id: "floor-ground",
    name: "Ground floor",
    level: 0,
    kind: "ground",
    grossAreaSqm: 0,
    nonRoomAreas: [],
  },
  {
    id: "floor-1",
    name: "Level 1",
    level: 1,
    kind: "upper",
    grossAreaSqm: 0,
    nonRoomAreas: [],
  },
  {
    id: "floor-2",
    name: "Level 2",
    level: 2,
    kind: "upper",
    grossAreaSqm: 0,
    nonRoomAreas: [],
  },
];

export function createEmptyBuilding(
  name: string = EMPTY_BUILDING_NAME,
): BuildingPlan {
  return {
    name,
    site: { ...EMPTY_SITE_PLAN },
    floors: DEFAULT_FLOORS.map((floor) => ({ ...floor })),
    rooms: [],
    staffing: { includedDepartmentIds: [], lineStaffCounts: {} },
    university: { selectedProgramIds: [] },
    actionFlow: createEmptyActionFlow(),
  };
}

function omitStaffingOverrides(
  staffing: PlanStaffing,
  lineIds: string[],
): PlanStaffing {
  if (lineIds.length === 0) {
    return staffing;
  }

  const lineStaffCounts = { ...staffing.lineStaffCounts };
  for (const lineId of lineIds) {
    delete lineStaffCounts[lineId];
  }

  return { ...staffing, lineStaffCounts };
}

export type BuildingAction =
  | { type: "replace"; building: BuildingPlan }
  | { type: "rename"; name: string }
  | { type: "updateSite"; patch: Partial<SitePlan> }
  | { type: "addFloor"; floor: Floor }
  | { type: "updateFloor"; floorId: string; patch: FloorPatch }
  | { type: "addNonRoomArea"; floorId: string; line: NonRoomAreaLine }
  | {
      type: "updateNonRoomArea";
      floorId: string;
      lineId: string;
      patch: NonRoomAreaLinePatch;
    }
  | { type: "removeNonRoomArea"; floorId: string; lineId: string }
  | { type: "removeFloor"; floorId: string }
  | { type: "addRoom"; room: PlacedRoom }
  | { type: "renameRoom"; roomId: string; name: string }
  | { type: "updateRoomArea"; roomId: string; areaSqm: number }
  | {
      type: "setOxygenTankVolume";
      roomId: string;
      volumeL: number;
    }
  | { type: "setRoomBedCount"; roomId: string; bedCount: number }
  | { type: "setRoomBedClass"; roomId: string; bedClassId?: string }
  | { type: "resetRoomBeds"; roomId: string }
  | { type: "setRoomStudentSeats"; roomId: string; studentSeats: number }
  | { type: "resetRoomStudentSeats"; roomId: string }
  | {
      type: "setRoomBathroomType";
      roomId: string;
      bathroomType?: BathroomType;
    }
  | {
      type: "setRoomAccessibleBathroom";
      roomId: string;
      accessibleBathroom?: boolean;
    }
  | { type: "setRoomAccessible"; roomId: string; accessible?: boolean }
  | { type: "toggleUniversityProgram"; programId: string }
  | { type: "removeRoom"; roomId: string }
  | {
      type: "addAsset";
      roomId: string;
      assetId: string;
      placedAssetId: string;
    }
  | {
      type: "addAssets";
      roomId: string;
      assets: Array<{
        assetId: string;
        quantity: number;
        placedAssetId: string;
      }>;
    }
  | {
      type: "changeQuantity";
      roomId: string;
      placedAssetId: string;
      delta: number;
    }
  | { type: "removeAsset"; roomId: string; placedAssetId: string }
  | {
      type: "setAssetPriority";
      roomId: string;
      placedAssetId: string;
      priority: AssetPriority;
    }
  | { type: "resetAssetPriority"; roomId: string; placedAssetId: string }
  | {
      type: "setCategoryPriority";
      roomId: string;
      category: AssetCategory;
      priority: AssetPriority;
    }
  | {
      type: "applyCategoryPriorityToAll";
      roomId: string;
      category: AssetCategory;
      priority: AssetPriority;
      placedAssetIds: string[];
    }
  | {
      type: "setServiceDepartment";
      roomId: string;
      departmentCode?: string;
    }
  | {
      type: "setStaffingDepartment";
      roomId: string;
      departmentId?: string;
    }
  | {
      type: "includeStaffingDepartment";
      departmentId: string;
    }
  | {
      type: "removeStaffingDepartment";
      departmentId: string;
      lineIds?: string[];
    }
  | {
      type: "setStaffingLineCount";
      lineId: string;
      staffCount: number;
    }
  | { type: "resetStaffingLine"; lineId: string }
  | {
      type: "resetStaffingDepartment";
      departmentId: string;
      lineIds: string[];
    }
  | { type: "resetStaffing" }
  | {
      type: "addService";
      roomId: string;
      serviceId: string;
      placedServiceId: string;
    }
  | { type: "removeService"; roomId: string; placedServiceId: string }
  | { type: "addActionNode"; node: ActionFlowNode }
  | { type: "setActionNodeText"; nodeId: string; text: string }
  | {
      type: "setActionNodeKind";
      nodeId: string;
      kind: ActionFlowNodeKind;
    }
  | { type: "moveActionNode"; nodeId: string; x: number; y: number }
  | { type: "removeActionNode"; nodeId: string }
  | { type: "addActionEdge"; edge: ActionFlowEdge }
  | { type: "setActionEdgeLabel"; edgeId: string; label: string }
  | { type: "removeActionEdge"; edgeId: string }
  | { type: "resetActionFlow" }
  | { type: "setActionFlow"; flow: ActionFlow }
  | { type: "reset"; name?: string };

function currentActionFlow(state: BuildingPlan) {
  return state.actionFlow ?? { nodes: [], edges: [] };
}

export function buildingReducer(
  state: BuildingPlan,
  action: BuildingAction,
): BuildingPlan {
  switch (action.type) {
    case "replace":
      return action.building;

    case "rename":
      return { ...state, name: action.name };

    case "updateSite":
      return { ...state, site: { ...state.site, ...action.patch } };

    case "addFloor":
      return { ...state, floors: [...state.floors, action.floor] };

    case "updateFloor":
      return {
        ...state,
        floors: state.floors.map((floor) =>
          floor.id === action.floorId
            ? { ...floor, ...action.patch }
            : floor,
        ),
      };

    case "addNonRoomArea":
      return {
        ...state,
        floors: state.floors.map((floor) =>
          floor.id === action.floorId
            ? {
                ...floor,
                nonRoomAreas: [...(floor.nonRoomAreas ?? []), action.line],
              }
            : floor,
        ),
      };

    case "updateNonRoomArea":
      return {
        ...state,
        floors: state.floors.map((floor) =>
          floor.id === action.floorId
            ? {
                ...floor,
                nonRoomAreas: (floor.nonRoomAreas ?? []).map((line) =>
                  line.id === action.lineId
                    ? { ...line, ...action.patch }
                    : line,
                ),
              }
            : floor,
        ),
      };

    case "removeNonRoomArea":
      return {
        ...state,
        floors: state.floors.map((floor) =>
          floor.id === action.floorId
            ? {
                ...floor,
                nonRoomAreas: (floor.nonRoomAreas ?? []).filter(
                  (line) => line.id !== action.lineId,
                ),
              }
            : floor,
        ),
      };

    case "removeFloor": {
      const hasRooms = state.rooms.some(
        (room) => room.floorId === action.floorId,
      );
      if (hasRooms) {
        return state;
      }
      return {
        ...state,
        floors: state.floors.filter((floor) => floor.id !== action.floorId),
      };
    }

    case "addRoom":
      return { ...state, rooms: [...state.rooms, action.room] };

    case "renameRoom":
      return {
        ...state,
        rooms: state.rooms.map((room) =>
          room.id === action.roomId ? { ...room, name: action.name } : room,
        ),
      };

    case "updateRoomArea":
      return {
        ...state,
        rooms: state.rooms.map((room) =>
          room.id === action.roomId
            ? { ...room, areaSqm: Math.max(0, action.areaSqm) }
            : room,
        ),
      };

    case "setOxygenTankVolume":
      return {
        ...state,
        rooms: state.rooms.map((room) =>
          room.id === action.roomId
            ? {
                ...room,
                oxygenTankVolumeL: Math.max(0, action.volumeL),
              }
            : room,
        ),
      };

    case "setRoomBedCount":
      return {
        ...state,
        rooms: state.rooms.map((room) =>
          room.id === action.roomId
            ? {
                ...room,
                bedCount: Math.max(0, Math.floor(action.bedCount)),
              }
            : room,
        ),
      };

    case "setRoomBedClass":
      return {
        ...state,
        rooms: state.rooms.map((room) =>
          room.id === action.roomId
            ? { ...room, bedClassId: action.bedClassId }
            : room,
        ),
      };

    case "resetRoomBeds":
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }
          const nextRoom = { ...room };
          delete nextRoom.bedCount;
          delete nextRoom.bedClassId;
          return nextRoom;
        }),
      };

    case "setRoomStudentSeats":
      return {
        ...state,
        rooms: state.rooms.map((room) =>
          room.id === action.roomId
            ? {
                ...room,
                studentSeats: Math.max(0, Math.floor(action.studentSeats)),
              }
            : room,
        ),
      };

    case "resetRoomStudentSeats":
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }
          const nextRoom = { ...room };
          delete nextRoom.studentSeats;
          return nextRoom;
        }),
      };

    case "setRoomBathroomType":
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }
          if (!action.bathroomType) {
            const nextRoom = { ...room };
            delete nextRoom.bathroomType;
            return nextRoom;
          }
          return { ...room, bathroomType: action.bathroomType };
        }),
      };

    case "setRoomAccessibleBathroom":
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }
          if (action.accessibleBathroom === undefined) {
            const nextRoom = { ...room };
            delete nextRoom.accessibleBathroom;
            return nextRoom;
          }
          return { ...room, accessibleBathroom: action.accessibleBathroom };
        }),
      };

    case "setRoomAccessible":
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }
          if (action.accessible === undefined) {
            const nextRoom = { ...room };
            delete nextRoom.accessible;
            return nextRoom;
          }
          return { ...room, accessible: action.accessible };
        }),
      };

    case "toggleUniversityProgram": {
      const current = state.university?.selectedProgramIds ?? [];
      const selectedProgramIds = current.includes(action.programId)
        ? current.filter((programId) => programId !== action.programId)
        : [...current, action.programId];
      return {
        ...state,
        university: { selectedProgramIds },
      };
    }

    case "removeRoom":
      return {
        ...state,
        rooms: state.rooms.filter((room) => room.id !== action.roomId),
      };

    case "addAsset":
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }

          const existing = room.assets.find(
            (asset) => asset.assetId === action.assetId,
          );
          if (existing) {
            return {
              ...room,
              assets: room.assets.map((asset) =>
                asset.id === existing.id
                  ? { ...asset, quantity: asset.quantity + 1 }
                  : asset,
              ),
            };
          }

          return {
            ...room,
            assets: [
              ...room.assets,
              {
                id: action.placedAssetId,
                assetId: action.assetId,
                quantity: 1,
              },
            ],
          };
        }),
      };

    case "addAssets":
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }

          const assets = [...room.assets];
          for (const item of action.assets) {
            const existing = assets.find(
              (asset) => asset.assetId === item.assetId,
            );
            if (existing) {
              existing.quantity += item.quantity;
            } else {
              assets.push({
                id: item.placedAssetId,
                assetId: item.assetId,
                quantity: item.quantity,
              });
            }
          }

          return { ...room, assets };
        }),
      };

    case "changeQuantity":
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }

          return {
            ...room,
            assets: room.assets
              .map((asset) =>
                asset.id === action.placedAssetId
                  ? {
                      ...asset,
                      quantity: Math.max(0, asset.quantity + action.delta),
                    }
                  : asset,
              )
              .filter((asset) => asset.quantity > 0),
          };
        }),
      };

    case "removeAsset":
      return {
        ...state,
        rooms: state.rooms.map((room) =>
          room.id === action.roomId
            ? {
                ...room,
                assets: room.assets.filter(
                  (asset) => asset.id !== action.placedAssetId,
                ),
              }
            : room,
        ),
      };

    case "setAssetPriority":
      return {
        ...state,
        rooms: state.rooms.map((room) =>
          room.id === action.roomId
            ? {
                ...room,
                assets: room.assets.map((asset) =>
                  asset.id === action.placedAssetId
                    ? { ...asset, priority: action.priority }
                    : asset,
                ),
              }
            : room,
        ),
      };

    case "resetAssetPriority":
      return {
        ...state,
        rooms: state.rooms.map((room) =>
          room.id === action.roomId
            ? {
                ...room,
                assets: room.assets.map((asset) => {
                  if (asset.id !== action.placedAssetId) {
                    return asset;
                  }
                  const next = { ...asset };
                  delete next.priority;
                  return next;
                }),
              }
            : room,
        ),
      };

    case "setCategoryPriority":
      return {
        ...state,
        rooms: state.rooms.map((room) =>
          room.id === action.roomId
            ? {
                ...room,
                categoryPriorities: {
                  ...room.categoryPriorities,
                  [action.category]: action.priority,
                },
              }
            : room,
        ),
      };

    case "applyCategoryPriorityToAll": {
      const placedAssetIds = new Set(action.placedAssetIds);
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }

          return {
            ...room,
            categoryPriorities: {
              ...room.categoryPriorities,
              [action.category]: action.priority,
            },
            assets: room.assets.map((asset) => {
              if (!placedAssetIds.has(asset.id)) {
                return asset;
              }
              const next = { ...asset };
              delete next.priority;
              return next;
            }),
          };
        }),
      };
    }

    case "setServiceDepartment":
      return {
        ...state,
        rooms: state.rooms.map((room) =>
          room.id === action.roomId
            ? {
                ...room,
                serviceDepartmentCode: action.departmentCode || undefined,
              }
            : room,
        ),
      };

    case "setStaffingDepartment":
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }

          if (!action.departmentId) {
            const next = { ...room };
            delete next.staffingDepartmentId;
            return next;
          }

          return { ...room, staffingDepartmentId: action.departmentId };
        }),
      };

    case "includeStaffingDepartment":
      if (
        state.staffing.includedDepartmentIds.includes(action.departmentId)
      ) {
        return state;
      }
      return {
        ...state,
        staffing: {
          ...state.staffing,
          includedDepartmentIds: [
            ...state.staffing.includedDepartmentIds,
            action.departmentId,
          ],
        },
      };

    case "removeStaffingDepartment":
      return {
        ...state,
        staffing: omitStaffingOverrides(
          {
            ...state.staffing,
            includedDepartmentIds:
              state.staffing.includedDepartmentIds.filter(
                (departmentId) => departmentId !== action.departmentId,
              ),
          },
          action.lineIds ?? [],
        ),
      };

    case "setStaffingLineCount": {
      const staffCount = Number.isFinite(action.staffCount)
        ? Math.max(0, Math.min(10_000, Math.floor(action.staffCount)))
        : 0;

      return {
        ...state,
        staffing: {
          ...state.staffing,
          lineStaffCounts: {
            ...state.staffing.lineStaffCounts,
            [action.lineId]: staffCount,
          },
        },
      };
    }

    case "resetStaffingLine":
      return {
        ...state,
        staffing: omitStaffingOverrides(state.staffing, [action.lineId]),
      };

    case "resetStaffingDepartment":
      return {
        ...state,
        staffing: omitStaffingOverrides(state.staffing, action.lineIds),
      };

    case "resetStaffing":
      return {
        ...state,
        staffing: { includedDepartmentIds: [], lineStaffCounts: {} },
      };

    case "addService":
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }

          const services = room.services ?? [];
          if (
            services.some(
              (service) => service.serviceId === action.serviceId,
            )
          ) {
            return room;
          }

          return {
            ...room,
            services: [
              ...services,
              {
                id: action.placedServiceId,
                serviceId: action.serviceId,
              },
            ],
          };
        }),
      };

    case "removeService":
      return {
        ...state,
        rooms: state.rooms.map((room) =>
          room.id === action.roomId
            ? {
                ...room,
                services: (room.services ?? []).filter(
                  (service) => service.id !== action.placedServiceId,
                ),
              }
            : room,
        ),
      };

    case "addActionNode": {
      const flow = currentActionFlow(state);
      return {
        ...state,
        actionFlow: {
          ...flow,
          nodes: [...flow.nodes, action.node],
        },
      };
    }

    case "setActionNodeText": {
      const flow = currentActionFlow(state);
      return {
        ...state,
        actionFlow: {
          ...flow,
          nodes: flow.nodes.map((node) =>
            node.id === action.nodeId
              ? { ...node, text: action.text.slice(0, 280) }
              : node,
          ),
        },
      };
    }

    case "setActionNodeKind": {
      const flow = currentActionFlow(state);
      return {
        ...state,
        actionFlow: {
          ...flow,
          nodes: flow.nodes.map((node) => {
            if (node.id !== action.nodeId || node.kind === action.kind) {
              return node;
            }
            const position = clampActionNodePosition(
              action.kind,
              node.x,
              node.y,
            );
            return { ...node, kind: action.kind, ...position };
          }),
        },
      };
    }

    case "moveActionNode": {
      const flow = currentActionFlow(state);
      return {
        ...state,
        actionFlow: {
          ...flow,
          nodes: flow.nodes.map((node) =>
            node.id === action.nodeId
              ? { ...node, x: action.x, y: action.y }
              : node,
          ),
        },
      };
    }

    case "removeActionNode": {
      const flow = currentActionFlow(state);
      return {
        ...state,
        actionFlow: {
          nodes: flow.nodes.filter((node) => node.id !== action.nodeId),
          edges: flow.edges.filter(
            (edge) =>
              edge.from !== action.nodeId && edge.to !== action.nodeId,
          ),
        },
      };
    }

    case "addActionEdge": {
      const flow = currentActionFlow(state);
      if (
        action.edge.from === action.edge.to ||
        !flow.nodes.some((node) => node.id === action.edge.from) ||
        !flow.nodes.some((node) => node.id === action.edge.to) ||
        flow.edges.some(
          (edge) =>
            edge.from === action.edge.from &&
            edge.to === action.edge.to,
        )
      ) {
        return state;
      }
      return {
        ...state,
        actionFlow: {
          ...flow,
          edges: [...flow.edges, action.edge],
        },
      };
    }

    case "setActionEdgeLabel": {
      const flow = currentActionFlow(state);
      const label = action.label.slice(0, 40);
      return {
        ...state,
        actionFlow: {
          ...flow,
          edges: flow.edges.map((edge) => {
            if (edge.id !== action.edgeId) {
              return edge;
            }
            const next = { ...edge };
            if (label.length > 0) {
              next.label = label;
            } else {
              delete next.label;
            }
            return next;
          }),
        },
      };
    }

    case "removeActionEdge": {
      const flow = currentActionFlow(state);
      return {
        ...state,
        actionFlow: {
          ...flow,
          edges: flow.edges.filter((edge) => edge.id !== action.edgeId),
        },
      };
    }

    case "resetActionFlow":
      return { ...state, actionFlow: createEmptyActionFlow() };

    case "setActionFlow":
      return { ...state, actionFlow: action.flow };

    case "reset":
      return createEmptyBuilding(action.name);
  }
}
