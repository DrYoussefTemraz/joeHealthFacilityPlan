import type { Prisma } from "@prisma/client";
import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "./db";
import type {
  AssetTemplate,
  BedClass,
  BuildingPreset,
  CapitalProject,
  ContactDetail,
  DesignRequirement,
  DesignRequirementSource,
  Facility,
  InfectionControlMeasure,
  InfectionControlSource,
  PlannerCatalog,
  PlannerVertical,
  PlanningCapability,
  ReviewRequestInput,
  RoomCategory,
  RoomTemplate,
  ServiceCategoryDef,
  ServiceDepartment,
  ServiceDepartmentType,
  ServiceFamily,
  ServicePriceStatus,
  ServiceSpecialty,
  ServiceTemplate,
  StaffingDepartment,
  StaffingLine,
  StaffRole,
  UniversityField,
  UniversityProgram,
  UniversityProgramRoom,
  Zone,
} from "./types";

/**
 * Single content/data-access seam for JoeHealthPlan.
 *
 * Pages and components read through the async functions in this file only.
 * Facilities, capital projects and the planner catalog come from Postgres via
 * Prisma; planning capabilities and contact details remain static copy until
 * they get their own tables.
 *
 * Cached getters use `"use cache"` with an explicit lifetime and tag. Every
 * value they return must be serializable, which is why the mappers convert
 * Postgres `BIGINT` budgets and Prisma records into plain domain objects.
 */

type FacilityRecord = Prisma.FacilityGetPayload<{
  include: { zones: true; projects: true };
}>;
type ProjectRecord = FacilityRecord["projects"][number];
type ZoneRecord = FacilityRecord["zones"][number];
type AssetRecord = Prisma.AssetTemplateGetPayload<Record<string, never>>;
type BedClassRecord = Prisma.BedClassGetPayload<Record<string, never>>;
type RoomRecord = Prisma.RoomTemplateGetPayload<{
  include: { recommendedSetup: true };
}>;
type ServiceTemplateRecord = Prisma.ServiceTemplateGetPayload<{
  include: { specialty: true; department: true };
}>;
type ServiceSpecialtyRecord = Prisma.ServiceSpecialtyGetPayload<
  Record<string, never>
>;
type ServiceDepartmentRecord = Prisma.ServiceDepartmentGetPayload<
  Record<string, never>
>;
type ServiceCategoryRecord = Prisma.ServiceCategoryDefGetPayload<
  Record<string, never>
>;
type PresetRecord = Prisma.BuildingPresetGetPayload<{
  include: {
    floors: true;
    rooms: { include: { assets: true } };
  };
}>;
type InfectionControlRecord = Prisma.InfectionControlMeasureGetPayload<{
  include: { sources: true };
}>;
type InfectionControlSourceRecord = InfectionControlRecord["sources"][number];
type DesignRequirementRecord = Prisma.DesignRequirementGetPayload<{
  include: { sources: true };
}>;
type DesignRequirementSourceRecord = DesignRequirementRecord["sources"][number];
type StaffingDepartmentRecord = Prisma.StaffingDepartmentGetPayload<
  Record<string, never>
>;
type StaffRoleRecord = Prisma.StaffRoleGetPayload<Record<string, never>>;
type StaffingLineRecord = Prisma.StaffingLineGetPayload<Record<string, never>>;
type UniversityFieldRecord = Prisma.UniversityFieldGetPayload<
  Record<string, never>
>;
type UniversityProgramRecord = Prisma.UniversityProgramGetPayload<
  Record<string, never>
>;

const planningCapabilities: PlanningCapability[] = [
  {
    slug: "master-site-planning",
    title: "Master site planning",
    summary:
      "Model site capacity, adjacencies and growth options before committing capital to a direction.",
    icon: "blueprint",
  },
  {
    slug: "zone-planning",
    title: "Zone and department planning",
    summary:
      "Break each site into functional zones and see how space, clinical function and utilization line up.",
    icon: "grid",
  },
  {
    slug: "capacity-utilization",
    title: "Capacity and utilization",
    summary:
      "Track occupancy, operating room utilization and condition ratings to catch the binding constraint early.",
    icon: "gauge",
  },
  {
    slug: "capital-roadmap",
    title: "Capital roadmap",
    summary:
      "One phased program across every site, with budgets, start years and target completion dates.",
    icon: "budget",
  },
  {
    slug: "approvals-compliance",
    title: "Approvals and compliance",
    summary:
      "Keep design, regulatory and accreditation gates visible on the critical path, not discovered late.",
    icon: "clipboard",
  },
  {
    slug: "phased-delivery",
    title: "Phased delivery",
    summary:
      "Sequence concept, design, construction and commissioning so live sites keep operating throughout.",
    icon: "calendar",
  },
];

