import type {
  PlannerVertical,
  StaffingDepartment,
  StaffingLine,
  StaffRole,
} from "@/lib/types";

export type StaffingDepartmentSeed = Omit<StaffingDepartment, "sortOrder">;
export type StaffRoleSeed = Omit<StaffRole, "sortOrder">;
export type StaffingLineSeed = Omit<StaffingLine, "sortOrder">;

export interface StaffingCatalogData {
  vertical: PlannerVertical;
  departments: StaffingDepartment[];
  roles: StaffRole[];
  lines: StaffingLine[];
}
