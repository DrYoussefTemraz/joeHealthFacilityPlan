import type {
  AssetCategory,
  BathroomType,
  AssetInstallation,
  AssetPriority,
  BedClassGroup,
  DesignRequirementAppliesTo,
  DesignRequirementConfidence,
  DesignRequirementLevel,
  DesignRequirementPriority,
  DesignRequirementSection,
  DesignRequirementStage,
  EgyCodeAreaStatus,
  EgyCodeMatchType,
  FacilityStatus,
  FacilityType,
  FloorKind,
  InfectionControlAppliesTo,
  InfectionControlConfidence,
  InfectionControlDomain,
  InfectionControlGuidanceType,
  InfectionControlLifecycleStage,
  InfectionControlPrecaution,
  InfectionControlQuantityBasis,
  InfectionControlRequirement,
  MedicalUtility,
  PlannerVertical,
  ProjectCategory,
  ProjectPhase,
  RoomAreaStatus,
  RoomCategory,
  ServicePriceStatus,
  StaffDiscipline,
  StaffEmploymentType,
  StaffingDepartmentType,
  StaffType,
  ZoneCondition,
} from "@/lib/types";

import type { BadgeVariant } from "./badge";

export const facilityTypeLabels: Record<FacilityType, string> = {
  hospital: "Hospital",
  "surgical-center": "Surgical center",
  "outpatient-clinic": "Outpatient clinic",
  "diagnostic-center": "Diagnostic center",
};

export const facilityStatusLabels: Record<FacilityStatus, string> = {
  operational: "Operational",
  expansion: "Expansion",
  "under-construction": "Under construction",
  planning: "In planning",
};

export const facilityStatusVariants: Record<FacilityStatus, BadgeVariant> = {
  operational: "good",
  expansion: "warn",
  "under-construction": "brand",
  planning: "neutral",
};

export const zoneConditionLabels: Record<ZoneCondition, string> = {
  good: "Good",
  fair: "Fair",
  poor: "Poor",
};

export const zoneConditionVariants: Record<ZoneCondition, BadgeVariant> = {
  good: "good",
  fair: "warn",
  poor: "crit",
};

export const projectPhaseLabels: Record<ProjectPhase, string> = {
  concept: "Concept",
  design: "Design",
  approvals: "Approvals",
  construction: "Construction",
  commissioning: "Commissioning",
  complete: "Complete",
};

export const projectPhaseVariants: Record<ProjectPhase, BadgeVariant> = {
  concept: "neutral",
  design: "neutral",
  approvals: "warn",
  construction: "brand",
  commissioning: "warn",
  complete: "good",
};

/** Roadmap order: earliest phase first. */
export const PROJECT_PHASE_ORDER: ProjectPhase[] = [
  "concept",
  "design",
  "approvals",
  "construction",
  "commissioning",
  "complete",
];

export const projectCategoryLabels: Record<ProjectCategory, string> = {
  "new-build": "New build",
  expansion: "Expansion",
  renovation: "Renovation",
  infrastructure: "Infrastructure",
  equipment: "Equipment",
};

/* Virtual building planner labels */

export const floorKindLabels: Record<FloorKind, string> = {
  parking: "Parking",
  basement: "Basement",
  ground: "Ground",
  upper: "Upper floor",
};

export const roomCategoryLabels: Record<RoomCategory, string> = {
  inpatient: "Inpatient & acute care",
  "critical-care": "Critical care",
  "maternal-pediatric": "Maternal & pediatric",
  "surgical-procedural": "Surgical & procedural",
  "emergency-trauma": "Emergency & trauma",
  "diagnostic-imaging": "Diagnostic imaging",
  "laboratory-pathology": "Laboratory & pathology",
  pharmacy: "Pharmacy",
  "sterile-processing": "Sterile processing",
  "renal-infusion": "Renal & infusion",
  rehabilitation: "Rehabilitation",
  ambulatory: "Ambulatory & outpatient",
  "support-logistics": "Support & logistics",
  "administrative-staff": "Administrative & staff",
  "plant-engineering": "Plant & engineering",
  "guest-rooms": "Guest rooms",
  suites: "Suites & apartments",
  "front-office": "Front office & lobby",
  "food-beverage": "Food & beverage",
  kitchen: "Kitchen & servery",
  "meeting-events": "Meeting & events",
  "wellness-leisure": "Wellness & leisure",
  "housekeeping-laundry": "Housekeeping & laundry",
  "back-of-house": "Back of house",
  "guest-services": "Guest services",
  "health-safety": "Health & safety",
  "parking-transport": "Parking & transport",
  "outdoor-leisure": "Outdoor & leisure",
  "engineering-plant": "Engineering & plant",
  "teaching-spaces": "Teaching spaces",
  "medical-labs": "Medical teaching labs",
  "clinical-skills": "Clinical skills & simulation",
  "computing-labs": "Computing & engineering labs",
  "business-labs": "Business & finance labs",
  "library-study": "Library & study",
  "faculty-offices": "Faculty & offices",
  "student-services": "Student services",
};