const contactDetails: ContactDetail[] = [
  { icon: "phone", label: "Planning office", value: "(512) 555-0184" },
  { icon: "mail", label: "Email", value: "planning@joehealthplan.example" },
  { icon: "clock", label: "Hours", value: "Mon–Fri, 8am–6pm CT" },
  { icon: "pin", label: "Office", value: "1201 Rio Grande St, Austin, TX" },
];

function toZone(row: ZoneRecord): Zone {
  return {
    id: row.id,
    name: row.name,
    function: row.function,
    areaSqm: row.areaSqm,
    utilizationPct: row.utilizationPct,
    condition: row.condition as Zone["condition"],
  };
}

function toCapitalProject(row: ProjectRecord): CapitalProject {
  return {
    id: row.id,
    facilitySlug: row.facilitySlug,
    name: row.name,
    category: row.category as CapitalProject["category"],
    phase: row.phase as CapitalProject["phase"],
    // BIGINT in Postgres; safely below Number.MAX_SAFE_INTEGER.
    budgetCents: Number(row.budgetCents),
    startYear: row.startYear,
    targetYear: row.targetYear,
    progressPct: row.progressPct,
    description: row.description,
  };
}

function toFacility(row: FacilityRecord): Facility {
  return {
    slug: row.slug,
    name: row.name,
    type: row.type as Facility["type"],
    status: row.status as Facility["status"],
    city: row.city,
    region: row.region,
    openedYear: row.openedYear,
    siteAreaSqm: row.siteAreaSqm,
    grossFloorAreaSqm: row.grossFloorAreaSqm,
    licensedBeds: row.licensedBeds,
    occupancyPct: row.occupancyPct,
    summary: row.summary,
    serviceLines: row.serviceLines,
    zones: row.zones.map(toZone),
    projects: row.projects.map(toCapitalProject),
  };
}

function toAsset(row: AssetRecord): AssetTemplate {
  return {
    id: row.id,
    name: row.name,
    category: row.category as AssetTemplate["category"],
    description: row.description,
    unitCostCents: row.unitCostCents,
    priceConfidence: row.priceConfidence as AssetTemplate["priceConfidence"],
    priceSourceType: row.priceSourceType ?? undefined,
    priceSourceTitle: row.priceSourceTitle ?? undefined,
    priceSourcePublisher: row.priceSourcePublisher ?? undefined,
    priceSourceUrl: row.priceSourceUrl ?? undefined,
    priceCheckedAt: row.priceCheckedAt
      ? row.priceCheckedAt.toISOString().slice(0, 10)
      : undefined,
    priceBasis: row.priceBasis ?? undefined,
    utilities: row.utilities as AssetTemplate["utilities"],
    roomCategories: row.appliesToAllRooms
      ? "all"
      : (row.roomCategories as RoomCategory[]),
    installation: row.installation as AssetTemplate["installation"],
  };
}

function toRoom(row: RoomRecord): RoomTemplate {
  return {
    id: row.id,
    name: row.name,
    category: row.category as RoomTemplate["category"],
    description: row.description,
    defaultAreaSqm: row.defaultAreaSqm,
    minimumAreaSqm: row.minimumAreaSqm ?? undefined,
    ihfgCode: row.ihfgCode ?? undefined,
    ihfgName: row.ihfgName ?? undefined,
    ihfgUrl: row.ihfgUrl ?? undefined,
    ihfgMatchType:
      (row.ihfgMatchType as RoomTemplate["ihfgMatchType"]) ?? undefined,
    areaConfidence:
      (row.areaConfidence as RoomTemplate["areaConfidence"]) ?? undefined,
    minimumAreaBasis:
      (row.minimumAreaBasis as RoomTemplate["minimumAreaBasis"]) ?? undefined,
    multiBedMinimumAreaPerBedSqm:
      row.multiBedMinimumAreaPerBedSqm ?? undefined,
    bedAreaRuleSource: row.bedAreaRuleSource ?? undefined,
    bedAreaRuleConfidence:
      (row.bedAreaRuleConfidence as RoomTemplate["bedAreaRuleConfidence"]) ??
      undefined,
    patientBeds: row.patientBeds,
    defaultStudentSeats: row.defaultStudentSeats,
    bathroomType: row.bathroomType as RoomTemplate["bathroomType"],
    accessibleBathroom: row.accessibleBathroom,
    accessible: row.accessible,
    defaultBedClassId: row.defaultBedClassId ?? undefined,
    utilities: row.utilities as RoomTemplate["utilities"],
    defaultServiceDepartmentCode:
      row.defaultServiceDepartmentCode ?? undefined,
    defaultStaffingDepartmentId:
      row.defaultStaffingDepartmentId ?? undefined,
    recommendedSetup: row.recommendedSetup.map((asset) => ({
      assetId: asset.assetId,
      quantity: asset.quantity,
    })),
  };
}

