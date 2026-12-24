import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import {
  plannerVerticalLabels,
  staffingDepartmentTypeLabels,
} from "@/components/labels";
import { prisma } from "@/lib/db";
import {
  HEALTHCARE_DEPARTMENT_TYPES,
  HOSPITALITY_DEPARTMENT_TYPES,
  UNIVERSITY_DEPARTMENT_TYPES,
} from "@/lib/staffing-data/constants";
import type { PlannerVertical, StaffingDepartmentType } from "@/lib/types";

import { AdminInputError } from "../errors";
import {
  plannerVerticalOptions,
  staffingDepartmentTypeOptions,
} from "../options";
import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminRow,
  AdminValues,
} from "../types";

import {
  optionalText,
  staffingCacheTags,
} from "./staffing-shared";

type DepartmentRow = Prisma.StaffingDepartmentGetPayload<{
  include: { _count: { select: { lines: true } } };
}>;

const fields: AdminField[] = [
  {
    name: "id",
    label: "Department ID",
    type: "text",
    required: true,
    readOnlyOnEdit: true,
    maxLength: 90,
    group: "Identity",
    help: "Stable kebab-case identifier. Hotel departments start with hotel-.",
  },
  {
    name: "vertical",
    label: "Planner",
    type: "select",
    required: true,
    readOnlyOnEdit: true,
    options: plannerVerticalOptions,
    group: "Identity",
    help: "Cannot change after create; it selects which planner shows the department.",
  },
  {
    name: "name",
    label: "Name",
    type: "text",
    required: true,
    maxLength: 160,
    group: "Identity",
  },
  {
    name: "departmentType",
    label: "Department type",
    type: "select",
    required: true,
    options: staffingDepartmentTypeOptions,
    group: "Identity",
  },
  {
    name: "description",
    label: "Description",
    type: "textarea",
    rows: 3,
    maxLength: 1_200,
    group: "Content",
  },
  {
    name: "sortOrder",
    label: "Sort order",
    type: "integer",
    required: true,
    min: 0,
    max: 100_000,
    group: "Ordering",
    half: true,
  },
];

function toFormValues(row: DepartmentRow): AdminFormValues {
  return {
    id: row.id,
    vertical: row.vertical,
    name: row.name,
    departmentType: row.departmentType,
    description: row.description ?? "",
    sortOrder: String(row.sortOrder),
  };
}

function toData(values: AdminValues) {
  return {
    id: String(values.id),
    vertical: String(values.vertical ?? "healthcare") as PlannerVertical,
    name: String(values.name),
    departmentType: String(
      values.departmentType,
    ) as StaffingDepartmentType,
    description: optionalText(values.description),
    sortOrder: Number(values.sortOrder),
  };
}

function allowedTypes(vertical: string): StaffingDepartmentType[] {
  return vertical === "hospitality"
    ? HOSPITALITY_DEPARTMENT_TYPES
    : vertical === "universities"
      ? UNIVERSITY_DEPARTMENT_TYPES
      : HEALTHCARE_DEPARTMENT_TYPES;
}