export const bedClassGroupLabels: Record<BedClassGroup, string> = {
  inpatient: "Inpatient beds",
  "critical-care": "Critical care",
  maternal: "Maternity",
  pediatric: "Pediatric",
  nursery: "Nursery bassinets",
  incubator: "Incubators & warmers",
  emergency: "Emergency",
  observation: "Observation / reception",
  recovery: "Surgical recovery",
  treatment: "Treatment spaces",
  procedure: "Procedure spaces",
  staff: "Staff beds",
  guest: "Guest beds",
  other: "Other",
};

export const plannerBedLabels: Record<
  PlannerVertical,
  { included: string; all: string; unit: string }
> = {
  healthcare: {
    included: "Patient beds",
    all: "All bed spaces",
    unit: "bed",
  },
  hospitality: {
    included: "Guest beds",
    all: "All bed spaces",
    unit: "guest bed",
  },
  universities: {
    included: "Student seats",
    all: "All seats",
    unit: "seat",
  },
};

export const bathroomTypeLabels: Record<BathroomType, string> = {
  none: "No bathroom",
  "shared-block": "Shared block",
  ensuite: "Ensuite",
  "accessible-ensuite": "Accessible ensuite",
};

export const assetCategoryLabels: Record<AssetCategory, string> = {
  device: "Devices",
  equipment: "Equipment",
  "medical-furniture": "Medical furniture",
  "non-medical-furniture": "Non-medical furniture",
  "guest-furniture": "Guest room furniture",
  "public-furniture": "Public & staff furniture",
  "teaching-furniture": "Teaching & lab furniture",
  "campus-furniture": "Campus & student furniture",
  machine: "Machines",
};

export const assetCategoryDescriptions: Record<AssetCategory, string> = {
  device: "Point-of-care, monitoring and handheld diagnostic devices.",
  equipment: "Major clinical, imaging, surgical, therapeutic and lab systems.",
  "medical-furniture": "Beds, stretchers, treatment chairs, carts and clinical storage.",
  "non-medical-furniture": "Office, waiting, meeting and staff furniture.",
  "guest-furniture": "Beds, casegoods, seating, softgoods and in-room fit-out.",
  "public-furniture": "Lobby, restaurant, meeting, office and outdoor furniture.",
  "teaching-furniture": "Lecture seating, lab benches, fume hoods, teaching walls and lab stools.",
  "campus-furniture": "Library shelving, study desks, student lounge and office furniture.",
  machine: "Plant, HVAC, electrical, IT, laundry and back-of-house machinery.",
};

export const assetPriorityLabels: Record<AssetPriority, string> = {
  critical: "P1 Critical",
  essential: "P2 Essential",
  supporting: "P3 Supporting",
  future: "P4 Future",
};

export const assetPriorityDescriptions: Record<AssetPriority, string> = {
  critical: "Must be in place before the room can open or operate safely.",
  essential: "Needed for normal daily operation, but can follow the critical set.",
  supporting: "Improves workflow, comfort or service quality after the room is running.",
  future: "Planned for a later phase, expansion or optional upgrade.",
};

export const assetPriorityVariants: Record<AssetPriority, BadgeVariant> = {
  critical: "crit",
  essential: "warn",
  supporting: "brand",
  future: "neutral",
};

export const plannerVerticalLabels: Record<PlannerVertical, string> = {
  healthcare: "Hospital planner",
  hospitality: "Hotel planner",
  universities: "University planner",
};

/* HR staffing labels */

export const staffTypeLabels: Record<StaffType, string> = {
  medical: "Medical",
  "non-medical": "Non-medical",
  academic: "Academic",
};