function toUniversityField(row: UniversityFieldRecord): UniversityField {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    sortOrder: row.sortOrder,
  };
}

function parseProgramRooms(value: unknown): UniversityProgramRoom[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }
    const candidate = item as Record<string, unknown>;
    if (typeof candidate.templateId !== "string" || !candidate.templateId) {
      return [];
    }
    const quantity =
      typeof candidate.quantity === "number" && Number.isFinite(candidate.quantity)
        ? Math.max(1, Math.floor(candidate.quantity))
        : 1;
    return [{ templateId: candidate.templateId, quantity }];
  });
}

function toUniversityProgram(row: UniversityProgramRecord): UniversityProgram {
  return {
    id: row.id,
    fieldId: row.fieldId,
    name: row.name,
    description: row.description,
    requiredRooms: parseProgramRooms(row.requiredRooms),
    recommendedRooms: parseProgramRooms(row.recommendedRooms),
    sortOrder: row.sortOrder,
  };
}

function toBedClass(row: BedClassRecord): BedClass {
  return {
    id: row.id,
    vertical: row.vertical as PlannerVertical,
    name: row.name,
    shortName: row.shortName,
    group: row.group as BedClass["group"],
    includeInBedCount: row.includeInBedCount,
    unitLabel: row.unitLabel ?? undefined,
    description: row.description ?? undefined,
    sortOrder: row.sortOrder,
  };
}

function toStaffingDepartment(
  row: StaffingDepartmentRecord,
): StaffingDepartment {
  return {
    id: row.id,
    vertical: row.vertical as PlannerVertical,
    name: row.name,
    departmentType:
      row.departmentType as StaffingDepartment["departmentType"],
    description: row.description ?? undefined,
    sortOrder: row.sortOrder,
  };
}

function toStaffRole(row: StaffRoleRecord): StaffRole {
  return {
    id: row.id,
    vertical: row.vertical as PlannerVertical,
    staffType: row.staffType as StaffRole["staffType"],
    discipline: row.discipline as StaffRole["discipline"],
    name: row.name,
    grade: row.grade ?? undefined,
    description: row.description ?? undefined,
    departmentIds: row.departmentIds,
    sortOrder: row.sortOrder,
  };
}

function toStaffingLine(row: StaffingLineRecord): StaffingLine {
  return {
    id: row.id,
    vertical: row.vertical as PlannerVertical,
    departmentId: row.departmentId,
    roleId: row.roleId,
    shiftLabel: row.shiftLabel,
    employmentType: row.employmentType as StaffingLine["employmentType"],
    staffCount: row.staffCount,
    hoursPerShift: row.hoursPerShift,
    shiftsPerWeek: row.shiftsPerWeek,
    notes: row.notes ?? undefined,
    sortOrder: row.sortOrder,
  };
}

function toServiceSpecialty(row: ServiceSpecialtyRecord): ServiceSpecialty {
  return {
    code: row.code,
    name: row.name,
    serviceFamily: row.serviceFamily as ServiceFamily,
    defaultDepartmentType:
      row.defaultDepartmentType as ServiceDepartmentType,
    defaultDepartmentCode: row.defaultDepartmentCode ?? undefined,
    defaultEquipment: row.defaultEquipment ?? undefined,
    subspecialties: row.subspecialties ?? undefined,
    description: row.description ?? undefined,
    commonServices: row.commonServices ?? undefined,
    planningNotes: row.planningNotes ?? undefined,
  };
}

function toServiceDepartment(
  row: ServiceDepartmentRecord,
): ServiceDepartment {
  return {
    code: row.code,
    name: row.name,
    departmentType: row.departmentType as ServiceDepartmentType,
    serviceFamily: row.serviceFamily as ServiceFamily,
    description: row.description ?? undefined,
    typicalServices: row.typicalServices ?? undefined,
    adjacencies: row.adjacencies ?? undefined,
    notes: row.notes ?? undefined,
  };
}

