import {
  assetCategoryLabels,
  assetInstallationLabels,
  facilityStatusLabels,
  facilityTypeLabels,
  medicalUtilityLabels,
  plannerVerticalLabels,
  PROJECT_PHASE_ORDER,
  projectCategoryLabels,
  projectPhaseLabels,
  roomCategoryLabels,
  zoneConditionLabels,
} from "@/components/labels";
import {
  getAssetCategoryOrder,
  getRoomCategoryOrder,
  MEDICAL_UTILITY_ORDER,
} from "@/lib/planner/catalog";
import type {
  AssetCategory,
  AssetInstallation,
  FacilityStatus,
  FacilityType,
  MedicalUtility,
  PlannerVertical,
  ProjectCategory,
  ProjectPhase,
  RoomCategory,
  ZoneCondition,
} from "@/lib/types";

import type { AdminOption } from "./types";

function toOptions<T extends string>(
  values: readonly T[],
  labels: Record<T, string>,
): AdminOption[] {
  return values.map((value) => ({ value, label: labels[value] }));
}

function objectKeys<T extends string>(record: Record<T, string>): T[] {
  return Object.keys(record) as T[];
}

export const facilityTypeOptions = toOptions<FacilityType>(
  objectKeys(facilityTypeLabels),
  facilityTypeLabels,
);

export const facilityStatusOptions = toOptions<FacilityStatus>(
  objectKeys(facilityStatusLabels),
  facilityStatusLabels,
);

export const zoneConditionOptions = toOptions<ZoneCondition>(
  objectKeys(zoneConditionLabels),
  zoneConditionLabels,
);

export const projectCategoryOptions = toOptions<ProjectCategory>(
  objectKeys(projectCategoryLabels),
  projectCategoryLabels,
);

export const projectPhaseOptions = toOptions<ProjectPhase>(
  PROJECT_PHASE_ORDER,
  projectPhaseLabels,
);

export const plannerVerticalOptions = toOptions<PlannerVertical>(
  ["healthcare", "hospitality"],
  plannerVerticalLabels,
);

export const assetInstallationOptions = toOptions<AssetInstallation>(
  objectKeys(assetInstallationLabels),
  assetInstallationLabels,
);

export const medicalUtilityOptions = toOptions<MedicalUtility>(
  MEDICAL_UTILITY_ORDER,
  medicalUtilityLabels,
);

const healthcareAssetCategories = getAssetCategoryOrder("healthcare");
const hospitalityAssetCategories = getAssetCategoryOrder("hospitality");
const allAssetCategories = Array.from(
  new Set([...healthcareAssetCategories, ...hospitalityAssetCategories]),
) as AssetCategory[];

export const assetCategoryOptions = toOptions<AssetCategory>(
  allAssetCategories,
  assetCategoryLabels,
);

const healthcareRoomCategories = getRoomCategoryOrder("healthcare");
const hospitalityRoomCategories = getRoomCategoryOrder("hospitality");
const allRoomCategories = Array.from(
  new Set([...healthcareRoomCategories, ...hospitalityRoomCategories]),
) as RoomCategory[];

export const roomCategoryOptions = toOptions<RoomCategory>(
  allRoomCategories,
  roomCategoryLabels,
);

export function getAssetCategoryOptionsForVertical(
  vertical: string,
): AdminOption[] {
  const order =
    vertical === "hospitality"
      ? hospitalityAssetCategories
      : healthcareAssetCategories;
  return toOptions<AssetCategory>(order, assetCategoryLabels);
}

export function getRoomCategoryOptionsForVertical(
  vertical: string,
): AdminOption[] {
  const order =
    vertical === "hospitality"
      ? hospitalityRoomCategories
      : healthcareRoomCategories;
  return toOptions<RoomCategory>(order, roomCategoryLabels);
}

export const priceConfidenceLabels: Record<string, string> = {
  low: "Low (expert estimate)",
  medium: "Medium",
  high: "High",
};

export const priceConfidenceOptions: AdminOption[] = Object.entries(
  priceConfidenceLabels,
).map(([value, label]) => ({ value, label }));

export const ihfgMatchTypeLabels: Record<string, string> = {
  exact: "Exact RDS match",
  nearest: "Nearest RDS match",
  unmapped: "Not mapped",
};

export const ihfgMatchTypeOptions: AdminOption[] = Object.entries(
  ihfgMatchTypeLabels,
).map(([value, label]) => ({ value, label }));

export const areaConfidenceLabels: Record<string, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const areaConfidenceOptions: AdminOption[] = Object.entries(
  areaConfidenceLabels,
).map(([value, label]) => ({ value, label }));

export const reviewRequestStatusLabels: Record<string, string> = {
  new: "New",
  "in-review": "In review",
  closed: "Closed",
};

export const reviewRequestStatusOptions: AdminOption[] = Object.entries(
  reviewRequestStatusLabels,
).map(([value, label]) => ({ value, label }));
