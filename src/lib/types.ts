/**
 * Domain types for JoeHealthPlan — healthcare facility master and capital planning.
 *
 * These are intentionally free of any data-source imports. The async accessors
 * in `src/lib/data.ts` map records into these shapes, so pages and components
 * never depend on Prisma or a particular schema.
 *
 * Money is stored in cents. Areas are stored in square meters.
 */

export type FacilityType =
  | "hospital"
  | "surgical-center"
  | "outpatient-clinic"
  | "diagnostic-center";

export type FacilityStatus =
  | "operational"
  | "expansion"
  | "under-construction"
  | "planning";

/** Facility condition index style rating for a zone. */
export type ZoneCondition = "good" | "fair" | "poor";

export type ProjectPhase =
  | "concept"
  | "design"
  | "approvals"
  | "construction"
  | "commissioning"
  | "complete";

export type ProjectCategory =
  | "new-build"
  | "expansion"
  | "renovation"
  | "infrastructure"
  | "equipment";

export interface Zone {
  id: string;
  name: string;
  /** Clinical function: acute care, diagnostic, surgical, support, and so on. */
  function: string;
  areaSqm: number;
  utilizationPct: number;
  condition: ZoneCondition;
}

export interface CapitalProject {
  id: string;
  /** Points at `Facility.slug`. Becomes a foreign key in the database. */
  facilitySlug: string;
  name: string;
  category: ProjectCategory;
  phase: ProjectPhase;
  budgetCents: number;
  startYear: number;
  targetYear: number;
  progressPct: number;
  description: string;
}

export interface Facility {
  /** URL-safe identifier. Becomes the primary key / unique field in the DB. */
  slug: string;
  name: string;
  type: FacilityType;
  status: FacilityStatus;
  city: string;
  region: string;
  openedYear: number;
  siteAreaSqm: number;
  grossFloorAreaSqm: number;
  /** `null` for outpatient sites with no inpatient beds. */
  licensedBeds: number | null;
  occupancyPct: number;
  summary: string;
  serviceLines: string[];
  zones: Zone[];
  projects: CapitalProject[];
}

/** Icon keys are resolved to SVG components in `src/components/icons.tsx`. */
export type IconName =
  | "building"
  | "hospital"
  | "hotel"
  | "university"
  | "bed"
  | "blueprint"
  | "grid"
  | "gauge"
  | "budget"
  | "clipboard"
  | "calendar"
  | "pin"
  | "phone"
  | "mail"
  | "clock"
  | "check"
  | "alert"
  | "refresh"
  | "sun"
  | "moon"
  | "monitor"
  | "menu"
  | "close"
  | "chevron-down"
  | "search"
  | "eye"
  | "arrow-right"
  | "heart"
  | "heart-pulse"
  | "stethoscope"
  | "pill"
  | "droplet"
  | "scan"
  | "scalpel"
  | "siren"
  | "sparkles"
  | "microscope"
  | "graduation-cap"
  | "book-open"
  | "code"
  | "briefcase"
  | "bell"
  | "utensils"
  | "chef-hat"
  | "users"
  | "leaf"
  | "car"
  | "tree"
  | "package"
  | "wrench"
  | "chair"
  | "sofa"
  | "tablet"
  | "box"
  | "gear"
  | "layers"
  | "door"
  | "accessibility"
  | "bath"
  | "list"
  | "flow"
  | "shield"
  | "map"
  | "presentation"
  | "shirt"
  | "chart"
  | "download"
  | "save"
  | "file-text";

export interface PlanningCapability {
  slug: string;
  title: string;
  summary: string;
  icon: IconName;
}

export interface ContactDetail {
  icon: IconName;
  label: string;
  value: string;
}

/**
 * Virtual building planner
 * ------------------------
 * The planner is a client-side building model fed by the same data seam as the
 * rest of the site. Room templates and asset templates are backend-ready: they
 * are plain serialisable records, so `getPlannerCatalog()` can be swapped for a
 * database or API call without changing the UI.
 */

/** Which building planner a catalog row belongs to. */
export type PlannerVertical = "healthcare" | "hospitality" | "universities";

/** Functional grouping used by the "Add room" dropdown. */
export type RoomCategory =
  // Healthcare
  | "inpatient"
  | "critical-care"
  | "maternal-pediatric"
  | "surgical-procedural"
  | "emergency-trauma"
  | "diagnostic-imaging"
  | "laboratory-pathology"
  | "pharmacy"
  | "sterile-processing"
  | "renal-infusion"
  | "rehabilitation"
  | "ambulatory"
  | "support-logistics"
  | "administrative-staff"
  | "plant-engineering"
  // Hospitality
  | "guest-rooms"
  | "suites"
  | "front-office"
  | "food-beverage"
  | "kitchen"
  | "meeting-events"
  | "wellness-leisure"
  | "housekeeping-laundry"
  | "back-of-house"
  | "guest-services"
  | "health-safety"
  | "parking-transport"
  | "outdoor-leisure"
  | "engineering-plant"
  // Universities
  | "teaching-spaces"
  | "medical-labs"
  | "clinical-skills"
  | "computing-labs"
  | "business-labs"
  | "library-study"
  | "faculty-offices"
  | "student-services";

