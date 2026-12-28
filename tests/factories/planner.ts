import type {
  BuildingPlan,
  ExternalOxygenTank,
  Floor,
  PlacedRoom,
  PlannerCatalog,
  PlannerVertical,
  RoomTemplate,
  SitePlan,
  StaffingDepartment,
  StaffingLine,
  StaffRole,
} from "@/lib/types";

export const DEFAULT_SITE: SitePlan = {
  landAreaSqm: 0,
  footprintPercent: 0,
  allowedFloorCount: 0,
  futureExtensionPercent: 0,
  accessibleParkingSpaces: 0,
};

export function makeFloor(overrides: Partial<Floor> = {}): Floor {
  return {
    id: "floor-ground",
    name: "Ground floor",
    level: 0,
    kind: "ground",
    grossAreaSqm: 0,
    nonRoomAreas: [],
    ...overrides,
  };
}

export function makeRoom(overrides: Partial<PlacedRoom> = {}): PlacedRoom {
  return {
    id: "room-1",
    templateId: "room-er",
    name: "Emergency room 1",
    floorId: "floor-ground",
    areaSqm: 40,
    assets: [],
    services: [],
    ...overrides,
  };
}

export function makeBuildingPlan(
  overrides: Partial<BuildingPlan> = {},
): BuildingPlan {
  return {
    name: "Test building",
    site: { ...DEFAULT_SITE },
    floors: [makeFloor()],
    rooms: [],
    staffing: { includedDepartmentIds: [], lineStaffCounts: {} },
    university: { selectedProgramIds: [] },
    actionFlow: { nodes: [], edges: [] },
    ...overrides,
  };
}

export function makeSite(overrides: Partial<SitePlan> = {}): SitePlan {
  return { ...DEFAULT_SITE, ...overrides };
}

export function makeExternalTank(
  overrides: Partial<ExternalOxygenTank> = {},
): ExternalOxygenTank {
  return { volumeL: 6000, areaSqm: 30, ...overrides };
}

export function makeRoomTemplate(
  overrides: Partial<RoomTemplate> = {},
): RoomTemplate {
  return {
    id: "room-er",
    name: "Emergency room",
    category: "emergency-trauma",
    description: "Test emergency room",
    defaultAreaSqm: 40,
    patientBeds: 1,
    utilities: [],
    recommendedSetup: [],
    ...overrides,
  };
}

export function makeStaffingDepartment(
  overrides: Partial<StaffingDepartment> = {},
): StaffingDepartment {
  return {
    id: "dept-clinical",
    vertical: "healthcare",
    name: "Emergency clinical",
    departmentType: "clinical",
    sortOrder: 1,
    ...overrides,
  };
}

export function makeStaffRole(overrides: Partial<StaffRole> = {}): StaffRole {
  return {
    id: "role-doctor",
    vertical: "healthcare",
    staffType: "medical",
    discipline: "physician",
    name: "Emergency physician",
    departmentIds: ["dept-clinical"],
    sortOrder: 1,
    ...overrides,
  };
}

export function makeStaffingLine(
  overrides: Partial<StaffingLine> = {},
): StaffingLine {
  return {
    id: "line-doc-day",
    vertical: "healthcare",
    departmentId: "dept-clinical",
    roleId: "role-doctor",
    shiftLabel: "Day",
    employmentType: "full-time",
    staffCount: 2,
    hoursPerShift: 12,
    shiftsPerWeek: 7,
    sortOrder: 1,
    ...overrides,
  };
}

export function makeCatalog(
  vertical: PlannerVertical = "healthcare",
  overrides: Partial<PlannerCatalog> = {},
): PlannerCatalog {
  return {
    vertical,
    roomTemplates: [],
    assetTemplates: [],
    bedClasses: [],
    buildingPresets: [],
    serviceTemplates: [],
    serviceSpecialties: [],
    serviceDepartments: [],
    serviceCategories: [],
    staffingDepartments: [],
    staffRoles: [],
    staffingLines: [],
    infectionControlMeasures: [],
    designRequirements: [],
    egyCodeRoomSpecs: [],
    egyCodeGeneralRules: [],
    egyCodeFinishes: [],
    universityFields: [],
    universityPrograms: [],
    ...overrides,
  };
}
