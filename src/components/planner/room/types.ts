import type {
  AssetCategory,
  AssetTemplate,
  PlacedAsset,
  ServiceTemplate,
} from "@/lib/types";
import type { RecommendedAssetView } from "@/lib/planner";

export type PlannerOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type RoomAssetRow = {
  placed: PlacedAsset;
  asset: AssetTemplate;
};

export type RoomAssetGroup = {
  category: AssetCategory;
  rows: RoomAssetRow[];
  quantity: number;
  costCents: number;
};

export type RoomAssetView = {
  rows: RoomAssetRow[];
  groups: RoomAssetGroup[];
  compatibleAssets: AssetTemplate[];
  placedAssetIds: ReadonlySet<string>;
  recommended: RecommendedAssetView[];
  quantity: number;
  costCents: number;
};

export type RoomServiceRow = {
  placedServiceId: string;
  quantity: number;
  service: ServiceTemplate;
};

export type RoomServiceView = {
  rows: RoomServiceRow[];
  placedServiceIds: ReadonlySet<string>;
  departmentOptions: PlannerOption[];
  compatibleServices: ServiceTemplate[];
  units: number;
  chargeEgp: number;
};

export type RoomView = {
  asset: RoomAssetView;
  service: RoomServiceView;
};