/**
 * The five item groups exposed in each planner. The split keeps small devices
 * separate from major equipment, furniture and building/back-of-house
 * machinery. Healthcare and hospitality use different furniture groups but the
 * same five-slot structure.
 */
export type AssetCategory =
  | "device"
  | "equipment"
  | "medical-furniture"
  | "non-medical-furniture"
  | "guest-furniture"
  | "public-furniture"
  | "teaching-furniture"
  | "campus-furniture"
  | "machine";

/** How a room's bathroom is provided. */
export type BathroomType =
  | "none"
  | "ensuite"
  | "shared-block"
  | "accessible-ensuite";

/** Room setup order. Stored as an enum so the UI never exposes item numbers. */
export type AssetPriority =
  | "critical"
  | "essential"
  | "supporting"
  | "future";

/** Confidence attached to the preliminary USD unit-cost estimates. */
export type PriceConfidence = "low" | "medium" | "high";

/** Services a room or item can require from the building. */
export type MedicalUtility =
  | "oxygen"
  | "medical-air"
  | "vacuum"
  | "nitrous-oxide"
  | "nitrogen"
  | "emergency-power"
  | "isolated-power"
  | "data"
  | "water"
  | "drain"
  | "steam"
  | "natural-gas"
  | "compressed-air"
  | "cooling"
  | "negative-pressure"
  | "hepa-filtration"
  | "radiation-shielding"
  | "rf-shielding"
  | "exhaust";

export type AssetInstallation =
  | "mobile"
  | "fixed"
  | "wall-mounted"
  | "ceiling-mounted";

export interface RecommendedAsset {
  assetId: string;
  quantity: number;
}

export interface RoomTemplate {
  id: string;
  name: string;
  category: RoomCategory;
  description: string;
  /** Recommended / typical room area shown in the planner. */
  defaultAreaSqm: number;
  /** Net room area briefed by the matched iHFG Room Data Sheet. */
  minimumAreaSqm?: number;
  ihfgCode?: string;
  ihfgName?: string;
  ihfgUrl?: string;
  ihfgMatchType?: "exact" | "nearest" | "unmapped";
  /** Confidence that the minimum area came from a defensible room-level match. */
  areaConfidence?: "high" | "medium" | "low";
  /**
   * Whether `minimumAreaSqm` is briefed for the whole room or for each bed.
   * A per-bed basis scales the minimum with the room's effective bed count.
   */
  minimumAreaBasis?: "room" | "bed";
  /**
   * Minimum area per bed when a placed room holds more than one bed. This is a
   * local planning rule, not an iHFG room-level minimum.
   */
  multiBedMinimumAreaPerBedSqm?: number;
  /** Provenance for a local bed-area rule. */
  bedAreaRuleSource?: string;
  bedAreaRuleConfidence?: "high" | "medium" | "low";
  /** Template default; a placed room can override it. */
  patientBeds: number;
  /** Template default student seats; university planner capacity figure. */
  defaultStudentSeats?: number;
  /** Whether the room includes an ensuite, shared-block or accessible bathroom. */
  bathroomType?: BathroomType;
  /** Whether the room's bathroom is designed to be accessible. */
  accessibleBathroom?: boolean;
  /** Whether the room itself is step-free / wheelchair accessible. */
  accessible?: boolean;
  /** Default bed class for placed rooms; a placed room can override it. */
  defaultBedClassId?: string;
  utilities: MedicalUtility[];
  recommendedSetup: RecommendedAsset[];
  /** Optional service profile used to narrow the room's service picker. */
  defaultServiceDepartmentCode?: string;
  /** HR department used by the planner's staffing summary. */
  defaultStaffingDepartmentId?: string;
}

/**
 * Bed classes separate the clinical bed type from the room category. A room
 * can be an inpatient room but its beds can still be internal, critical-care,
 * observation, procedure or another class. The inclusion flag is what makes a
 * class part of the headline bed figure.
 */
export type BedClassGroup =
  | "inpatient"
  | "critical-care"
  | "maternal"
  | "pediatric"
  | "nursery"
  | "incubator"
  | "emergency"
  | "observation"
  | "recovery"
  | "treatment"
  | "procedure"
  | "staff"
  | "guest"
  | "other";

export interface BedClass {
  id: string;
  vertical: PlannerVertical;
  name: string;
  shortName: string;
  group: BedClassGroup;
  includeInBedCount: boolean;
  /** Singular unit used for badges and summaries, for example "bed". */
  unitLabel?: string;
  description?: string;
  sortOrder: number;
}

/* University programmes and lab coverage */

export interface UniversityField {
  id: string;
  name: string;
  description: string;
  sortOrder: number;
}

export interface UniversityProgramRoom {
  templateId: string;
  quantity: number;
}

/** A university programme and the teaching/lab spaces it requires. */
export interface UniversityProgram {
  id: string;
  fieldId: string;
  name: string;
  description: string;
  requiredRooms: UniversityProgramRoom[];
  recommendedRooms: UniversityProgramRoom[];
  sortOrder: number;
}

