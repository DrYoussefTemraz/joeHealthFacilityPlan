import type {
  AssetCategory,
  AssetPriority,
  AssetTemplate,
  DesignRequirement,
  DesignRequirementConfidence,
  EgyCodeAreaAssessment,
  EgyCodeRoomSpec,
  InfectionControlConfidence,
  InfectionControlMeasure,
  PlacedAsset,
  RoomAreaAssessment,
  ServiceTemplate,
} from "@/lib/types";
import type {
  DesignRequirementSectionGroup,
  InfectionControlDomainGroup,
  RecommendedAssetView,
} from "@/lib/planner";

export type PlannerOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type RoomAssetRow = {
  placed: PlacedAsset;
  asset: AssetTemplate;
  priority: AssetPriority;
  isPriorityOverride: boolean;
};

export type RoomAssetGroup = {
  category: AssetCategory;
  rows: RoomAssetRow[];
  quantity: number;
  costCents: number;
  categoryPriority: AssetPriority;
  hasPriorityOverrides: boolean;
};

export type RoomAssetPriorityGroup = {
  priority: AssetPriority;
  rows: RoomAssetRow[];
  quantity: number;
  costCents: number;
};

export type RoomAssetView = {
  rows: RoomAssetRow[];
  groups: RoomAssetGroup[];
  priorityGroups: RoomAssetPriorityGroup[];
  compatibleAssets: AssetTemplate[];
  placedAssetIds: ReadonlySet<string>;
  recommended: RecommendedAssetView[];
  quantity: number;
  costCents: number;
};

export type RoomServiceRow = {
  placedServiceId: string;
  service: ServiceTemplate;
};

export type RoomServiceView = {
  rows: RoomServiceRow[];
  placedServiceIds: ReadonlySet<string>;
  departmentOptions: PlannerOption[];
  compatibleServices: ServiceTemplate[];
  count: number;
  chargeEgp: number;
};

export type RoomInfectionControlView = {
  measures: InfectionControlMeasure[];
  groups: InfectionControlDomainGroup[];
  isHighRisk: boolean;
  count: number;
  mandatoryCount: number;
  domainCount: number;
  lowestConfidence: InfectionControlConfidence | null;
  oldestVerification: string | null;
};

export type RoomEgyCodeView = {
  spec?: EgyCodeRoomSpec;
  area: EgyCodeAreaAssessment;
};

export type RoomDesignRequirementView = {
  requirements: DesignRequirement[];
  groups: DesignRequirementSectionGroup[];
  area: RoomAreaAssessment;
  count: number;
  criticalCount: number;
  priority1Count: number;
  priority2Count: number;
  sectionCount: number;
  lowestConfidence: DesignRequirementConfidence | null;
  oldestVerification: string | null;
  isMapped: boolean;
  ihfgCode?: string;
  egyCode: RoomEgyCodeView;
};

export type RoomView = {
  asset: RoomAssetView;
  service: RoomServiceView;
  infectionControl: RoomInfectionControlView;
  design: RoomDesignRequirementView;
};