function toServiceCategory(
  row: ServiceCategoryRecord,
): ServiceCategoryDef {
  return {
    name: row.name,
    definition: row.definition,
    examples: row.examples ?? undefined,
    defaultUnit: row.defaultUnit ?? undefined,
    notes: row.notes ?? undefined,
  };
}

function toServiceTemplate(row: ServiceTemplateRecord): ServiceTemplate {
  return {
    id: row.id,
    code: row.id,
    name: row.name,
    category: row.category,
    serviceFamily: row.serviceFamily as ServiceFamily,
    specialtyCode: row.specialtyCode,
    specialty: row.specialty.name,
    subspecialty: row.subspecialty ?? undefined,
    departmentCode: row.departmentCode,
    department: row.department.name,
    departmentType: row.departmentType as ServiceDepartmentType,
    serviceSetting: row.serviceSetting,
    unit: row.unit,
    description: row.description ?? undefined,
    durationMinutes: row.durationMinutes,
    prepInstructions: row.prepInstructions ?? undefined,
    planningUnit: row.planningUnit ?? undefined,
    staffRoles: row.staffRoles ?? undefined,
    equipmentGroup: row.equipmentGroup ?? undefined,
    isClinical: row.isClinical,
    isBillable: row.isBillable,
    priceStatus: row.priceStatus as ServicePriceStatus,
    chargeCode: row.chargeCode ?? undefined,
    chargeAmountEgp: row.chargeAmountEgp,
    chargeCurrency: row.chargeCurrency,
    isRoomBased: row.isRoomBased,
    roomCategories: row.roomCategories as RoomCategory[],
    roomTemplateIds: row.roomTemplateIds,
    arabicName: row.arabicName ?? undefined,
    synonyms: row.synonyms ?? undefined,
    dataQuality: row.dataQuality,
  };
}

function toPreset(row: PresetRecord): BuildingPreset {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    floors: row.floors.map((floor) => floor.name),
    rooms: row.rooms.map((room) => ({
      templateId: room.templateId,
      floorIndex: room.floorIndex,
      ...(room.assets.length
        ? {
            assets: room.assets.map((asset) => ({
              assetId: asset.assetId,
              quantity: asset.quantity,
            })),
          }
        : {}),
    })),
  };
}

function toInfectionControlSource(
  row: InfectionControlSourceRecord,
): InfectionControlSource {
  return {
    sourceId: row.sourceId,
    role: row.role as InfectionControlSource["role"],
    sourceTitle: row.sourceTitle,
    publisher: row.publisher,
    year: row.year,
    url: row.url ?? undefined,
    region: row.region ?? undefined,
    guidanceType:
      row.guidanceType as InfectionControlSource["guidanceType"],
    sectionOrQuote: row.sectionOrQuote ?? undefined,
    verifiedOn: row.verifiedOn.toISOString().slice(0, 10),
    verificationNote: row.verificationNote ?? undefined,
  };
}

function toInfectionControlMeasure(
  row: InfectionControlRecord,
): InfectionControlMeasure {
  return {
    measureId: row.measureId,
    measureKey: row.measureKey,
    vertical: row.vertical as PlannerVertical,
    scope: row.scope as InfectionControlMeasure["scope"],
    scopeId: row.scopeId,
    roomCategory: row.roomCategory as RoomCategory,
    roomName: row.roomName ?? undefined,
    domain: row.domain as InfectionControlMeasure["domain"],
    title: row.title,
    requirement:
      row.requirement as InfectionControlMeasure["requirement"],
    precautionTypes:
      row.precautionTypes as InfectionControlMeasure["precautionTypes"],
    appliesTo: row.appliesTo as InfectionControlMeasure["appliesTo"],
    frequency: row.frequency ?? undefined,
    quantityPerRoom: row.quantityPerRoom,
    quantityBasis:
      (row.quantityBasis as InfectionControlMeasure["quantityBasis"]) ??
      undefined,
    lifecycleStage:
      row.lifecycleStage as InfectionControlMeasure["lifecycleStage"],
    designRequirement: row.designRequirement ?? undefined,
    operationalRequirement: row.operationalRequirement ?? undefined,
    verification: row.verification ?? undefined,
    notes: row.notes ?? undefined,
    confidence: row.confidence as InfectionControlMeasure["confidence"],
    lastVerifiedAt: row.lastVerifiedAt.toISOString().slice(0, 10),
    primarySourceId: row.primarySourceId,
    sources: row.sources.map(toInfectionControlSource),
  };
}

