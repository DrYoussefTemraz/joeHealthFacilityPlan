import { FULL_TIME_WEEKLY_HOURS } from "@/lib/staffing-data/constants";
import type {
  BuildingPlan,
  PlannerCatalog,
  PlannerVertical,
  StaffDiscipline,
  StaffEmploymentType,
  StaffingDepartment,
  StaffingDepartmentType,
  StaffingLine,
  StaffType,
} from "@/lib/types";

export const FULL_TIME_WEEK_HOURS = FULL_TIME_WEEKLY_HOURS;

export interface StaffingLineBreakdown {
  lineId: string;
  shiftLabel: string;
  employmentType: StaffEmploymentType;
  notes?: string;
  staffCount: number;
  baselineStaffCount: number;
  isOverridden: boolean;
  hoursPerShift: number;
  shiftsPerWeek: number;
  weeklyHours: number;
  fte: number;
}

export interface StaffingRoleGroup {
  roleId: string;
  roleName: string;
  staffType: StaffType;
  discipline: StaffDiscipline;
  headcount: number;
  weeklyHours: number;
  fte: number;
  lines: StaffingLineBreakdown[];
}

export interface StaffingDepartmentSummary {
  departmentId: string;
  departmentName: string;
  departmentType: StaffingDepartmentType;
  roomCount: number;
  isManuallyIncluded: boolean;
  medicalHeadcount: number;
  nonMedicalHeadcount: number;
  headcount: number;
  weeklyHours: number;
  fte: number;
  roles: StaffingRoleGroup[];
  lineIds: string[];
  hasOverrides: boolean;
  hasBaselineLines: boolean;
}

export interface StaffingSummary {
  vertical: PlannerVertical;
  departments: StaffingDepartmentSummary[];
  availableDepartments: StaffingDepartment[];
  totalHeadcount: number;
  totalFte: number;
  totalWeeklyHours: number;
  medicalHeadcount: number;
  nonMedicalHeadcount: number;
  departmentCount: number;
  roleCount: number;
  lineCount: number;
  roomCount: number;
  unassignedRoomCount: number;
  includedDepartmentCount: number;
}

