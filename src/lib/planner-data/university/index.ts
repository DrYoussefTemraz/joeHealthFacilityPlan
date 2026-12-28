import type { AssetTemplate, PlannerCatalog } from "@/lib/types";

import { universityCampusFurnitureAssets } from "./campus-furniture";
import { universityDeviceAssets } from "./devices";
import { universityEquipmentAssets } from "./equipment";
import { universityMachineAssets } from "./machines";
import { universityBuildingPresets } from "./presets";
import { universityRoomTemplates } from "./rooms";
import { universityFields, universityPrograms } from "./specialties";
import { universityTeachingFurnitureAssets } from "./teaching-furniture";
import { universityStaffingCatalog } from "@/lib/staffing-data";

export const universityAssetTemplates: AssetTemplate[] = [
  ...universityDeviceAssets,
  ...universityEquipmentAssets,
  ...universityTeachingFurnitureAssets,
  ...universityCampusFurnitureAssets,
  ...universityMachineAssets,
];

export { universityBuildingPresets, universityFields, universityPrograms, universityRoomTemplates };

export const universityPlannerCatalog: PlannerCatalog = {
  vertical: "universities",
  roomTemplates: universityRoomTemplates,
  assetTemplates: universityAssetTemplates,
  // Universities use student seats, not bed classes.
  bedClasses: [],
  buildingPresets: universityBuildingPresets,
  // Clinical services, iHFG design requirements and IPC are healthcare-only.
  serviceTemplates: [],
  serviceSpecialties: [],
  serviceDepartments: [],
  serviceCategories: [],
  staffingDepartments: universityStaffingCatalog.departments,
  staffRoles: universityStaffingCatalog.roles,
  staffingLines: universityStaffingCatalog.lines,
  infectionControlMeasures: [],
  designRequirements: [],
  egyCodeRoomSpecs: [],
  egyCodeGeneralRules: [],
  egyCodeFinishes: [],
  universityFields,
  universityPrograms,
};
