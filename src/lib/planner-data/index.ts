import type { AssetTemplate, PlannerCatalog } from "@/lib/types";

import { deviceAssets } from "./devices";
import { equipmentAssets } from "./equipment";
import { hotelPlannerCatalog } from "./hotel";
import { machineAssets } from "./machines";
import { medicalFurnitureAssets } from "./medical-furniture";
import { nonMedicalFurnitureAssets } from "./non-medical-furniture";
import { buildingPresets } from "./presets";
import { roomTemplates } from "./rooms";
import { universityPlannerCatalog } from "./university";
import { healthcareBedClasses } from "./bed-classes";
import { healthcareStaffingCatalog } from "@/lib/staffing-data";

export const assetTemplates: AssetTemplate[] = [
  ...deviceAssets,
  ...equipmentAssets,
  ...medicalFurnitureAssets,
  ...nonMedicalFurnitureAssets,
  ...machineAssets,
];

export {
  buildingPresets,
  hotelPlannerCatalog,
  roomTemplates,
  universityPlannerCatalog,
};
export {
  BED_AREA_RULES,
  assertValidBedAreaRules,
  type BedAreaRule,
} from "./bed-area-rules";

export const plannerCatalog: PlannerCatalog = {
  vertical: "healthcare",
  roomTemplates,
  assetTemplates,
  bedClasses: healthcareBedClasses,
  buildingPresets,
  // Service reference data is imported separately from the workbook.
  serviceTemplates: [],
  serviceSpecialties: [],
  serviceDepartments: [],
  serviceCategories: [],
  staffingDepartments: healthcareStaffingCatalog.departments,
  staffRoles: healthcareStaffingCatalog.roles,
  staffingLines: healthcareStaffingCatalog.lines,
  // Seeded from `prisma/data/catalog-infection-control*.csv`; the static
  // catalog is only used as seed input.
  infectionControlMeasures: [],
  // Seeded from `prisma/data/catalog-design-requirements*.csv`.
  designRequirements: [],
  // Seeded from `prisma/data/gahar-egycode-*.csv`.
  egyCodeRoomSpecs: [],
  egyCodeGeneralRules: [],
  egyCodeFinishes: [],
  universityFields: [],
  universityPrograms: [],
};
