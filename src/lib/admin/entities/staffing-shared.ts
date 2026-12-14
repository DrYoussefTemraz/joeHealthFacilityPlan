import { plannerVerticalLabels } from "@/components/labels";
import { prisma } from "@/lib/db";
import type { PlannerVertical } from "@/lib/types";

import { AdminInputError } from "../errors";
import type { AdminOption } from "../types";

export function staffingCacheTags(vertical: string): string[] {
  return ["planner-catalog", `planner-catalog-${vertical}`];
}

export async function staffingDepartmentOptions(): Promise<AdminOption[]> {
  const departments = await prisma.staffingDepartment.findMany({
    select: { id: true, name: true, vertical: true },
    orderBy: [{ vertical: "asc" }, { sortOrder: "asc" }],
  });

  return departments.map((department) => ({
    value: department.id,
    label: `${plannerVerticalLabels[department.vertical as PlannerVertical] ?? department.vertical} · ${department.name}`,
  }));
}

export async function staffRoleOptions(): Promise<AdminOption[]> {
  const roles = await prisma.staffRole.findMany({
    select: { id: true, name: true, vertical: true, staffType: true },
    orderBy: [{ vertical: "asc" }, { sortOrder: "asc" }],
  });

  return roles.map((role) => ({
    value: role.id,
    label: `${plannerVerticalLabels[role.vertical as PlannerVertical] ?? role.vertical} · ${role.name}`,
  }));
}

export async function assertStaffingDepartment(
  vertical: string,
  departmentId: string | null | undefined,
  field = "defaultStaffingDepartmentId",
): Promise<void> {
  if (!departmentId) {
    return;
  }

  const department = await prisma.staffingDepartment.findUnique({
    where: { id: departmentId },
    select: { name: true, vertical: true },
  });

  if (!department) {
    throw new AdminInputError(
      "The selected staffing department no longer exists. Refresh the page and try again.",
      field,
    );
  }

  if (department.vertical !== vertical) {
    throw new AdminInputError(
      `"${department.name}" belongs to the other planner. Choose a department from this planner.`,
      field,
    );
  }
}

export async function assertStaffRole(
  vertical: string,
  roleId: string,
): Promise<{ id: string; name: string; departmentIds: string[] }> {
  const role = await prisma.staffRole.findUnique({
    where: { id: roleId },
    select: { id: true, name: true, vertical: true, departmentIds: true },
  });

  if (!role) {
    throw new AdminInputError(
      "The selected role no longer exists. Refresh the page and try again.",
      "roleId",
    );
  }

  if (role.vertical !== vertical) {
    throw new AdminInputError(
      `"${role.name}" belongs to the other planner. Choose a role from this planner.`,
      "roleId",
    );
  }

  return role;
}

export async function assertStaffingLineRelations(
  vertical: string,
  departmentId: string,
  roleId: string,
): Promise<void> {
  await assertStaffingDepartment(vertical, departmentId, "departmentId");
  const role = await assertStaffRole(vertical, roleId);

  if (!role.departmentIds.includes(departmentId)) {
    throw new AdminInputError(
      `"${role.name}" is not assigned to that department. Update the role's departments first.`,
      "roleId",
    );
  }
}

export async function assertRoleDepartments(
  vertical: string,
  departmentIds: string[],
): Promise<void> {
  const departments = await prisma.staffingDepartment.findMany({
    where: { id: { in: departmentIds } },
    select: { id: true, name: true, vertical: true },
  });

  if (departments.length !== departmentIds.length) {
    throw new AdminInputError(
      "One or more selected departments no longer exist. Refresh the page and try again.",
      "departmentIds",
    );
  }

  const wrongVertical = departments.find(
    (department) => department.vertical !== vertical,
  );

  if (wrongVertical) {
    throw new AdminInputError(
      `"${wrongVertical.name}" belongs to the other planner. Remove it from the role.`,
      "departmentIds",
    );
  }
}

export function optionalText(value: unknown): string | null {
  const text = String(value ?? "").trim();
  return text || null;
}