/** Per-program lab coverage for the currently selected programmes. */
export interface UniversityProgramCoverage {
  programId: string;
  fieldId: string;
  programName: string;
  isSelected: boolean;
  requiredRoomCount: number;
  coveredRoomCount: number;
  missingRooms: Array<{
    templateId: string;
    templateName: string;
    requiredQuantity: number;
    placedQuantity: number;
  }>;
}

export interface UniversityCoverageSummary {
  selectedProgramIds: string[];
  selectedProgramCount: number;
  programCount: number;
  programs: UniversityProgramCoverage[];
  missingRoomCount: number;
}

/* Accessibility and bathroom summary */

export type AccessibilityCheckStatus = "ok" | "recommend" | "attention";

export interface AccessibilityCheck {
  id: string;
  label: string;
  detail: string;
  status: AccessibilityCheckStatus;
}

export interface AccessibilitySummary {
  roomCount: number;
  ensuiteRoomCount: number;
  roomsWithBathroomCount: number;
  roomsWithoutBathroomCount: number;
  accessibleRoomCount: number;
  accessibleBathroomCount: number;
  accessibleRestroomBlockCount: number;
  parkingSpaces: number;
  accessibleParkingSpaces: number;
  recommendedAccessibleParkingSpaces: number;
  checks: AccessibilityCheck[];
}

/* HR staffing catalogue */

export type StaffType = "medical" | "non-medical" | "academic";

export type StaffDiscipline =
  | "physician"
  | "nurse"
  | "dentist"
  | "pharmacist"
  | "therapist"
  | "medical-technician"
  | "administration"
  | "support"
  | "front-office"
  | "housekeeping"
  | "food-beverage"
  | "kitchen"
  | "engineering"
  | "security"
  | "spa-recreation"
  | "sales-marketing"
  | "finance"
  | "human-resources"
  | "information-technology"
  | "purchasing"
  | "academic"
  | "lab-technician"
  | "librarian"
  | "student-support";

export type StaffEmploymentType = "full-time" | "part-time";

export type StaffingDepartmentType =
  | "clinical"
  | "diagnostic"
  | "support"
  | "administrative"
  | "rooms-division"
  | "food-beverage"
  | "operations"
  | "wellness"
  | "property"
  | "academic"
  | "library"
  | "student-services";

/** A staffing org unit. Separate from the service-department catalogue. */
export interface StaffingDepartment {
  id: string;
  vertical: PlannerVertical;
  name: string;
  departmentType: StaffingDepartmentType;
  description?: string;
  sortOrder: number;
}

/** A position that can be assigned to one or more staffing departments. */
export interface StaffRole {
  id: string;
  vertical: PlannerVertical;
  staffType: StaffType;
  discipline: StaffDiscipline;
  name: string;
  grade?: string;
  description?: string;
  /** Departments this role can be assigned to. */
  departmentIds: string[];
  sortOrder: number;
}

/**
 * One shift line for a department and role. Multiple lines per role are
 * allowed, for example a full-time day line and a part-time evening line.
 */
export interface StaffingLine {
  id: string;
  vertical: PlannerVertical;
  departmentId: string;
  roleId: string;
  shiftLabel: string;
  employmentType: StaffEmploymentType;
  staffCount: number;
  hoursPerShift: number;
  shiftsPerWeek: number;
  notes?: string;
  sortOrder: number;
}

/** Per-plan staffing overrides. Missing line keys use the admin baseline. */
export interface PlanStaffing {
  includedDepartmentIds: string[];
  lineStaffCounts: Record<string, number>;
}

/* Healthcare services catalogue */

export type ServiceFamily =
  | "Clinical"
  | "Diagnostic"
  | "Ancillary"
  | "Administrative"
  | "Support";

export type ServicePriceStatus = "Priced" | "Unpriced" | "Not Billable";

export type ServiceDepartmentType =
  | "OPD"
  | "IPD"
  | "ER"
  | "Day Case"
  | "Diagnostic"
  | "Ancillary"
  | "PAD"
  | "Support"
  | "Home Care"
  | "Telemedicine";

export interface ServiceSpecialty {
  code: string;
  name: string;
  serviceFamily: ServiceFamily;
  defaultDepartmentType: ServiceDepartmentType;
  defaultDepartmentCode?: string;
  defaultEquipment?: string;
  subspecialties?: string;
  description?: string;
  commonServices?: string;
  planningNotes?: string;
}

export interface ServiceDepartment {
  code: string;
  name: string;
  departmentType: ServiceDepartmentType;
  serviceFamily: ServiceFamily;
  description?: string;
  typicalServices?: string;
  adjacencies?: string;
  notes?: string;
}

export interface ServiceCategoryDef {
  name: string;
  definition: string;
  examples?: string;
  defaultUnit?: string;
  notes?: string;
}