function groupLinesByDepartment(
  lines: StaffingLine[],
): Map<string, StaffingLine[]> {
  const grouped = new Map<string, StaffingLine[]>();

  for (const line of lines) {
    const existing = grouped.get(line.departmentId);
    if (existing) {
      existing.push(line);
    } else {
      grouped.set(line.departmentId, [line]);
    }
  }

  for (const departmentLines of grouped.values()) {
    departmentLines.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  return grouped;
}

/**
 * Builds the HR tab from placed rooms, manual department inclusions and the
 * per-plan staff-count overrides. All money-free, pure calculation so the UI
 * never duplicates FTE logic.
 */
export function summarizeStaffing(
  building: BuildingPlan,
  catalog: PlannerCatalog,
): StaffingSummary {
  const templates = new Map(
    catalog.roomTemplates.map((template) => [template.id, template]),
  );
  const departments = new Map(
    catalog.staffingDepartments.map((department) => [
      department.id,
      department,
    ]),
  );
  const roles = new Map(catalog.staffRoles.map((role) => [role.id, role]));
  const linesByDepartment = groupLinesByDepartment(catalog.staffingLines);
  const overrides = building.staffing?.lineStaffCounts ?? {};

  const roomCountByDepartment = new Map<string, number>();
  let unassignedRoomCount = 0;

  for (const room of building.rooms) {
    const template = templates.get(room.templateId);
    const departmentId =
      room.staffingDepartmentId ?? template?.defaultStaffingDepartmentId;

    if (!departmentId || !departments.has(departmentId)) {
      unassignedRoomCount += 1;
      continue;
    }

    roomCountByDepartment.set(
      departmentId,
      (roomCountByDepartment.get(departmentId) ?? 0) + 1,
    );
  }

  const manualDepartmentIds = new Set(
    (building.staffing?.includedDepartmentIds ?? []).filter((departmentId) =>
      departments.has(departmentId),
    ),
  );

  const includedDepartmentIds = new Set<string>([
    ...roomCountByDepartment.keys(),
    ...manualDepartmentIds,
  ]);

  const departmentSummaries: StaffingDepartmentSummary[] = [];

  for (const department of catalog.staffingDepartments) {
    if (!includedDepartmentIds.has(department.id)) {
      continue;
    }

    const departmentLines = (linesByDepartment.get(department.id) ?? []).filter(
      (line) => roles.has(line.roleId),
    );
    const roleGroups = new Map<string, StaffingRoleGroup>();
    let hasOverrides = false;

    for (const line of departmentLines) {
      const role = roles.get(line.roleId);
      if (!role) {
        continue;
      }

      const override = overrides[line.id];
      const isOverridden =
        typeof override === "number" && Number.isFinite(override);
      if (isOverridden) {
        hasOverrides = true;
      }

      const staffCount = isOverridden ? Math.max(0, override) : line.staffCount;
      const weeklyHours =
        staffCount * line.hoursPerShift * line.shiftsPerWeek;
      const fte = weeklyHours / FULL_TIME_WEEKLY_HOURS;

      const existing = roleGroups.get(role.id);
      if (existing) {
        existing.headcount += staffCount;
        existing.weeklyHours += weeklyHours;
        existing.fte += fte;
        existing.lines.push({
          lineId: line.id,
          shiftLabel: line.shiftLabel,
          employmentType: line.employmentType,
          notes: line.notes,
          staffCount,
          baselineStaffCount: line.staffCount,
          isOverridden,
          hoursPerShift: line.hoursPerShift,
          shiftsPerWeek: line.shiftsPerWeek,
          weeklyHours,
          fte,
        });
      } else {
        roleGroups.set(role.id, {
          roleId: role.id,
          roleName: role.name,
          staffType: role.staffType,
          discipline: role.discipline,
          headcount: staffCount,
          weeklyHours,
          fte,
          lines: [
            {
              lineId: line.id,
              shiftLabel: line.shiftLabel,
              employmentType: line.employmentType,
              notes: line.notes,
              staffCount,
              baselineStaffCount: line.staffCount,
              isOverridden,
              hoursPerShift: line.hoursPerShift,
              shiftsPerWeek: line.shiftsPerWeek,
              weeklyHours,
              fte,
            },
          ],
        });
      }
    }

    const roleList = [...roleGroups.values()].sort((a, b) => {
      const roleA = roles.get(a.roleId);
      const roleB = roles.get(b.roleId);
      return (roleA?.sortOrder ?? 0) - (roleB?.sortOrder ?? 0);
    });

    const headcount = roleList.reduce(
      (total, role) => total + role.headcount,
      0,
    );
    const weeklyHours = roleList.reduce(
      (total, role) => total + role.weeklyHours,
      0,
    );
    const medicalHeadcount = roleList
      .filter((role) => role.staffType === "medical")
      .reduce((total, role) => total + role.headcount, 0);

    departmentSummaries.push({
      departmentId: department.id,
      departmentName: department.name,
      departmentType: department.departmentType,
      roomCount: roomCountByDepartment.get(department.id) ?? 0,
      isManuallyIncluded: manualDepartmentIds.has(department.id),
      medicalHeadcount,
      nonMedicalHeadcount: headcount - medicalHeadcount,
      headcount,
      weeklyHours,
      fte: weeklyHours / FULL_TIME_WEEKLY_HOURS,
      roles: roleList,
      lineIds: departmentLines.map((line) => line.id),
      hasOverrides,
      hasBaselineLines: departmentLines.length > 0,
    });
  }

  departmentSummaries.sort((a, b) => {
    const departmentA = departments.get(a.departmentId);
    const departmentB = departments.get(b.departmentId);
    return (departmentA?.sortOrder ?? 0) - (departmentB?.sortOrder ?? 0);
  });

  const totalHeadcount = departmentSummaries.reduce(
    (total, department) => total + department.headcount,
    0,
  );
  const totalWeeklyHours = departmentSummaries.reduce(
    (total, department) => total + department.weeklyHours,
    0,
  );
  const medicalHeadcount = departmentSummaries.reduce(
    (total, department) => total + department.medicalHeadcount,
    0,
  );
  const roleIds = new Set<string>();
  let lineCount = 0;
  for (const department of departmentSummaries) {
    lineCount += department.lineIds.length;
    for (const role of department.roles) {
      roleIds.add(role.roleId);
    }
  }

  const availableDepartments = catalog.staffingDepartments.filter(
    (department) => !includedDepartmentIds.has(department.id),
  );

  return {
    vertical: catalog.vertical,
    departments: departmentSummaries,
    availableDepartments,
    totalHeadcount,
    totalFte: totalWeeklyHours / FULL_TIME_WEEKLY_HOURS,
    totalWeeklyHours,
    medicalHeadcount,
    nonMedicalHeadcount: totalHeadcount - medicalHeadcount,
    departmentCount: departmentSummaries.length,
    roleCount: roleIds.size,
    lineCount,
    roomCount: building.rooms.length - unassignedRoomCount,
    unassignedRoomCount,
    includedDepartmentCount: manualDepartmentIds.size,
  };
}
