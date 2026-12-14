import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import {
  plannerVerticalLabels,
  staffEmploymentTypeLabels,
} from "@/components/labels";
import { prisma } from "@/lib/db";
import { staffingLineFte } from "@/lib/staffing-data/validation";
import type { PlannerVertical, StaffEmploymentType } from "@/lib/types";

import { AdminInputError } from "../errors";
import {
  plannerVerticalOptions,
  staffEmploymentTypeOptions,
} from "../options";
import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminOption,
  AdminRow,
  AdminValues,
} from "../types";

import {
  assertStaffingLineRelations,
  optionalText,
  staffRoleOptions,
  staffingCacheTags,
  staffingDepartmentOptions,
} from "./staffing-shared";

type LineRow = Prisma.StaffingLineGetPayload<{
  include: {
    department: { select: { name: true } };
    role: { select: { name: true } };
  };
}>;

function formatFte(value: number): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

async function loadFields(): Promise<AdminField[]> {
  const [departmentOptions, roleOptions]: [AdminOption[], AdminOption[]] =
    await Promise.all([staffingDepartmentOptions(), staffRoleOptions()]);

  return [
    {
      name: "vertical",
      label: "Planner",
      type: "select",
      required: true,
      readOnlyOnEdit: true,
      options: plannerVerticalOptions,
      group: "Identity",
      help: "Must match both the department and the role.",
    },
    {
      name: "departmentId",
      label: "Department",
      type: "select",
      required: true,
      options: departmentOptions,
      group: "Assignment",
    },
    {
      name: "roleId",
      label: "Role",
      type: "select",
      required: true,
      options: roleOptions,
      group: "Assignment",
      help: "The role must be assigned to the selected department.",
    },
    {
      name: "shiftLabel",
      label: "Shift label",
      type: "text",
      required: true,
      maxLength: 60,
      placeholder: "Day",
      group: "Shift pattern",
      half: true,
    },
    {
      name: "employmentType",
      label: "Employment type",
      type: "select",
      required: true,
      options: staffEmploymentTypeOptions,
      group: "Shift pattern",
      half: true,
    },
    {
      name: "staffCount",
      label: "Staff count",
      type: "integer",
      required: true,
      min: 0,
      max: 10_000,
      group: "Shift pattern",
      half: true,
    },
    {
      name: "hoursPerShift",
      label: "Hours per shift",
      type: "decimal",
      required: true,
      min: 0.5,
      max: 24,
      group: "Shift pattern",
      half: true,
    },
    {
      name: "shiftsPerWeek",
      label: "Shifts per week",
      type: "decimal",
      required: true,
      min: 0,
      max: 7,
      group: "Shift pattern",
      half: true,
      help: "Contractual shifts per week. A full-time week is 48 hours in total.",
    },
    {
      name: "notes",
      label: "Notes",
      type: "textarea",
      rows: 2,
      maxLength: 600,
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
}

function toFormValues(row: LineRow): AdminFormValues {
  return {
    vertical: row.vertical,
    departmentId: row.departmentId,
    roleId: row.roleId,
    shiftLabel: row.shiftLabel,
    employmentType: row.employmentType,
    staffCount: String(row.staffCount),
    hoursPerShift: String(row.hoursPerShift),
    shiftsPerWeek: String(row.shiftsPerWeek),
    notes: row.notes ?? "",
    sortOrder: String(row.sortOrder),
  };
}

function toData(values: AdminValues) {
  return {
    vertical: String(values.vertical ?? "healthcare") as PlannerVertical,
    departmentId: String(values.departmentId),
    roleId: String(values.roleId),
    shiftLabel: String(values.shiftLabel),
    employmentType: String(
      values.employmentType,
    ) as StaffEmploymentType,
    staffCount: Number(values.staffCount),
    hoursPerShift: Number(values.hoursPerShift),
    shiftsPerWeek: Number(values.shiftsPerWeek),
    notes: optionalText(values.notes),
    sortOrder: Number(values.sortOrder),
  };
}

export const staffingLinesEntity: AdminEntity = {
  key: "staffing-lines",
  label: "Department staffing",
  singular: "staffing line",
  group: "Staffing",
  idField: "id",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  resettable: false,
  searchPlaceholder: "Search by department, role, shift or note",
  defaults: {
    vertical: "healthcare",
    shiftLabel: "Day",
    employmentType: "full-time",
    staffCount: "1",
    hoursPerShift: "8",
    shiftsPerWeek: "6",
    notes: "",
    sortOrder: "0",
  },
  note: "These shift lines are the admin baseline. A saved building plan can override the staff count per line, but not the hours or shifts per week. FTE = staff × hours per shift × shifts per week ÷ 48.",
  columns: [
    {
      key: "department",
      label: "Department / role",
      cell: (row) => {
        const line = row as unknown as LineRow;
        return (
          <div className="min-w-52">
            <p className="font-medium text-foreground">
              {line.department.name}
            </p>
            <p className="text-xs text-muted-foreground">{line.role.name}</p>
          </div>
        );
      },
    },
    {
      key: "vertical",
      label: "Planner",
      cell: (row) => {
        const vertical = (row as unknown as LineRow)
          .vertical as PlannerVertical;
        return (
          <Badge variant={vertical === "hospitality" ? "brand" : "neutral"}>
            {plannerVerticalLabels[vertical]}
          </Badge>
        );
      },
    },
    {
      key: "shift",
      label: "Shift",
      cell: (row) => {
        const line = row as unknown as LineRow;
        return (
          <div>
            <p className="text-foreground">{line.shiftLabel}</p>
            <p className="text-xs text-muted-foreground">
              {staffEmploymentTypeLabels[
                line.employmentType as StaffEmploymentType
              ]}
            </p>
          </div>
        );
      },
    },
    {
      key: "staff",
      label: "Staff",
      align: "right",
      cell: (row) => (row as unknown as LineRow).staffCount,
    },
    {
      key: "pattern",
      label: "Pattern",
      align: "right",
      cell: (row) => {
        const line = row as unknown as LineRow;
        return `${line.hoursPerShift}h × ${line.shiftsPerWeek}/wk`;
      },
    },
    {
      key: "fte",
      label: "FTE",
      align: "right",
      cell: (row) =>
        formatFte(staffingLineFte(row as unknown as LineRow).fte),
    },
  ],
  loadFields,
  loadFilters: async (): Promise<AdminFilter[]> => [
    { name: "vertical", label: "Planner", options: plannerVerticalOptions },
    {
      name: "departmentId",
      label: "Department",
      options: await staffingDepartmentOptions(),
    },
    {
      name: "employmentType",
      label: "Employment",
      options: staffEmploymentTypeOptions,
    },
  ],
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.StaffingLineWhereInput = {};

    if (q) {
      where.OR = [
        { shiftLabel: { contains: q, mode: "insensitive" } },
        { notes: { contains: q, mode: "insensitive" } },
        { department: { name: { contains: q, mode: "insensitive" } } },
        { role: { name: { contains: q, mode: "insensitive" } } },
      ];
    }

    if (filters.vertical) {
      where.vertical = filters.vertical;
    }

    if (filters.departmentId) {
      where.departmentId = filters.departmentId;
    }

    if (filters.employmentType) {
      where.employmentType = filters.employmentType;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.staffingLine.findMany({
        where,
        include: {
          department: { select: { name: true } },
          role: { select: { name: true } },
        },
        orderBy: [
          { vertical: "asc" },
          { departmentId: "asc" },
          { sortOrder: "asc" },
        ],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.staffingLine.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.staffingLine.findUnique({
      where: { id },
      include: {
        department: { select: { name: true } },
        role: { select: { name: true } },
      },
    });

    return row ? toFormValues(row) : null;
  },
  create: async (values) => {
    const data = toData(values);
    await assertStaffingLineRelations(
      data.vertical,
      data.departmentId,
      data.roleId,
    );

    const created = await prisma.staffingLine.create({ data });
    return created.id;
  },
  update: async (id, values) => {
    const existing = await prisma.staffingLine.findUnique({
      where: { id },
      select: { vertical: true },
    });

    if (!existing) {
      throw new AdminInputError("This staffing line no longer exists.");
    }

    const data = toData(values);
    await assertStaffingLineRelations(
      existing.vertical,
      data.departmentId,
      data.roleId,
    );

    await prisma.staffingLine.update({
      where: { id },
      data: {
        ...data,
        vertical: existing.vertical,
      },
    });

    return id;
  },
  remove: async (id) => {
    const row = await prisma.staffingLine.findUnique({
      where: { id },
      select: { vertical: true },
    });

    if (!row) {
      return [];
    }

    await prisma.staffingLine.delete({ where: { id } });
    return staffingCacheTags(row.vertical);
  },
  cacheTags: (values) => staffingCacheTags(String(values.vertical ?? "")),
};