export interface ServiceTemplate {
  id: string;
  code: string;
  name: string;
  category: string;
  serviceFamily: ServiceFamily;
  specialtyCode: string;
  specialty: string;
  subspecialty?: string;
  departmentCode: string;
  department: string;
  departmentType: ServiceDepartmentType;
  serviceSetting: string;
  unit: string;
  description?: string;
  durationMinutes: number | null;
  prepInstructions?: string;
  planningUnit?: string;
  staffRoles?: string;
  equipmentGroup?: string;
  isClinical: boolean;
  isBillable: boolean;
  priceStatus: ServicePriceStatus;
  chargeCode?: string;
  chargeAmountEgp: number | null;
  chargeCurrency: string;
  isRoomBased: boolean;
  roomCategories: RoomCategory[];
  roomTemplateIds: string[];
  arabicName?: string;
  synonyms?: string;
  dataQuality: string;
}

export interface AssetTemplate {
  id: string;
  name: string;
  category: AssetCategory;
  description: string;
  /** Money is stored in cents, consistent with the rest of the site. */
  unitCostCents: number;
  /** Preliminary price metadata; absent for legacy static fixtures. */
  priceConfidence?: PriceConfidence;
  priceSourceType?: string;
  priceSourceTitle?: string;
  priceSourcePublisher?: string;
  priceSourceUrl?: string;
  /** ISO date (YYYY-MM-DD) the estimate or source was checked. */
  priceCheckedAt?: string;
  priceBasis?: string;
  utilities: MedicalUtility[];
  /** `"all"` marks items such as waste bins that fit any room. */
  roomCategories: RoomCategory[] | "all";
  installation: AssetInstallation;
}

export interface BuildingPresetRoom {
  templateId: string;
  floorIndex: number;
  /** Defaults to the room template's recommended setup when omitted. */
  assets?: RecommendedAsset[];
}

export interface BuildingPreset {
  id: string;
  name: string;
  description: string;
  floors: string[];
  rooms: BuildingPresetRoom[];
}

/* Infection prevention and control (IPC) reference measures */

/** Clinical and environmental control domains used to group IPC measures. */
export type InfectionControlDomain =
  | "hand-hygiene"
  | "ppe"
  | "isolation-precautions"
  | "environmental-cleaning"
  | "surfaces-furnishings"
  | "ventilation-air"
  | "water-safety"
  | "waste-sharps"
  | "traffic-flow-zoning"
  | "sterilization-reprocessing"
  | "construction-renovation"
  | "outbreak-preparedness"
  | "staff-training-signage";

export type InfectionControlRequirement =
  | "mandatory"
  | "recommended"
  | "conditional";

export type InfectionControlPrecaution =
  | "standard"
  | "contact"
  | "droplet"
  | "airborne"
  | "protective"
  | "as-indicated";

export type InfectionControlAppliesTo =
  | "patient"
  | "staff"
  | "visitor"
  | "environment"
  | "equipment";

export type InfectionControlLifecycleStage =
  | "design"
  | "construction"
  | "commissioning"
  | "operations"
  | "all";

export type InfectionControlConfidence = "high" | "medium" | "low";

export type InfectionControlQuantityBasis =
  | "per-room"
  | "per-bed"
  | "per-staff-station"
  | "per-10-sqm";

export type InfectionControlGuidanceType =
  | "guideline"
  | "regulation"
  | "standard"
  | "systematic-review"
  | "technical-report";

/** A cited source attached to one measure. */
export interface InfectionControlSource {
  /** Stable source identity, reused when one source supports several measures. */
  sourceId: string;
  /** The source that directly supports the measure, or additional reading. */
  role: "primary" | "supporting";
  sourceTitle: string;
  publisher: string;
  year: number;
  url?: string;
  region?: string;
  guidanceType: InfectionControlGuidanceType;
  /** Section, chapter or quote only when it has been verified. */
  sectionOrQuote?: string;
  /** ISO date (YYYY-MM-DD) the citation was checked. */
  verifiedOn: string;
  verificationNote?: string;
}

/**
 * One cited infection-prevention measure. Category-scoped rows are the
 * baseline for every room in a category; room-scoped rows override the
 * category row with the same `measureKey`.
 */
export interface InfectionControlMeasure {
  measureId: string;
  measureKey: string;
  vertical: PlannerVertical;
  scope: "category" | "room";
  /** Category slug for category scope, room template id for room scope. */
  scopeId: string;
  roomCategory: RoomCategory;
  roomName?: string;
  domain: InfectionControlDomain;
  title: string;
  requirement: InfectionControlRequirement;
  precautionTypes: InfectionControlPrecaution[];
  appliesTo: InfectionControlAppliesTo[];
  frequency?: string;
  quantityPerRoom: number | null;
  quantityBasis?: InfectionControlQuantityBasis;
  lifecycleStage: InfectionControlLifecycleStage;
  designRequirement?: string;
  operationalRequirement?: string;
  verification?: string;
  notes?: string;
  confidence: InfectionControlConfidence;
  /** ISO date (YYYY-MM-DD) the measure was last reviewed. */
  lastVerifiedAt: string;
  primarySourceId: string;
  sources: InfectionControlSource[];
}