function toDesignRequirementSource(
  row: DesignRequirementSourceRecord,
): DesignRequirementSource {
  return {
    sourceId: row.sourceId,
    role: row.role as DesignRequirementSource["role"],
    sourceTitle: row.sourceTitle,
    publisher: row.publisher,
    year: row.year,
    url: row.url ?? undefined,
    region: row.region ?? undefined,
    guidanceType:
      row.guidanceType as DesignRequirementSource["guidanceType"],
    sectionOrQuote: row.sectionOrQuote ?? undefined,
    verifiedOn: row.verifiedOn.toISOString().slice(0, 10),
    verificationNote: row.verificationNote ?? undefined,
  };
}

function toDesignRequirement(
  row: DesignRequirementRecord,
): DesignRequirement {
  return {
    requirementId: row.requirementId,
    requirementKey: row.requirementKey,
    vertical: row.vertical as PlannerVertical,
    scope: row.scope as DesignRequirement["scope"],
    scopeId: row.scopeId,
    roomCategory: row.roomCategory as RoomCategory,
    roomName: row.roomName ?? undefined,
    section: row.section as DesignRequirement["section"],
    title: row.title,
    requirement: row.requirement,
    level: row.level as DesignRequirement["level"],
    priority: row.priority as DesignRequirement["priority"],
    stage: row.stage as DesignRequirement["stage"],
    appliesTo: row.appliesTo as DesignRequirement["appliesTo"],
    quantity: row.quantity ?? undefined,
    unit: row.unit ?? undefined,
    notes: row.notes ?? undefined,
    confidence: row.confidence as DesignRequirement["confidence"],
    isKey: row.isKey,
    lastVerifiedAt: row.lastVerifiedAt.toISOString().slice(0, 10),
    primarySourceId: row.primarySourceId,
    sortOrder: row.sortOrder,
    sources: row.sources.map(toDesignRequirementSource),
  };
}

const facilityInclude = {
  zones: { orderBy: { sortOrder: "asc" } },
  projects: { orderBy: { sortOrder: "asc" } },
} satisfies Prisma.FacilityInclude;

export async function getFacilities(): Promise<Facility[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("facilities");

  const rows = await prisma.facility.findMany({
    orderBy: { sortOrder: "asc" },
    include: facilityInclude,
  });

  return rows.map(toFacility);
}

export async function getFacilityBySlug(slug: string): Promise<Facility | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("facilities", `facility-${slug}`);

  const row = await prisma.facility.findUnique({
    where: { slug },
    include: facilityInclude,
  });

  return row ? toFacility(row) : null;
}

/** Every capital project across the portfolio, flattened. */
export async function getCapitalProjects(): Promise<CapitalProject[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("facilities", "projects");

  const rows = await prisma.facility.findMany({
    orderBy: { sortOrder: "asc" },
    select: {
      projects: { orderBy: { sortOrder: "asc" } },
    },
  });

  return rows.flatMap((facility) => facility.projects.map(toCapitalProject));
}

export async function getPlanningCapabilities(): Promise<PlanningCapability[]> {
  return structuredClone(planningCapabilities);
}

export async function getContactDetails(): Promise<ContactDetail[]> {
  return structuredClone(contactDetails);
}

/**
 * Persist a contact / review request.
 *
 * This is a mutation, so it is intentionally not wrapped in `"use cache"`.
 * Validation happens in the Server Action before this function is called.
 */
export async function createReviewRequest(
  input: ReviewRequestInput,
): Promise<{ id: string }> {
  return prisma.reviewRequest.create({
    data: {
      name: input.name,
      email: input.email,
      facility: input.facility,
      topic: input.topic,
      message: input.message,
    },
    select: { id: true },
  });
}

/**
 * Catalog for the virtual building planner.
 *
 * Assets, room templates and example buildings live in separate tables. The
 * mapper rebuilds the `PlannerCatalog` shape, including the `assets` override
 * that is only present on some preset rooms.
 */
