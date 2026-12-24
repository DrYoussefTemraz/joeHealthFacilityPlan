import type { RoomTemplate, StaffDiscipline, StaffType } from "@/lib/types";

import {
  FULL_TIME_WEEKLY_HOURS,
  HEALTHCARE_DEPARTMENT_TYPES,
  HEALTHCARE_MEDICAL_DISCIPLINES,
  HEALTHCARE_NON_MEDICAL_DISCIPLINES,
  HOSPITALITY_DEPARTMENT_TYPES,
  HOSPITALITY_DISCIPLINES,
  STAFF_TYPES,
  UNIVERSITY_ACADEMIC_DISCIPLINES,
  UNIVERSITY_DEPARTMENT_TYPES,
  UNIVERSITY_DISCIPLINES,
} from "./constants";
import type { StaffingCatalogData } from "./types";

function duplicateIds(items: Array<{ id: string }>, label: string): string[] {
  const seen = new Set<string>();
  const errors: string[] = [];

  for (const item of items) {
    if (seen.has(item.id)) {
      errors.push(`${label} id "${item.id}" is duplicated`);
    }
    seen.add(item.id);
  }

  return errors;
}

function duplicateNames(
  items: Array<{ name: string }>,
  label: string,
): string[] {
  const seen = new Set<string>();
  const errors: string[] = [];

  for (const item of items) {
    const key = item.name.trim().toLowerCase();
    if (seen.has(key)) {
      errors.push(`${label} name "${item.name}" is duplicated`);
    }
    seen.add(key);
  }

  return errors;
}

export function staffingLineFte(line: {
  staffCount: number;
  hoursPerShift: number;
  shiftsPerWeek: number;
}): { weeklyHours: number; fte: number } {
  const weeklyHours =
    line.staffCount * line.hoursPerShift * line.shiftsPerWeek;

  return {
    weeklyHours,
    fte: weeklyHours / FULL_TIME_WEEKLY_HOURS,
  };
}