/** One room's resolved IPC coverage, used by the summary tab. */
export interface InfectionControlRoomSummary {
  roomId: string;
  roomName: string;
  templateId: string;
  category: RoomCategory;
  isHighRisk: boolean;
  measureCount: number;
  domainCount: number;
  mandatoryCount: number;
  lacksDesign: boolean;
  lacksOperations: boolean;
  lacksVerification: boolean;
  /** Lowest confidence across the resolved measures, or `null` with no data. */
  lowestConfidence: InfectionControlConfidence | null;
  /** Earliest verification date across the resolved measures. */
  oldestVerification: string | null;
}

export interface InfectionControlDomainSummary {
  domain: InfectionControlDomain;
  /** Resolved measure lines across all placed rooms. */
  measureCount: number;
  roomCount: number;
}

export interface InfectionControlRequirementSummary {
  requirement: InfectionControlRequirement;
  measureCount: number;
}

export interface InfectionControlConfidenceSummary {
  confidence: InfectionControlConfidence;
  measureCount: number;
}

export interface InfectionControlSourceSummary {
  sourceId: string;
  sourceTitle: string;
  publisher: string;
  year: number;
  url?: string;
  region?: string;
  guidanceType: InfectionControlGuidanceType;
  verifiedOn: string;
  measureCount: number;
}

/** Aggregate IPC coverage for the current building plan. */
export interface InfectionControlSummary {
  roomCount: number;
  coveredRoomCount: number;
  missingIpcRoomCount: number;
  highRiskRoomCount: number;
  highRiskRoomsBelowTarget: number;
  /** Sum of resolved measure lines across placed rooms. */
  resolvedMeasureCount: number;
  /** Distinct measure ids used by at least one room. */
  distinctMeasureCount: number;
  domainCount: number;
  requirements: InfectionControlRequirementSummary[];
  confidences: InfectionControlConfidenceSummary[];
  domains: InfectionControlDomainSummary[];
  rooms: InfectionControlRoomSummary[];
  missingIpcRooms: Array<{
    roomId: string;
    roomName: string;
    templateId: string;
  }>;
  sources: InfectionControlSourceSummary[];
}

/* iHFG room design requirements */

export type DesignRequirementLevel =
  | "mandatory"
  | "recommended"
  | "optional";

/** Planner-facing classification derived from the source level. */
export type DesignRequirementPriority =
  | "critical"
  | "priority-1"
  | "priority-2";

export type DesignRequirementSection =
  | "room-primary-information"
  | "fabric-finishes"
  | "furniture-fittings"
  | "fixtures-equipment"
  | "building-services";

export type DesignRequirementStage =
  | "design"
  | "construction"
  | "commissioning"
  | "operations"
  | "all";

export type DesignRequirementAppliesTo =
  | "patient"
  | "staff"
  | "visitor"
  | "environment";

export type DesignRequirementConfidence = "high" | "medium" | "low";

export type DesignRequirementScope = "general" | "category" | "room";

/** A cited source attached to one design requirement. */
export interface DesignRequirementSource {
  sourceId: string;
  role: "primary" | "supporting";
  sourceTitle: string;
  publisher: string;
  year: number;
  url?: string;
  region?: string;
  guidanceType: "guideline" | "regulation" | "standard";
  sectionOrQuote?: string;
  /** ISO date (YYYY-MM-DD) the citation was checked. */
  verifiedOn: string;
  verificationNote?: string;
}

/**
 * One design requirement from the iHFG. General rows apply to every hospital
 * room, category rows apply to a room category, and room rows apply to one
 * template. A narrower row replaces a broader row with the same
 * `requirementKey`.
 */
export interface DesignRequirement {
  requirementId: string;
  requirementKey: string;
  vertical: PlannerVertical;
  scope: DesignRequirementScope;
  scopeId: string;
  roomCategory: RoomCategory;
  roomName?: string;
  section: DesignRequirementSection;
  title: string;
  requirement: string;
  level: DesignRequirementLevel;
  priority: DesignRequirementPriority;
  stage: DesignRequirementStage;
  appliesTo: DesignRequirementAppliesTo[];
  quantity?: string;
  unit?: string;
  notes?: string;
  confidence: DesignRequirementConfidence;
  isKey: boolean;
  /** ISO date (YYYY-MM-DD) the requirement was last reviewed. */
  lastVerifiedAt: string;
  primarySourceId: string;
  sortOrder: number;
  sources: DesignRequirementSource[];
}

/** Live compliance classification for a placed room's area. */
export type RoomAreaStatus =
  | "below-minimum"
  | "within-range"
  | "above-recommended";

/** Whether the resolved minimum is for the whole room or for each bed. */
export type RoomAreaBasis = "room" | "bed";

/** Where the resolved minimum came from. */
export type RoomAreaSource = "ihfg" | "template" | "local-rule";