export const staffDisciplineLabels: Record<StaffDiscipline, string> = {
  physician: "Physicians",
  nurse: "Nurses",
  dentist: "Dentists",
  pharmacist: "Pharmacists",
  therapist: "Therapists",
  "medical-technician": "Medical technicians",
  administration: "Administration",
  support: "Support services",
  "front-office": "Front office",
  housekeeping: "Housekeeping",
  "food-beverage": "Food & beverage",
  kitchen: "Kitchen",
  engineering: "Engineering",
  security: "Security",
  "spa-recreation": "Spa & recreation",
  "sales-marketing": "Sales & marketing",
  finance: "Finance",
  "human-resources": "Human resources",
  "information-technology": "Information technology",
  purchasing: "Purchasing & stores",
  academic: "Academic faculty",
  "lab-technician": "Lab technicians",
  librarian: "Library staff",
  "student-support": "Student support",
};

export const staffingDepartmentTypeLabels: Record<
  StaffingDepartmentType,
  string
> = {
  clinical: "Clinical",
  diagnostic: "Diagnostic",
  support: "Support",
  administrative: "Administrative",
  "rooms-division": "Rooms division",
  "food-beverage": "Food & beverage",
  operations: "Operations",
  wellness: "Wellness",
  property: "Property",
  academic: "Academic",
  library: "Library",
  "student-services": "Student services",
};

export const staffEmploymentTypeLabels: Record<
  StaffEmploymentType,
  string
> = {
  "full-time": "Full-time",
  "part-time": "Part-time",
};

export const assetInstallationLabels: Record<AssetInstallation, string> = {
  mobile: "Mobile",
  fixed: "Fixed",
  "wall-mounted": "Wall mounted",
  "ceiling-mounted": "Ceiling mounted",
};

export const servicePriceStatusLabels: Record<ServicePriceStatus, string> = {
  Priced: "Priced",
  Unpriced: "Unpriced",
  "Not Billable": "Not billable",
};

export const servicePriceStatusVariants: Record<
  ServicePriceStatus,
  BadgeVariant
> = {
  Priced: "good",
  Unpriced: "warn",
  "Not Billable": "neutral",
};

export const medicalUtilityLabels: Record<MedicalUtility, string> = {
  oxygen: "Oxygen",
  "medical-air": "Medical air",
  vacuum: "Vacuum",
  "nitrous-oxide": "Nitrous oxide",
  nitrogen: "Nitrogen",
  "emergency-power": "Emergency power",
  "isolated-power": "Isolated power",
  data: "Data",
  water: "Water",
  drain: "Drain",
  steam: "Steam",
  "natural-gas": "Natural gas",
  "compressed-air": "Compressed air",
  cooling: "Cooling",
  "negative-pressure": "Negative pressure",
  "hepa-filtration": "HEPA filtration",
  "radiation-shielding": "Radiation shielding",
  "rf-shielding": "RF shielding",
  exhaust: "Exhaust",
};

/* Infection prevention and control labels */

export const infectionControlDomainLabels: Record<
  InfectionControlDomain,
  string
> = {
  "hand-hygiene": "Hand hygiene",
  ppe: "Personal protective equipment",
  "isolation-precautions": "Isolation precautions",
  "environmental-cleaning": "Environmental cleaning",
  "surfaces-furnishings": "Surfaces and furnishings",
  "ventilation-air": "Ventilation and air",
  "water-safety": "Water safety",
  "waste-sharps": "Waste and sharps",
  "traffic-flow-zoning": "Traffic flow and zoning",
  "sterilization-reprocessing": "Sterilization and reprocessing",
  "construction-renovation": "Construction and renovation",
  "outbreak-preparedness": "Outbreak preparedness",
  "staff-training-signage": "Staff training and signage",
};

export const infectionControlRequirementLabels: Record<
  InfectionControlRequirement,
  string
> = {
  mandatory: "Mandatory",
  recommended: "Recommended",
  conditional: "Conditional",
};

export const infectionControlRequirementVariants: Record<
  InfectionControlRequirement,
  BadgeVariant
> = {
  mandatory: "crit",
  recommended: "neutral",
  conditional: "warn",
};

export const infectionControlPrecautionLabels: Record<
  InfectionControlPrecaution,
  string
> = {
  standard: "Standard",
  contact: "Contact",
  droplet: "Droplet",
  airborne: "Airborne",
  protective: "Protective",
  "as-indicated": "As indicated",
};

export const infectionControlAppliesToLabels: Record<
  InfectionControlAppliesTo,
  string
> = {
  patient: "Patient",
  staff: "Staff",
  visitor: "Visitor",
  environment: "Environment",
  equipment: "Equipment",
};

export const infectionControlLifecycleStageLabels: Record<
  InfectionControlLifecycleStage,
  string
> = {
  design: "Design",
  construction: "Construction",
  commissioning: "Commissioning",
  operations: "Operations",
  all: "All stages",
};

export const infectionControlConfidenceLabels: Record<
  InfectionControlConfidence,
  string
> = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Low confidence",
};

export const infectionControlConfidenceVariants: Record<
  InfectionControlConfidence,
  BadgeVariant
> = {
  high: "good",
  medium: "warn",
  low: "crit",
};

export const infectionControlGuidanceTypeLabels: Record<
  InfectionControlGuidanceType,
  string
> = {
  guideline: "Guideline",
  regulation: "Regulation",
  standard: "Standard",
  "systematic-review": "Systematic review",
  "technical-report": "Technical report",
};

export const infectionControlQuantityBasisLabels: Record<
  InfectionControlQuantityBasis,
  string
> = {
  "per-room": "per room",
  "per-bed": "per bed",
  "per-staff-station": "per staff station",
  "per-10-sqm": "per 10 m²",
};

export const infectionControlSourceRoleLabels: Record<
  "primary" | "supporting",
  string
> = {
  primary: "Primary source",
  supporting: "Supporting source",
};

/* iHFG room design requirement labels */

export const designRequirementSectionLabels: Record<
  DesignRequirementSection,
  string
> = {
  "room-primary-information": "Room primary information",
  "fabric-finishes": "Fabric and finishes",
  "furniture-fittings": "Fittings and furniture",
  "fixtures-equipment": "Fixtures and equipment",
  "building-services": "Building services",
};

export const designRequirementLevelLabels: Record<
  DesignRequirementLevel,
  string
> = {
  mandatory: "Mandatory",
  recommended: "Recommended",
  optional: "Optional",
};

export const designRequirementLevelVariants: Record<
  DesignRequirementLevel,
  BadgeVariant
> = {
  mandatory: "crit",
  recommended: "neutral",
  optional: "warn",
};

export const designRequirementPriorityLabels: Record<
  DesignRequirementPriority,
  string
> = {
  critical: "Critical",
  "priority-1": "Priority 1",
  "priority-2": "Priority 2",
};

export const designRequirementPriorityVariants: Record<
  DesignRequirementPriority,
  BadgeVariant
> = {
  critical: "crit",
  "priority-1": "warn",
  "priority-2": "neutral",
};

export const designRequirementStageLabels: Record<
  DesignRequirementStage,
  string
> = {
  design: "Design",
  construction: "Construction",
  commissioning: "Commissioning",
  operations: "Operations",
  all: "All stages",
};

export const designRequirementAppliesToLabels: Record<
  DesignRequirementAppliesTo,
  string
> = {
  patient: "Patient",
  staff: "Staff",
  visitor: "Visitor",
  environment: "Environment",
};

export const designRequirementConfidenceLabels: Record<
  DesignRequirementConfidence,
  string
> = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Low confidence",
};

export const designRequirementConfidenceVariants: Record<
  DesignRequirementConfidence,
  BadgeVariant
> = {
  high: "good",
  medium: "warn",
  low: "crit",
};

export const designRequirementGuidanceTypeLabels: Record<
  "guideline" | "regulation" | "standard",
  string
> = {
  guideline: "Guideline",
  regulation: "Regulation",
  standard: "Standard",
};

export const designRequirementSourceRoleLabels: Record<
  "primary" | "supporting",
  string
> = {
  primary: "Primary source",
  supporting: "Supporting source",
};

export const roomAreaStatusLabels: Record<RoomAreaStatus, string> = {
  "below-minimum": "Below minimum",
  "within-range": "Within range",
  "above-recommended": "Above typical",
};

export const roomAreaStatusVariants: Record<RoomAreaStatus, BadgeVariant> = {
  "below-minimum": "crit",
  "within-range": "good",
  "above-recommended": "neutral",
};

export const egyCodeMatchTypeLabels: Record<EgyCodeMatchType, string> = {
  direct: "Direct match",
  partial: "Partial match",
  "not-found": "Not found",
  new: "New code room",
};

export const egyCodeMatchTypeVariants: Record<
  EgyCodeMatchType,
  BadgeVariant
> = {
  direct: "good",
  partial: "warn",
  "not-found": "neutral",
  new: "brand",
};

export const egyCodeAreaStatusLabels: Record<EgyCodeAreaStatus, string> = {
  "not-specified": "No code minimum",
  reference: "Reference only",
  "below-minimum": "Below code minimum",
  "meets-minimum": "Meets code minimum",
};

export const egyCodeAreaStatusVariants: Record<
  EgyCodeAreaStatus,
  BadgeVariant
> = {
  "not-specified": "neutral",
  reference: "warn",
  "below-minimum": "crit",
  "meets-minimum": "good",
};