async function assertUniqueName(
  vertical: string,
  name: string,
  excludeId?: string,
) {
  const existing = await prisma.staffingDepartment.findFirst({
    where: {
      vertical,
      name,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });

  if (existing) {
    throw new AdminInputError(
      "A staffing department with that name already exists in this planner.",
      "name",
    );
  }
}

export const staffingDepartmentsEntity: AdminEntity = {
  key: "staffing-departments",
  label: "Staffing departments",
  singular: "staffing department",
  group: "Staffing",
  idField: "id",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  resettable: false,
  searchPlaceholder: "Search by department, ID or description",
  defaults: {
    vertical: "healthcare",
    departmentType: "clinical",
    description: "",
    sortOrder: "0",
  },
  note: "HR departments are separate from the service departments used by the room service picker. Seeding updates authored departments but keeps admin-created rows and staffing lines.",
  validate: (values) => {
    const errors: Record<string, string> = {};
    const vertical = String(values.vertical ?? "healthcare");
    const departmentType = String(values.departmentType ?? "");

    if (!allowedTypes(vertical).includes(departmentType as StaffingDepartmentType)) {
      errors.departmentType =
        "Choose a department type that belongs to this planner.";
    }

    return errors;
  },
  columns: [
    {
      key: "name",
      label: "Department",
      cell: (row) => {
        const department = row as unknown as DepartmentRow;
        return (
          <div className="min-w-48">
            <p className="font-medium text-foreground">{department.name}</p>
            <p className="text-xs text-muted-foreground">{department.id}</p>
          </div>
        );
      },
    },
    {
      key: "vertical",
      label: "Planner",
      cell: (row) => {
        const vertical = (row as unknown as DepartmentRow)
          .vertical as PlannerVertical;
        return (
          <Badge variant={vertical === "hospitality" ? "brand" : "neutral"}>
            {plannerVerticalLabels[vertical]}
          </Badge>
        );
      },
    },
    {
      key: "type",
      label: "Type",
      cell: (row) =>
        staffingDepartmentTypeLabels[
          (row as unknown as DepartmentRow)
            .departmentType as StaffingDepartmentType
        ],
    },
    {
      key: "lines",
      label: "Shift lines",
      align: "right",
      cell: (row) => (row as unknown as DepartmentRow)._count.lines,
    },
    {
      key: "sortOrder",
      label: "Order",
      align: "right",
      cell: (row) => (row as unknown as DepartmentRow).sortOrder,
    },
  ],
  loadFields: async () => fields,
  loadFilters: async (): Promise<AdminFilter[]> => [
    { name: "vertical", label: "Planner", options: plannerVerticalOptions },
    {
      name: "departmentType",
      label: "Type",
      options: staffingDepartmentTypeOptions,
    },
  ],
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.StaffingDepartmentWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { id: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    if (filters.vertical) {
      where.vertical = filters.vertical;
    }

    if (filters.departmentType) {
      where.departmentType = filters.departmentType;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.staffingDepartment.findMany({
        where,
        include: { _count: { select: { lines: true } } },
        orderBy: [{ vertical: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.staffingDepartment.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.staffingDepartment.findUnique({
      where: { id },
      include: { _count: { select: { lines: true } } },
    });

    return row ? toFormValues(row) : null;
  },
  create: async (values) => {
    const data = toData(values);
    await assertUniqueName(data.vertical, data.name);

    await prisma.staffingDepartment.create({ data });
    return data.id;
  },
  update: async (id, values) => {
    const existing = await prisma.staffingDepartment.findUnique({
      where: { id },
      select: { vertical: true },
    });

    if (!existing) {
      throw new AdminInputError("This staffing department no longer exists.");
    }

    const data = toData(values);
    await assertUniqueName(existing.vertical, data.name, id);

    await prisma.staffingDepartment.update({
      where: { id },
      data: {
        ...data,
        id,
        vertical: existing.vertical,
      },
    });

    return id;
  },
  remove: async (id) => {
    const row = await prisma.staffingDepartment.findUnique({
      where: { id },
      select: { vertical: true },
    });

    if (!row) {
      return [];
    }

    // Keep the cross-references tidy: roles should not keep a deleted
    // department in their applicability list, and room templates should fall
    // back to "no default" rather than a dangling id.
    const roles = await prisma.staffRole.findMany({
      where: { departmentIds: { has: id } },
      select: { id: true, departmentIds: true },
    });

    await prisma.$transaction([
      ...roles.map((role) =>
        prisma.staffRole.update({
          where: { id: role.id },
          data: {
            departmentIds: role.departmentIds.filter(
              (departmentId) => departmentId !== id,
            ),
          },
        }),
      ),
      prisma.roomTemplate.updateMany({
        where: { defaultStaffingDepartmentId: id },
        data: { defaultStaffingDepartmentId: null },
      }),
      prisma.staffingDepartment.delete({ where: { id } }),
    ]);

    return staffingCacheTags(row.vertical);
  },
  cacheTags: (values) => staffingCacheTags(String(values.vertical ?? "")),
};