export interface RoomAreaAssessment {
  status: RoomAreaStatus;
  areaSqm: number;
  minimumAreaSqm: number;
  recommendedAreaSqm: number;
  /** `"bed"` when the minimum scales with the effective bed count. */
  basis: RoomAreaBasis;
  /** Effective bed count used to resolve the minimum. */
  bedCount: number;
  /** Singular unit label for the beds, for example "bed" or "bassinet". */
  bedUnit: string;
  /** Per-bed minimum when `basis` is `"bed"`. */
  perBedAreaSqm?: number;
  /** `"ihfg"` for a room-level RDS match, `"local-rule"` for a bed-area rule. */
  source: RoomAreaSource;
  /** Short, user-facing explanation; above-recommended is informational. */
  message: string;
}

/** One room's resolved design requirement coverage. */
export interface DesignRequirementRoomSummary {
  roomId: string;
  roomName: string;
  templateId: string;
  category: RoomCategory;
  requirementCount: number;
  criticalCount: number;
  priority1Count: number;
  priority2Count: number;
  areaSqm: number;
  minimumAreaSqm: number;
  recommendedAreaSqm: number;
  areaStatus: RoomAreaStatus;
  areaSource: RoomAreaSource;
  minimumAreaBasis: RoomAreaBasis;
  minimumAreaPerBedSqm?: number;
  bedCount: number;
  ihfgCode?: string;
  isMapped: boolean;
}

export interface DesignRequirementSectionSummary {
  section: DesignRequirementSection;
  requirementCount: number;
  roomCount: number;
}

export interface DesignRequirementSourceSummary {
  sourceId: string;
  sourceTitle: string;
  publisher: string;
  year: number;
  url?: string;
  region?: string;
  guidanceType: "guideline" | "regulation" | "standard";
  verifiedOn: string;
  requirementCount: number;
}

/** Aggregate design requirement coverage for the current building plan. */
export interface DesignRequirementSummary {
  roomCount: number;
  coveredRoomCount: number;
  unmappedRoomCount: number;
  areaBelowMinimumCount: number;
  areaAboveRecommendedCount: number;
  resolvedRequirementCount: number;
  distinctRequirementCount: number;
  criticalCount: number;
  priority1Count: number;
  priority2Count: number;
  sections: DesignRequirementSectionSummary[];
  rooms: DesignRequirementRoomSummary[];
  sources: DesignRequirementSourceSummary[];
}

/* GAHAR-EgyCode room specifications (healthcare-only reference) */

export type EgyCodeMatchType = "direct" | "partial" | "not-found" | "new";

export type EgyCodeAreaBasisType = "room" | "bed" | "other" | "none";

export type EgyCodeAreaStatus =
  | "not-specified"
  | "reference"
  | "below-minimum"
  | "meets-minimum";

/**
 * One GAHAR-EgyCode room specification row. App-room rows map to an existing
 * healthcare RoomTemplate; new-room rows are code-proposed rooms not yet in
 * the planner catalogue (NEW-001..NEW-096).
 */
export interface EgyCodeRoomSpec {
  id: string;
  roomTemplateId?: string;
  kind: "app-room" | "new-room";
  category: RoomCategory;
  nameEn: string;
  nameAr: string;
  matchType: EgyCodeMatchType;
  codeMinAreaSqm?: number;
  areaBasis?: string;
  areaBasisType: EgyCodeAreaBasisType;
  areaRateSqm?: number;
  areaFloorSqm?: number;
  singleRoomMinAreaSqm?: number;
  doubleRoomMinAreaSqm?: number;
  codeMinSideM?: number;
  patientBeds?: number;
  sanitaryRequirements?: string;
  codeUtilities?: string;
  codeEquipmentFurniture?: string;
  codeOtherRequirements?: string;
  codeSpecification?: string;
  codeClause?: string;
  codePage?: string;
  reviewNote?: string;
  sortOrder: number;
}

export interface EgyCodeGeneralRule {
  id: string;
  topic: string;
  appliesTo: string;
  requirement: string;
  codeClause?: string;
  codePage?: string;
  sortOrder: number;
}

export interface EgyCodeFinish {
  id: string;
  spaceType: string;
  floorCriteria: string;
  wallCriteria: string;
  ceilingCriteria: string;
  codeClause?: string;
  codePage?: string;
  sortOrder: number;
}

/** Comparison of a placed room area with the GAHAR-EgyCode room minimum. */
export interface EgyCodeAreaAssessment {
  status: EgyCodeAreaStatus;
  areaSqm: number;
  /** Effective minimum after applying the code's bed-count rule. */
  minimumAreaSqm?: number;
  /** Numeric minimum printed in the code for its stated basis. */
  statedMinimumAreaSqm?: number;
  basisType: EgyCodeAreaBasisType;
  /** Verbatim area basis and condition text from the code row. */
  basisText?: string;
  bedCount: number;
  message: string;
}

export interface EgyCodeRoomSummary {
  roomId: string;
  roomName: string;
  templateId: string;
  category: RoomCategory;
  specId?: string;
  nameEn?: string;
  nameAr?: string;
  matchType?: EgyCodeMatchType;
  area: EgyCodeAreaAssessment;
  codeMinSideM?: number;
  codeClause?: string;
  codePage?: string;
  reviewNote?: string;
}

