import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import {
  plannerVerticalLabels,
  staffDisciplineLabels,
  staffTypeLabels,
} from "@/components/labels";
import { prisma } from "@/lib/db";
import {
  HEALTHCARE_MEDICAL_DISCIPLINES,
  HEALTHCARE_NON_MEDICAL_DISCIPLINES,
  HOSPITALITY_DISCIPLINES,
  UNIVERSITY_ACADEMIC_DISCIPLINES,
  UNIVERSITY_DISCIPLINES,
} from "@/lib/staffing-data/constants";
import type {
  PlannerVertical,
  StaffDiscipline,
  StaffType,
} from "@/lib/types";

import { AdminInputError } from "../errors";
import {
  plannerVerticalOptions,
  staffDisciplineOptions,
  staffTypeOptions,
} from "../options";
import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminRow,
  AdminValues,
  AdminOption,
} from "../types";

import {
  assertRoleDepartments,
  optionalText,
  staffingCacheTags,
  staffingDepartmentOptions,
} from "./staffing-shared";

type RoleRow = Prisma.StaffRoleGetPayload<Record<string, never>>;

async function loadFields(): Promise<AdminField[]> {
  const departmentOptions: AdminOption[] = await staffingDepartmentOptions();

  return [
    {
      name: "id",
      label: "Role ID",
      type: "text",
      required: true,
      readOnlyOnEdit: true,
      maxLength: 90,
      group: "Identity",
      help: "Stable kebab-case identifier. Hotel roles start with hotel-role-.",
    },
    {
      name: "vertical",
      label: "Planner",
      type: "select",
      required: true,
      readOnlyOnEdit: true,
      options: plannerVerticalOptions,
      group: "Identity",
      help: "Cannot change after create; it selects which planner shows the role.",
    },
    {
      name: "staffType",
      label: "Staff type",
      type: "select",
      required: true,
      options: staffTypeOptions,
      group: "Identity",
    },
    {
      name: "discipline",
      label: "Discipline",
      type: "select",
      required: true,
      options: staffDisciplineOptions,
      group: "Identity",
    },
    {
      name: "name",
      label: "Role name",
      type: "text",
      required: true,
      maxLength: 160,
      group: "Identity",
    },
    {
      name: "grade",
      label: "Grade",
      type: "text",
      maxLength: 60,
      group: "Identity",
      half: true,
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
      name: "departmentIds",
      label: "Departments",
      type: "multiselect",
      required: true,
      options: departmentOptions,
      group: "Assignment",
      help: "Only these departments can use the role in a staffing line.",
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

function toFormValues(row: RoleRow): AdminFormValues {
  return {
    id: row.id,
    vertical: row.vertical,
    staffType: row.staffType,
    discipline: row.discipline,
    name: row.name,
    grade: row.grade ?? "",
    description: row.description ?? "",
    departmentIds: row.departmentIds,
    sortOrder: String(row.sortOrder),
  };
}

function toData(values: AdminValues) {
  return {
    id: String(values.id),
    vertical: String(values.vertical ?? "healthcare") as PlannerVertical,
    staffType: String(values.staffType) as StaffType,
    discipline: String(values.discipline) as StaffDiscipline,
    name: String(values.name),
    grade: optionalText(values.grade),
    description: optionalText(values.description),
    departmentIds: (values.departmentIds as string[]) ?? [],
    sortOrder: Number(values.sortOrder),
  };
}

function disciplinesForVertical(vertical: string): StaffDiscipline[] {
  if (vertical === "hospitality") {
    return HOSPITALITY_DISCIPLINES;
  }
  if (vertical === "universities") {
    return UNIVERSITY_DISCIPLINES;
  }
  return [
    ...HEALTHCARE_MEDICAL_DISCIPLINES,
    ...HEALTHCARE_NON_MEDICAL_DISCIPLINES,
  ];
}

async function assertUniqueName(
  vertical: string,
  name: string,
  excludeId?: string,
) {
  const existing = await prisma.staffRole.findFirst({
    where: {
      vertical,
      name,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });

  if (existing) {
    throw new AdminInputError(
      "An HR role with that name already exists in this planner.",
      "name",
    );
  }
}

export const staffRolesEntity: AdminEntity = {
  key: "staff-roles",
  label: "HR roles",
  singular: "HR role",
  group: "Staffing",
  idField: "id",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  resettable: false,
  searchPlaceholder: "Search by role, ID, grade or description",
  defaults: {
    vertical: "healthcare",
    staffType: "medical",
    discipline: "physician",
    grade: "",
    description: "",
    departmentIds: [],
    sortOrder: "0",
  },
  note: "Hospital roles are split into medical and non-medical. Hotel roles are always non-medical. University academic roles use the academic staff type and other university roles are non-medical. A role can only be used in the departments selected here.",
  validate: (values) => {
    const errors: Record<string, string> = {};
    const vertical = String(values.vertical ?? "healthcare");
    const staffType = String(values.staffType ?? "") as StaffType;
    const discipline = String(values.discipline ?? "") as StaffDiscipline;
    const departmentIds = values.departmentIds;

    if (!disciplinesForVertical(vertical).includes(discipline)) {
      errors.discipline = "Choose a discipline that belongs to this planner.";
    }

    if (vertical === "hospitality") {
      if (staffType !== "non-medical") {
        errors.staffType = "Hotel roles must be non-medical.";
      }
    } else if (vertical === "universities") {
      if (UNIVERSITY_ACADEMIC_DISCIPLINES.includes(discipline)) {
        if (staffType !== "academic") {
          errors.staffType =
            "Academic disciplines use the academic staff type.";
        }
      } else if (staffType !== "non-medical") {
        errors.staffType = "This discipline is non-medical.";
      }
    } else if (HEALTHCARE_MEDICAL_DISCIPLINES.includes(discipline)) {
      if (staffType !== "medical") {
        errors.staffType = "This discipline is medical.";
      }
    } else if (HEALTHCARE_NON_MEDICAL_DISCIPLINES.includes(discipline)) {
      if (staffType !== "non-medical") {
        errors.staffType = "This discipline is non-medical.";
      }
    }

    if (!Array.isArray(departmentIds) || departmentIds.length === 0) {
      errors.departmentIds = "Select at least one department.";
    }

    return errors;
  },
  columns: [
    {
      key: "name",
      label: "Role",
      cell: (row) => {
        const role = row as unknown as RoleRow;
        return (
          <div className="min-w-48">
            <p className="font-medium text-foreground">{role.name}</p>
            <p className="text-xs text-muted-foreground">
              {role.id}
              {role.grade ? ` · ${role.grade}` : ""}
            </p>
          </div>
        );
      },
    },
    {
      key: "vertical",
      label: "Planner",
      cell: (row) => {
        const vertical = (row as unknown as RoleRow)
          .vertical as PlannerVertical;
        return (
          <Badge variant={vertical === "hospitality" ? "brand" : "neutral"}>
            {plannerVerticalLabels[vertical]}
          </Badge>
        );
      },
    },
    {
      key: "staffType",
      label: "Staff",
      cell: (row) => {
        const staffType = (row as unknown as RoleRow).staffType as StaffType;
        return (
          <Badge variant={staffType === "medical" ? "good" : "neutral"}>
            {staffTypeLabels[staffType]}
          </Badge>
        );
      },
    },
    {
      key: "discipline",
      label: "Discipline",
      cell: (row) =>
        staffDisciplineLabels[
          (row as unknown as RoleRow).discipline as StaffDiscipline
        ],
    },
    {
      key: "departments",
      label: "Departments",
      align: "right",
      cell: (row) => (row as unknown as RoleRow).departmentIds.length,
    },
  ],
  loadFields,
  loadFilters: async (): Promise<AdminFilter[]> => [
    { name: "vertical", label: "Planner", options: plannerVerticalOptions },
    { name: "staffType", label: "Staff type", options: staffTypeOptions },
    { name: "discipline", label: "Discipline", options: staffDisciplineOptions },
  ],
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.StaffRoleWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { id: { contains: q, mode: "insensitive" } },
        { grade: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    if (filters.vertical) {
      where.vertical = filters.vertical;
    }

    if (filters.staffType) {
      where.staffType = filters.staffType;
    }

    if (filters.discipline) {
      where.discipline = filters.discipline;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.staffRole.findMany({
        where,
        orderBy: [{ vertical: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.staffRole.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.staffRole.findUnique({ where: { id } });
    return row ? toFormValues(row) : null;
  },
  create: async (values) => {
    const data = toData(values);
    await assertUniqueName(data.vertical, data.name);
    await assertRoleDepartments(data.vertical, data.departmentIds);

    await prisma.staffRole.create({ data });
    return data.id;
  },
  update: async (id, values) => {
    const existing = await prisma.staffRole.findUnique({
      where: { id },
      select: { vertical: true, departmentIds: true },
    });

    if (!existing) {
      throw new AdminInputError("This HR role no longer exists.");
    }

    const data = toData(values);
    await assertUniqueName(existing.vertical, data.name, id);
    await assertRoleDepartments(existing.vertical, data.departmentIds);

    const removedDepartmentIds = existing.departmentIds.filter(
      (departmentId) => !data.departmentIds.includes(departmentId),
    );

    if (removedDepartmentIds.length > 0) {
      const lineCount = await prisma.staffingLine.count({
        where: {
          roleId: id,
          departmentId: { in: removedDepartmentIds },
        },
      });

      if (lineCount > 0) {
        throw new AdminInputError(
          "This role still has staffing lines in a department you removed. Delete those lines first.",
          "departmentIds",
        );
      }
    }

    await prisma.staffRole.update({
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
    const row = await prisma.staffRole.findUnique({
      where: { id },
      select: { vertical: true },
    });

    if (!row) {
      return [];
    }

    await prisma.staffRole.delete({ where: { id } });
    return staffingCacheTags(row.vertical);
  },
  cacheTags: (values) => staffingCacheTags(String(values.vertical ?? "")),
};
