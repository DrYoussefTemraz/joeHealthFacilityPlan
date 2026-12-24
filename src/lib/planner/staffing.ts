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

export interface StaffingRoomRef {
  roomId: string;
  roomName: string;
  floorId: string;
  floorName: string;
  /** Template default shown when the room has no explicit department override. */
  templateDefaultDepartmentName?: string;
  /** True when the room uses its template default instead of an override. */
  usesTemplateDefault: boolean;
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
  rooms: StaffingRoomRef[];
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
  unassignedRooms: StaffingRoomRef[];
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
 * Builds the staffing step and review overview from placed rooms, manual
 * department inclusions and the per-plan staff-count overrides. All
 * money-free, pure calculation so the UI never duplicates FTE logic.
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
  const sortedFloors = [...building.floors].sort(
    (a, b) => a.level - b.level,
  );
  const floorById = new Map(sortedFloors.map((floor) => [floor.id, floor]));
  const floorOrder = new Map(
    sortedFloors.map((floor, index) => [floor.id, index]),
  );

  function sortRooms(rooms: StaffingRoomRef[]): StaffingRoomRef[] {
    return [...rooms].sort((a, b) => {
      const floorDelta =
        (floorOrder.get(a.floorId) ?? Number.MAX_SAFE_INTEGER) -
        (floorOrder.get(b.floorId) ?? Number.MAX_SAFE_INTEGER);
      if (floorDelta !== 0) {
        return floorDelta;
      }
      return a.roomName.localeCompare(b.roomName);
    });
  }

  const roomsByDepartment = new Map<string, StaffingRoomRef[]>();
  const unassignedRooms: StaffingRoomRef[] = [];

  for (const room of building.rooms) {
    const template = templates.get(room.templateId);
    const departmentId =
      room.staffingDepartmentId ?? template?.defaultStaffingDepartmentId;
    const floor = floorById.get(room.floorId);
    const defaultDepartmentId = template?.defaultStaffingDepartmentId;
    const defaultDepartmentName =
      defaultDepartmentId && departments.has(defaultDepartmentId)
        ? departments.get(defaultDepartmentId)?.name
        : undefined;
    const roomRef: StaffingRoomRef = {
      roomId: room.id,
      roomName: room.name,
      floorId: room.floorId,
      floorName: floor?.name ?? "Unassigned floor",
      templateDefaultDepartmentName: defaultDepartmentName,
      usesTemplateDefault: !room.staffingDepartmentId,
    };

    if (!departmentId || !departments.has(departmentId)) {
      unassignedRooms.push(roomRef);
      continue;
    }

    const existing = roomsByDepartment.get(departmentId);
    if (existing) {
      existing.push(roomRef);
    } else {
      roomsByDepartment.set(departmentId, [roomRef]);
    }
  }

  for (const [departmentId, departmentRooms] of roomsByDepartment) {
    roomsByDepartment.set(departmentId, sortRooms(departmentRooms));
  }
  const sortedUnassignedRooms = sortRooms(unassignedRooms);
  const roomCountByDepartment = new Map<string, number>();
  for (const [departmentId, departmentRooms] of roomsByDepartment) {
    roomCountByDepartment.set(departmentId, departmentRooms.length);
  }
  const unassignedRoomCount = sortedUnassignedRooms.length;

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

    const departmentRooms = roomsByDepartment.get(department.id) ?? [];
    departmentSummaries.push({
      departmentId: department.id,
      departmentName: department.name,
      departmentType: department.departmentType,
      roomCount: departmentRooms.length,
      rooms: departmentRooms,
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
    unassignedRooms: sortedUnassignedRooms,
    includedDepartmentCount: manualDepartmentIds.size,
  };
}
