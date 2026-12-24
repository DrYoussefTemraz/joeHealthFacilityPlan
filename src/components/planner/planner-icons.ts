import type {
  AssetCategory,
  FloorKind,
  IconName,
  PlannerVertical,
  RoomCategory,
} from "@/lib/types";

import type { PlannerStepId } from "./planner-steps";

/** Icons for the three planners, used in the switcher and page headers. */
export const plannerVerticalIcons: Record<PlannerVertical, IconName> = {
  healthcare: "hospital",
  hospitality: "hotel",
  universities: "university",
};

/** One icon per room category, aligned with the category label. */
export const roomCategoryIcons: Record<RoomCategory, IconName> = {
  // Healthcare
  inpatient: "bed",
  "critical-care": "heart-pulse",
  "maternal-pediatric": "heart",
  "surgical-procedural": "scalpel",
  "emergency-trauma": "siren",
  "diagnostic-imaging": "scan",
  "laboratory-pathology": "microscope",
  pharmacy: "pill",
  "sterile-processing": "sparkles",
  "renal-infusion": "droplet",
  rehabilitation: "accessibility",
  ambulatory: "stethoscope",
  "support-logistics": "package",
  "administrative-staff": "briefcase",
  "plant-engineering": "wrench",
  // Hospitality
  "guest-rooms": "bed",
  suites: "sparkles",
  "front-office": "bell",
  "food-beverage": "utensils",
  kitchen: "chef-hat",
  "meeting-events": "presentation",
  "wellness-leisure": "leaf",
  "housekeeping-laundry": "shirt",
  "back-of-house": "package",
  "guest-services": "bell",
  "health-safety": "shield",
  "parking-transport": "car",
  "outdoor-leisure": "tree",
  "engineering-plant": "wrench",
  // Universities
  "teaching-spaces": "graduation-cap",
  "medical-labs": "microscope",
  "clinical-skills": "stethoscope",
  "computing-labs": "code",
  "business-labs": "chart",
  "library-study": "book-open",
  "faculty-offices": "briefcase",
  "student-services": "users",
};

/** One icon per asset group. */
export const assetCategoryIcons: Record<AssetCategory, IconName> = {
  device: "tablet",
  equipment: "box",
  "medical-furniture": "chair",
  "non-medical-furniture": "sofa",
  "guest-furniture": "bed",
  "public-furniture": "sofa",
  "teaching-furniture": "presentation",
  "campus-furniture": "sofa",
  machine: "gear",
};

export const floorKindIcons: Record<FloorKind, IconName> = {
  parking: "car",
  basement: "layers",
  ground: "map",
  upper: "building",
};

export function getPlannerStepIcon(
  stepId: PlannerStepId,
  vertical: PlannerVertical,
): IconName {
  if (stepId === "site") {
    return "map";
  }
  if (stepId === "floors") {
    return "layers";
  }
  if (stepId === "rooms") {
    return vertical === "universities" ? "graduation-cap" : "bed";
  }
  if (stepId === "staffing") {
    return "users";
  }
  if (stepId === "fitout") {
    return vertical === "universities" ? "briefcase" : "package";
  }
  return "clipboard";
}
