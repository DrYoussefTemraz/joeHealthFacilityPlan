import type {
  StaffingDepartment,
  StaffingLine,
  StaffRole,
} from "@/lib/types";

import { healthcareStaffingDepartments } from "./healthcare-departments";
import { healthcareStaffingLines } from "./healthcare-lines";
import { healthcareStaffRoles } from "./healthcare-roles";
import { hospitalityStaffingDepartments } from "./hospitality-departments";
import { hospitalityStaffingLines } from "./hospitality-lines";
import { hospitalityStaffRoles } from "./hospitality-roles";
import type { StaffingCatalogData } from "./types";
import { universityStaffingDepartments } from "./university-departments";
import { universityStaffingLines } from "./university-lines";
import { universityStaffRoles } from "./university-roles";

function withOrder<T>(items: T[]): Array<T & { sortOrder: number }> {
  return items.map((item, index) => ({ ...item, sortOrder: index }));
}

export const healthcareStaffingCatalog: StaffingCatalogData = {
  vertical: "healthcare",
  departments: withOrder(
    healthcareStaffingDepartments,
  ) as StaffingDepartment[],
  roles: withOrder(healthcareStaffRoles) as StaffRole[],
  lines: withOrder(healthcareStaffingLines) as StaffingLine[],
};

export const hospitalityStaffingCatalog: StaffingCatalogData = {
  vertical: "hospitality",
  departments: withOrder(
    hospitalityStaffingDepartments,
  ) as StaffingDepartment[],
  roles: withOrder(hospitalityStaffRoles) as StaffRole[],
  lines: withOrder(hospitalityStaffingLines) as StaffingLine[],
};

export const universityStaffingCatalog: StaffingCatalogData = {
  vertical: "universities",
  departments: withOrder(
    universityStaffingDepartments,
  ) as StaffingDepartment[],
  roles: withOrder(universityStaffRoles) as StaffRole[],
  lines: withOrder(universityStaffingLines) as StaffingLine[],
};

export { FULL_TIME_WEEKLY_HOURS } from "./constants";
export {
  ROOM_STAFFING_DEPARTMENT,
} from "./room-map";
export {
  assertValidStaffingCatalog,
  staffingLineFte,
  validateStaffingCatalog,
} from "./validation";
export type { StaffingCatalogData } from "./types";
