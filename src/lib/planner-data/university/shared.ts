import type {
  AssetCategory,
  AssetInstallation,
  AssetTemplate,
  MedicalUtility,
  RoomCategory,
} from "@/lib/types";

/** Universal item, such as a waste bin or a Wi-Fi access point. */
export const ALL = "all" as const;

/* Room-category groups reused across the university asset files. */
export const TEACHING: RoomCategory[] = ["teaching-spaces"];
export const MEDICAL_LABS: RoomCategory[] = ["medical-labs"];
export const CLINICAL_SKILLS: RoomCategory[] = ["clinical-skills"];
export const COMPUTING_LABS: RoomCategory[] = ["computing-labs"];
export const BUSINESS_LABS: RoomCategory[] = ["business-labs"];
export const LIBRARY_STUDY: RoomCategory[] = ["library-study"];
export const FACULTY_OFFICES: RoomCategory[] = ["faculty-offices"];
export const STUDENT_SERVICES: RoomCategory[] = ["student-services"];
export const SUPPORT: RoomCategory[] = ["support-logistics"];
export const ADMIN: RoomCategory[] = ["administrative-staff"];
export const PLANT: RoomCategory[] = ["plant-engineering"];
export const ALL_LABS: RoomCategory[] = [
  "medical-labs",
  "clinical-skills",
  "computing-labs",
  "business-labs",
];
export const ACADEMIC: RoomCategory[] = [
  "teaching-spaces",
  "medical-labs",
  "clinical-skills",
  "computing-labs",
  "business-labs",
  "library-study",
];
export const PUBLIC: RoomCategory[] = [
  "teaching-spaces",
  "library-study",
  "student-services",
  "administrative-staff",
  "support-logistics",
];

/**
 * Compact asset factory for the university catalogue. The position-by-position
 * signature keeps the data files readable; every field still ends up on a
 * plain, serialisable `AssetTemplate`.
 */
export function a(
  id: string,
  name: string,
  category: AssetCategory,
  unitCostCents: number,
  description: string,
  roomCategories: RoomCategory[] | "all",
  utilities: MedicalUtility[] = [],
  installation: AssetInstallation = "mobile",
): AssetTemplate {
  return {
    id,
    name,
    category,
    description,
    unitCostCents,
    utilities,
    roomCategories,
    installation,
  };
}
