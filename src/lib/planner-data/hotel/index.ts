import type { AssetTemplate, PlannerCatalog } from "@/lib/types";

import { hotelDeviceAssets } from "./devices";
import { hotelEquipmentAssets } from "./equipment";
import { hotelGuestFurnitureAssets } from "./guest-furniture";
import { hotelMachineAssets } from "./machines";
import { hotelBuildingPresets } from "./presets";
import { hotelPublicFurnitureAssets } from "./public-furniture";
import { hotelRoomTemplates } from "./rooms";
import { hospitalityBedClasses } from "../bed-classes";
import { hospitalityStaffingCatalog } from "@/lib/staffing-data";

export const hotelAssetTemplates: AssetTemplate[] = [
  ...hotelDeviceAssets,
  ...hotelEquipmentAssets,
  ...hotelGuestFurnitureAssets,
  ...hotelPublicFurnitureAssets,
  ...hotelMachineAssets,
];

export { hotelBuildingPresets, hotelRoomTemplates };

export const hotelPlannerCatalog: PlannerCatalog = {
  vertical: "hospitality",
  roomTemplates: hotelRoomTemplates,
  assetTemplates: hotelAssetTemplates,
  bedClasses: hospitalityBedClasses,
  buildingPresets: hotelBuildingPresets,
  // Services are healthcare-only for now.
  serviceTemplates: [],
  serviceSpecialties: [],
  serviceDepartments: [],
  serviceCategories: [],
  staffingDepartments: hospitalityStaffingCatalog.departments,
  staffRoles: hospitalityStaffingCatalog.roles,
  staffingLines: hospitalityStaffingCatalog.lines,
  // Infection prevention and control is healthcare-only for now.
  infectionControlMeasures: [],
  // iHFG room design requirements are healthcare-only for now.
  designRequirements: [],
  egyCodeRoomSpecs: [],
  egyCodeGeneralRules: [],
  egyCodeFinishes: [],
  universityFields: [],
  universityPrograms: [],
};
