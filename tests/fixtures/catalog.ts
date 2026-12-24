import type { PlannerCatalog } from "@/lib/types";

import {
  makeCatalog,
  makeRoomTemplate,
  makeStaffingDepartment,
  makeStaffingLine,
  makeStaffRole,
} from "../factories/planner";

/**
 * Small deterministic staffing catalog:
 * - dept-clinical: one physician line (2 staff × 12 h × 7 shifts = 3.5 FTE)
 *   and one nurse line (4 × 12 × 3 = 3 FTE)
 * - dept-support: one administration line (1 × 8 × 5 = 0.833… FTE)
 * - room-er defaults to dept-clinical; room-office to dept-support;
 *   room-unassigned has no default department.
 */
export function makeStaffingCatalog(
  overrides: Partial<PlannerCatalog> = {},
): PlannerCatalog {
  return makeCatalog("healthcare", {
    staffingDepartments: [
      makeStaffingDepartment({
        id: "dept-clinical",
        name: "Emergency clinical",
        departmentType: "clinical",
        sortOrder: 1,
      }),
      makeStaffingDepartment({
        id: "dept-support",
        name: "Administration",
        departmentType: "administrative",
        sortOrder: 2,
      }),
    ],
    staffRoles: [
      makeStaffRole({
        id: "role-doctor",
        name: "Emergency physician",
        staffType: "medical",
        discipline: "physician",
        departmentIds: ["dept-clinical"],
        sortOrder: 1,
      }),
      makeStaffRole({
        id: "role-nurse",
        name: "Emergency nurse",
        staffType: "medical",
        discipline: "nurse",
        departmentIds: ["dept-clinical"],
        sortOrder: 2,
      }),
      makeStaffRole({
        id: "role-admin",
        name: "Administrator",
        staffType: "non-medical",
        discipline: "administration",
        departmentIds: ["dept-support"],
        sortOrder: 3,
      }),
    ],
    staffingLines: [
      makeStaffingLine({
        id: "line-doc-day",
        departmentId: "dept-clinical",
        roleId: "role-doctor",
        staffCount: 2,
        hoursPerShift: 12,
        shiftsPerWeek: 7,
        sortOrder: 1,
      }),
      makeStaffingLine({
        id: "line-nurse-day",
        departmentId: "dept-clinical",
        roleId: "role-nurse",
        staffCount: 4,
        hoursPerShift: 12,
        shiftsPerWeek: 3,
        sortOrder: 2,
      }),
      makeStaffingLine({
        id: "line-admin-day",
        departmentId: "dept-support",
        roleId: "role-admin",
        staffCount: 1,
        hoursPerShift: 8,
        shiftsPerWeek: 5,
        sortOrder: 3,
      }),
    ],
    roomTemplates: [
      makeRoomTemplate({
        id: "room-er",
        name: "Emergency room",
        defaultStaffingDepartmentId: "dept-clinical",
        patientBeds: 2,
      }),
      makeRoomTemplate({
        id: "room-office",
        name: "Office",
        category: "administrative-staff",
        defaultStaffingDepartmentId: "dept-support",
        patientBeds: 0,
      }),
      makeRoomTemplate({
        id: "room-unassigned",
        name: "Unassigned room",
        defaultStaffingDepartmentId: undefined,
        patientBeds: 0,
      }),
    ],
    ...overrides,
  });
}