/** Aggregate GAHAR-EgyCode coverage for the current building plan. */
export interface EgyCodeSummary {
  roomCount: number;
  mappedRoomCount: number;
  directCount: number;
  partialCount: number;
  notFoundCount: number;
  missingSpecCount: number;
  belowMinimumCount: number;
  referenceOnlyCount: number;
  newRoomCount: number;
  generalRuleCount: number;
  finishCount: number;
  rooms: EgyCodeRoomSummary[];
  newRoomSpecs: EgyCodeRoomSpec[];
  generalRules: EgyCodeGeneralRule[];
  finishes: EgyCodeFinish[];
}

/** Everything the planner needs from the data layer. */
export interface PlannerCatalog {
  /** Selects the room/asset ordering and display wording. */
  vertical: PlannerVertical;
  roomTemplates: RoomTemplate[];
  assetTemplates: AssetTemplate[];
  /** Bed classes and inclusion rules for this vertical. */
  bedClasses: BedClass[];
  buildingPresets: BuildingPreset[];
  serviceTemplates: ServiceTemplate[];
  serviceSpecialties: ServiceSpecialty[];
  serviceDepartments: ServiceDepartment[];
  serviceCategories: ServiceCategoryDef[];
  /** HR staffing reference data for this vertical. */
  staffingDepartments: StaffingDepartment[];
  staffRoles: StaffRole[];
  staffingLines: StaffingLine[];
  /** Healthcare-only reference measures; empty for hospitality. */
  infectionControlMeasures: InfectionControlMeasure[];
  /** Healthcare-only iHFG requirements; empty for hospitality. */
  designRequirements: DesignRequirement[];
  /** Healthcare-only GAHAR-EgyCode reference rows; empty otherwise. */
  egyCodeRoomSpecs: EgyCodeRoomSpec[];
  egyCodeGeneralRules: EgyCodeGeneralRule[];
  egyCodeFinishes: EgyCodeFinish[];
  /** University-only fields; empty for the other verticals. */
  universityFields: UniversityField[];
  /** University-only programmes and required rooms; empty otherwise. */
  universityPrograms: UniversityProgram[];
}

export type FloorKind = "parking" | "basement" | "ground" | "upper";

export interface ExternalOxygenTank {
  /** Tank capacity in litres. Tanks above 5,000 L belong on the land area. */
  volumeL: number;
  /** Fenced compound / tank area in square metres. */
  areaSqm: number;
}

export interface SitePlan {
  /** Total land available to the project, in square metres. */
  landAreaSqm: number;
  /** Maximum building Foot Print as a percentage of land area. */
  footprintPercent: number;
  /**
   * Government-permitted number of ground and upper floors. The allowed
   * building area is derived as Foot Print area × this count. Parking and
   * basement floors are not included.
   */
  allowedFloorCount: number;
  /** Additional future-extension allowance as a percentage of one floor's Foot Print area. */
  futureExtensionPercent: number;
  /** Accessible parking spaces provided across parking floors. */
  accessibleParkingSpaces?: number;
  /**
   * Bulk oxygen tank over 5,000 L, located on the land beside the building.
   * Its area is included in total building area but not deducted from the
   * government allowance.
   */
  externalOxygenTank?: ExternalOxygenTank;
}

export interface NonRoomAreaLine {
  id: string;
  /** User-facing type, such as Corridors, Stairs and lifts, or MEP. */
  label: string;
  /** Absolute non-room area in square metres. */
  areaSqm: number;
  /**
   * Legacy percentage from saved plans before storage version 12. It is only
   * used to derive an area once a layout area exists; the first area edit
   * replaces it.
   */
  legacyPercentOfGross?: number;
}

export type NonRoomAreaLinePatch = Partial<Omit<NonRoomAreaLine, "id">>;

export interface Floor {
  id: string;
  name: string;
  level: number;
  kind: FloorKind;
  /** Floor layout area including circulation, walls, stairs, lifts and MEP. */
  grossAreaSqm: number;
  /** Optional parking-space count for parking floors. */
  parkingSpaces?: number;
  /** Per-floor non-room area types, stored as absolute square metres. */
  nonRoomAreas: NonRoomAreaLine[];
}

export type FloorPatch = Partial<Omit<Floor, "id">>;

export interface PlacedAsset {
  /** Instance id, unique inside the building plan. */
  id: string;
  assetId: string;
  quantity: number;
  /** Optional override; otherwise the room category priority applies. */
  priority?: AssetPriority;
}

/** A service provided by a room. Each service appears at most once per room. */
export interface PlacedService {
  /** Instance id, unique inside the building plan. */
  id: string;
  serviceId: string;
}