export function validateStaffingCatalog(
  catalog: StaffingCatalogData,
  roomTemplates: RoomTemplate[],
  roomDepartmentMap: Record<string, string>,
): string[] {
  const errors: string[] = [];
  const isHealthcare = catalog.vertical === "healthcare";
  const isHospitality = catalog.vertical === "hospitality";
  const isUniversity = catalog.vertical === "universities";
  const allowedDepartmentTypes = isHealthcare
    ? HEALTHCARE_DEPARTMENT_TYPES
    : isHospitality
      ? HOSPITALITY_DEPARTMENT_TYPES
      : UNIVERSITY_DEPARTMENT_TYPES;
  const allowedDisciplines: StaffDiscipline[] = isHealthcare
    ? [...HEALTHCARE_MEDICAL_DISCIPLINES, ...HEALTHCARE_NON_MEDICAL_DISCIPLINES]
    : isHospitality
      ? HOSPITALITY_DISCIPLINES
      : UNIVERSITY_DISCIPLINES;

  errors.push(...duplicateIds(catalog.departments, "Department"));
  errors.push(...duplicateIds(catalog.roles, "Role"));
  errors.push(...duplicateIds(catalog.lines, "Staffing line"));
  errors.push(...duplicateNames(catalog.departments, "Department"));
  errors.push(...duplicateNames(catalog.roles, "Role"));

  const departmentIds = new Set<string>();
  for (const department of catalog.departments) {
    departmentIds.add(department.id);

    if (department.vertical !== catalog.vertical) {
      errors.push(
        `Department "${department.id}" uses vertical "${department.vertical}" in the ${catalog.vertical} catalog`,
      );
    }

    if (!allowedDepartmentTypes.includes(department.departmentType)) {
      errors.push(
        `Department "${department.id}" uses department type "${department.departmentType}" which is not valid for ${catalog.vertical}`,
      );
    }

    if (!department.name.trim()) {
      errors.push(`Department "${department.id}" has no name`);
    }
  }

  const roleIds = new Set<string>();
  for (const role of catalog.roles) {
    roleIds.add(role.id);

    if (role.vertical !== catalog.vertical) {
      errors.push(
        `Role "${role.id}" uses vertical "${role.vertical}" in the ${catalog.vertical} catalog`,
      );
    }

    if (!STAFF_TYPES.includes(role.staffType as StaffType)) {
      errors.push(`Role "${role.id}" has an invalid staff type`);
    }

    if (!allowedDisciplines.includes(role.discipline)) {
      errors.push(
        `Role "${role.id}" uses discipline "${role.discipline}" which is not valid for ${catalog.vertical}`,
      );
    }

    if (isHospitality && role.staffType !== "non-medical") {
      errors.push(`Hotel role "${role.id}" must be non-medical`);
    }

    if (isUniversity) {
      const expectedStaffType = UNIVERSITY_ACADEMIC_DISCIPLINES.includes(
        role.discipline,
      )
        ? "academic"
        : "non-medical";
      if (role.staffType !== expectedStaffType) {
        errors.push(
          `Role "${role.id}" discipline "${role.discipline}" should use staff type "${expectedStaffType}"`,
        );
      }
    }

    if (isHealthcare) {
      const expectedStaffType = HEALTHCARE_MEDICAL_DISCIPLINES.includes(
        role.discipline,
      )
        ? "medical"
        : "non-medical";
      if (role.staffType !== expectedStaffType) {
        errors.push(
          `Role "${role.id}" discipline "${role.discipline}" should use staff type "${expectedStaffType}"`,
        );
      }
    }

    if (role.departmentIds.length === 0) {
      errors.push(`Role "${role.id}" has no applicable departments`);
    }

    for (const departmentId of role.departmentIds) {
      if (!departmentIds.has(departmentId)) {
        errors.push(
          `Role "${role.id}" references unknown department "${departmentId}"`,
        );
      }
    }
  }

  const lineIds = new Set<string>();
  for (const line of catalog.lines) {
    if (lineIds.has(line.id)) {
      errors.push(`Staffing line "${line.id}" is duplicated`);
    }
    lineIds.add(line.id);

    if (line.vertical !== catalog.vertical) {
      errors.push(
        `Staffing line "${line.id}" uses vertical "${line.vertical}" in the ${catalog.vertical} catalog`,
      );
    }

    if (!departmentIds.has(line.departmentId)) {
      errors.push(
        `Staffing line "${line.id}" references unknown department "${line.departmentId}"`,
      );
    }

    if (!roleIds.has(line.roleId)) {
      errors.push(
        `Staffing line "${line.id}" references unknown role "${line.roleId}"`,
      );
    }

    const role = catalog.roles.find((item) => item.id === line.roleId);
    if (role && !role.departmentIds.includes(line.departmentId)) {
      errors.push(
        `Role "${role.id}" is not applicable to department "${line.departmentId}"`,
      );
    }

    if (!line.shiftLabel.trim()) {
      errors.push(`Staffing line "${line.id}" has no shift label`);
    }

    if (
      !Number.isInteger(line.staffCount) ||
      line.staffCount < 0 ||
      line.staffCount > 10_000
    ) {
      errors.push(
        `Staffing line "${line.id}" has an invalid staff count "${line.staffCount}"`,
      );
    }

    if (
      !Number.isFinite(line.hoursPerShift) ||
      line.hoursPerShift <= 0 ||
      line.hoursPerShift > 24
    ) {
      errors.push(
        `Staffing line "${line.id}" has invalid hours per shift "${line.hoursPerShift}"`,
      );
    }

    if (
      !Number.isFinite(line.shiftsPerWeek) ||
      line.shiftsPerWeek < 0 ||
      line.shiftsPerWeek > 7
    ) {
      errors.push(
        `Staffing line "${line.id}" has invalid shifts per week "${line.shiftsPerWeek}"`,
      );
    }

    const { fte } = staffingLineFte(line);
    if (!Number.isFinite(fte)) {
      errors.push(`Staffing line "${line.id}" produces a non-finite FTE`);
    }
  }

  for (const room of roomTemplates) {
    const departmentId = roomDepartmentMap[room.id];

    if (!departmentId) {
      errors.push(
        `Room "${room.id}" has no staffing department mapping`,
      );
      continue;
    }

    if (!departmentIds.has(departmentId)) {
      errors.push(
        `Room "${room.id}" maps to staffing department "${departmentId}" which does not exist in the ${catalog.vertical} catalog`,
      );
    }
  }

  return errors;
}

export function assertValidStaffingCatalog(
  catalog: StaffingCatalogData,
  roomTemplates: RoomTemplate[],
  roomDepartmentMap: Record<string, string>,
): void {
  const errors = validateStaffingCatalog(
    catalog,
    roomTemplates,
    roomDepartmentMap,
  );

  if (errors.length > 0) {
    throw new Error(
      `Invalid ${catalog.vertical} staffing catalog:\n- ${errors.join("\n- ")}`,
    );
  }
}