export async function getPlannerCatalog(
  vertical: PlannerVertical = "healthcare",
): Promise<PlannerCatalog> {
  "use cache";
  cacheLife("hours");
  cacheTag("planner-catalog", `planner-catalog-${vertical}`);

  const where = { vertical };
  const isHealthcare = vertical === "healthcare";
  const isUniversities = vertical === "universities";

  const [
    assetRows,
    bedClassRows,
    roomRows,
    presetRows,
    serviceRows,
    specialtyRows,
    departmentRows,
    serviceCategoryRows,
    staffingDepartmentRows,
    staffRoleRows,
    staffingLineRows,
    infectionControlRows,
    designRequirementRows,
    universityFieldRows,
    universityProgramRows,
  ] = await Promise.all([
    prisma.assetTemplate.findMany({
      where,
      orderBy: { sortOrder: "asc" },
    }),
    prisma.bedClass.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.roomTemplate.findMany({
      where,
      orderBy: { sortOrder: "asc" },
      include: {
        recommendedSetup: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.buildingPreset.findMany({
      where,
      orderBy: { sortOrder: "asc" },
      include: {
        floors: { orderBy: { index: "asc" } },
        rooms: {
          orderBy: { sortOrder: "asc" },
          include: { assets: { orderBy: { sortOrder: "asc" } } },
        },
      },
    }),
    isHealthcare
      ? prisma.serviceTemplate.findMany({
          where: { vertical, isActive: true },
          orderBy: [{ departmentCode: "asc" }, { sortOrder: "asc" }],
          include: { specialty: true, department: true },
        })
      : Promise.resolve([] as ServiceTemplateRecord[]),
    isHealthcare
      ? prisma.serviceSpecialty.findMany({
          orderBy: { sortOrder: "asc" },
        })
      : Promise.resolve([] as ServiceSpecialtyRecord[]),
    isHealthcare
      ? prisma.serviceDepartment.findMany({
          orderBy: { sortOrder: "asc" },
        })
      : Promise.resolve([] as ServiceDepartmentRecord[]),
    isHealthcare
      ? prisma.serviceCategoryDef.findMany({
          orderBy: { sortOrder: "asc" },
        })
      : Promise.resolve([] as ServiceCategoryRecord[]),
    prisma.staffingDepartment.findMany({
      where,
      orderBy: { sortOrder: "asc" },
    }),
    prisma.staffRole.findMany({
      where,
      orderBy: { sortOrder: "asc" },
    }),
    prisma.staffingLine.findMany({
      where,
      orderBy: [{ departmentId: "asc" }, { sortOrder: "asc" }],
    }),
    isHealthcare
      ? prisma.infectionControlMeasure.findMany({
          where,
          orderBy: { sortOrder: "asc" },
          include: {
            sources: {
              orderBy: [{ role: "asc" }, { sourceId: "asc" }],
            },
          },
        })
      : Promise.resolve([] as InfectionControlRecord[]),
    isHealthcare
      ? prisma.designRequirement.findMany({
          where,
          orderBy: [{ scope: "asc" }, { sortOrder: "asc" }],
          include: {
            sources: {
              orderBy: [{ role: "asc" }, { sourceId: "asc" }],
            },
          },
        })
      : Promise.resolve([] as DesignRequirementRecord[]),
    isUniversities
      ? prisma.universityField.findMany({
          orderBy: { sortOrder: "asc" },
        })
      : Promise.resolve([] as UniversityFieldRecord[]),
    isUniversities
      ? prisma.universityProgram.findMany({
          orderBy: { sortOrder: "asc" },
        })
      : Promise.resolve([] as UniversityProgramRecord[]),
  ]);

  return {
    vertical,
    assetTemplates: assetRows.map(toAsset),
    bedClasses: bedClassRows.map(toBedClass),
    roomTemplates: roomRows.map(toRoom),
    buildingPresets: presetRows.map(toPreset),
    serviceTemplates: serviceRows.map(toServiceTemplate),
    serviceSpecialties: specialtyRows.map(toServiceSpecialty),
    serviceDepartments: departmentRows.map(toServiceDepartment),
    serviceCategories: serviceCategoryRows.map(toServiceCategory),
    staffingDepartments: staffingDepartmentRows.map(toStaffingDepartment),
    staffRoles: staffRoleRows.map(toStaffRole),
    staffingLines: staffingLineRows.map(toStaffingLine),
    infectionControlMeasures: infectionControlRows.map(
      toInfectionControlMeasure,
    ),
    designRequirements: designRequirementRows.map(toDesignRequirement),
    universityFields: universityFieldRows.map(toUniversityField),
    universityPrograms: universityProgramRows.map(toUniversityProgram),
  };
}