export interface PlacedRoom {
  id: string;
  templateId: string;
  name: string;
  floorId: string;
  areaSqm: number;
  assets: PlacedAsset[];
  services: PlacedService[];
  /** Optional service department used to narrow the room's service list. */
  serviceDepartmentCode?: string;
  /** Overrides the template's default HR department for staffing. */
  staffingDepartmentId?: string;
  /** Overrides the template's default bed count; 0 is a valid override. */
  bedCount?: number;
  /** Overrides the template's default bed class. */
  bedClassId?: string;
  /** Overrides the template's default student seats; 0 is valid. */
  studentSeats?: number;
  /** Overrides the template's bathroom type. */
  bathroomType?: BathroomType;
  /** Overrides the template's accessible bathroom flag. */
  accessibleBathroom?: boolean;
  /** Overrides the template's accessible room flag. */
  accessible?: boolean;
  /** Indoor liquid oxygen tank capacity in litres. */
  oxygenTankVolumeL?: number;
  /** Room-level defaults for setup priority, grouped by asset category. */
  categoryPriorities?: Partial<Record<AssetCategory, AssetPriority>>;
}

/**
 * Plan of action
 * --------------
 * A small, user-authored flowchart handed to the customer alongside the
 * building plan. Shapes are positioned on a pixel grid; the app also suggests
 * starting steps from the current plan, but every node is editable.
 */

export type ActionFlowNodeKind =
  | "start-end"
  | "process"
  | "decision"
  | "note";

export interface ActionFlowNode {
  id: string;
  kind: ActionFlowNodeKind;
  text: string;
  /** Canvas position in pixels. The editor snaps this to a grid. */
  x: number;
  y: number;
}

export interface ActionFlowEdge {
  id: string;
  /** Instance id of the source node. */
  from: string;
  /** Instance id of the target node. */
  to: string;
  /** Optional short label, typically Yes or No on a decision. */
  label?: string;
}

export interface ActionFlow {
  nodes: ActionFlowNode[];
  edges: ActionFlowEdge[];
}

/** The client-side building state. Designed to be POSTed to an API later. */
export interface PlanUniversity {
  /** University programmes ticked by the user. */
  selectedProgramIds: string[];
}

export interface BuildingPlan {
  name: string;
  site: SitePlan;
  floors: Floor[];
  rooms: PlacedRoom[];
  /** Staffing inclusions and per-line overrides saved with the plan. */
  staffing: PlanStaffing;
  /** University programme selections saved with the plan. */
  university?: PlanUniversity;
  /** The customer-facing plan-of-action flowchart. */
  actionFlow: ActionFlow;
}

/* Saved database plans */

export type PlannerPlanStatus = "draft" | "completed";

export type PlannerPlanEditor = "planner" | "admin";

/** KPI snapshot computed on the server whenever a plan is saved. */
export interface PlannerPlanSummary {
  floorCount: number;
  roomCount: number;
  includedBeds: number;
  studentSeats: number;
  areaSqm: number;
  assetQuantity: number;
  assetCostCents: number;
  staffingHeadcount: number;
  staffingFte: number;
  serviceCount: number;
  chargeEgp: number;
  accessibleRoomCount: number;
  accessibleBathroomCount: number;
}

/** Serializable metadata for a saved plan. */
export interface PlannerPlanMeta {
  id: string;
  vertical: PlannerVertical;
  name: string;
  status: PlannerPlanStatus;
  ownerName: string | null;
  ownerEmail: string | null;
  adminNotes: string | null;
  summary: PlannerPlanSummary | null;
  revision: number;
  lastEditedBy: PlannerPlanEditor;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A saved plan loaded from the database, including its building data. */
export interface SavedPlannerPlan extends PlannerPlanMeta {
  building: BuildingPlan;
}

export type PlannerPlanSaveResult =
  | {
      ok: true;
      plan: PlannerPlanMeta;
    }
  | {
      ok: false;
      reason: "conflict";
      latest: SavedPlannerPlan;
      message: string;
    }
  | {
      ok: false;
      reason: "error";
      message: string;
    };

/** Topics offered by the "Request a review" contact form. */
export type ReviewRequestTopic =
  | "new-facility"
  | "expansion"
  | "capital"
  | "approvals"
  | "other";

export interface ReviewRequestInput {
  name: string;
  email: string;
  facility: string | null;
  topic: ReviewRequestTopic;
  message: string;
}

/** A saved contact submission. `createdAt` is an ISO string for serialization. */
export interface ReviewRequest extends ReviewRequestInput {
  id: string;
  status: "new" | "in-review" | "closed";
  createdAt: string;
}

export type SupportPlannerArea =
  | "healthcare"
  | "hospitality"
  | "universities"
  | "account"
  | "not-sure";

export type SupportRequestType =
  | "add-service"
  | "edit-data"
  | "explain-step"
  | "account-access"
  | "error"
  | "other";

export type SupportRequestStatus =
  | "new"
  | "in-review"
  | "approved"
  | "closed";

export type SupportAttachmentMimeType =
  | "image/png"
  | "image/jpeg"
  | "image/webp";

export interface SupportAttachmentInput {
  fileName: string;
  mimeType: SupportAttachmentMimeType;
  sizeBytes: number;
  data: Uint8Array;
}

export interface SupportRequestInput {
  name: string;
  email: string;
  facility: string | null;
  plannerArea: SupportPlannerArea;
  requestType: SupportRequestType;
  subject: string;
  message: string;
  attachments: SupportAttachmentInput[];
}

/** A published FAQ entry. */
export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
}
