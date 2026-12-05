import { EMPTY_SITE_PLAN } from "@/lib/planner/site";
import type {
  BuildingPlan,
  Floor,
  FloorPatch,
  NonRoomAreaLine,
  NonRoomAreaLinePatch,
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
    countsTowardGfa: true,
    nonRoomAreas: [],
  },
  {
    id: "floor-1",
    name: "Level 1",
    level: 1,
    kind: "upper",
    grossAreaSqm: 0,
    countsTowardGfa: true,
    nonRoomAreas: [],
  },
  {
    id: "floor-2",
    name: "Level 2",
    level: 2,
    kind: "upper",
    grossAreaSqm: 0,
    countsTowardGfa: true,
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
  };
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
      type: "setServiceDepartment";
      roomId: string;
      departmentCode?: string;
    }
  | {
      type: "addService";
      roomId: string;
      serviceId: string;
      placedServiceId: string;
    }
  | {
      type: "addServices";
      roomId: string;
      services: Array<{
        serviceId: string;
        quantity: number;
        placedServiceId: string;
      }>;
    }
  | {
      type: "changeServiceQuantity";
      roomId: string;
      placedServiceId: string;
      delta: number;
    }
  | { type: "removeService"; roomId: string; placedServiceId: string }
  | { type: "reset"; name?: string };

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

    case "addService":
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }

          const services = [...(room.services ?? [])];
          const existing = services.find(
            (service) => service.serviceId === action.serviceId,
          );
          if (existing) {
            return {
              ...room,
              services: services.map((service) =>
                service.id === existing.id
                  ? { ...service, quantity: service.quantity + 1 }
                  : service,
              ),
            };
          }

          return {
            ...room,
            services: [
              ...services,
              {
                id: action.placedServiceId,
                serviceId: action.serviceId,
                quantity: 1,
              },
            ],
          };
        }),
      };

    case "addServices":
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }

          const services = [...(room.services ?? [])];
          for (const item of action.services) {
            const existing = services.find(
              (service) => service.serviceId === item.serviceId,
            );
            if (existing) {
              existing.quantity += item.quantity;
            } else {
              services.push({
                id: item.placedServiceId,
                serviceId: item.serviceId,
                quantity: item.quantity,
              });
            }
          }

          return { ...room, services };
        }),
      };

    case "changeServiceQuantity":
      return {
        ...state,
        rooms: state.rooms.map((room) => {
          if (room.id !== action.roomId) {
            return room;
          }

          return {
            ...room,
            services: (room.services ?? [])
              .map((service) =>
                service.id === action.placedServiceId
                  ? {
                      ...service,
                      quantity: Math.max(0, service.quantity + action.delta),
                    }
                  : service,
              )
              .filter((service) => service.quantity > 0),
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

    case "reset":
      return createEmptyBuilding(action.name);
  }
}
