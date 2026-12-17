import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import type { ServiceDepartmentType, ServiceFamily } from "@/lib/types";

import { AdminInputError } from "../errors";
import {
  SERVICE_DEPARTMENT_TYPES,
  SERVICE_FAMILIES,
  serviceDepartmentTypeLabels,
  serviceDepartmentTypeOptions,
  serviceFamilyLabels,
  serviceFamilyOptions,
} from "../service-options";
import { optionalText, serviceCacheTags } from "../service-shared";
import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminRow,
  AdminValues,
} from "../types";

type DepartmentRow = Prisma.ServiceDepartmentGetPayload<{
  include: { _count: { select: { services: true } } };
}>;

const fields: AdminField[] = [
  {
    name: "code",
    label: "Department code",
    type: "text",
    required: true,
    readOnlyOnEdit: true,
    maxLength: 60,
    group: "Identity",
    help: "Workbook department code, for example CARD-OPD.",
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
    options: serviceDepartmentTypeOptions,
    group: "Classification",
    half: true,
  },
  {
    name: "serviceFamily",
    label: "Service family",
    type: "select",
    required: true,
    options: serviceFamilyOptions,
    group: "Classification",
    half: true,
  },
  {
    name: "description",
    label: "Description",
    type: "textarea",
    rows: 3,
    maxLength: 2_000,
    group: "Content",
  },
  {
    name: "typicalServices",
    label: "Typical services",
    type: "textarea",
    rows: 2,
    maxLength: 1_000,
    group: "Content",
  },
  {
    name: "adjacencies",
    label: "Adjacencies",
    type: "textarea",
    rows: 2,
    maxLength: 1_000,
    group: "Content",
  },
  {
    name: "notes",
    label: "Planning notes",
    type: "textarea",
    rows: 2,
    maxLength: 1_000,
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
    code: row.code,
    name: row.name,
    departmentType: row.departmentType,
    serviceFamily: row.serviceFamily,
    description: row.description ?? "",
    typicalServices: row.typicalServices ?? "",
    adjacencies: row.adjacencies ?? "",
    notes: row.notes ?? "",
    sortOrder: String(row.sortOrder),
  };
}

function toData(values: AdminValues) {
  return {
    code: String(values.code),
    name: String(values.name),
    departmentType: String(
      values.departmentType,
    ) as ServiceDepartmentType,
    serviceFamily: String(values.serviceFamily) as ServiceFamily,
    description: optionalText(values.description),
    typicalServices: optionalText(values.typicalServices),
    adjacencies: optionalText(values.adjacencies),
    notes: optionalText(values.notes),
    sortOrder: Number(values.sortOrder),
    adminEdited: true,
  };
}

export const serviceDepartmentsEntity: AdminEntity = {
  key: "service-departments",
  label: "Service departments",
  singular: "service department",
  group: "Services",
  idField: "code",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  resettable: false,
  searchPlaceholder: "Search by department name or code",
  defaults: {
    departmentType: "OPD",
    serviceFamily: "Clinical",
    sortOrder: "0",
  },
  note: "Service departments feed the planner's department profile and the service picker. The workbook importer skips records edited here. A department that still has services cannot be deleted.",
  loadFields: async () => fields,
  validate: (values) => {
    const errors: Record<string, string> = {};
    const departmentType = String(values.departmentType ?? "");
    const family = String(values.serviceFamily ?? "");

    if (
      !SERVICE_DEPARTMENT_TYPES.includes(
        departmentType as ServiceDepartmentType,
      )
    ) {
      errors.departmentType = "Choose a department type.";
    }
    if (!SERVICE_FAMILIES.includes(family as ServiceFamily)) {
      errors.serviceFamily = "Choose a service family.";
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
            <p className="text-xs text-muted-foreground">{department.code}</p>
          </div>
        );
      },
    },
    {
      key: "type",
      label: "Type",
      cell: (row) =>
        serviceDepartmentTypeLabels[
          (row as unknown as DepartmentRow)
            .departmentType as ServiceDepartmentType
        ] ?? (row as unknown as DepartmentRow).departmentType,
    },
    {
      key: "family",
      label: "Family",
      cell: (row) =>
        serviceFamilyLabels[
          (row as unknown as DepartmentRow).serviceFamily as ServiceFamily
        ] ?? (row as unknown as DepartmentRow).serviceFamily,
    },
    {
      key: "services",
      label: "Services",
      align: "right",
      cell: (row) => (row as unknown as DepartmentRow)._count.services,
    },
    {
      key: "sortOrder",
      label: "Order",
      align: "right",
      cell: (row) => (row as unknown as DepartmentRow).sortOrder,
    },
  ],
  loadFilters: async (): Promise<AdminFilter[]> => [
    {
      name: "departmentType",
      label: "Type",
      options: serviceDepartmentTypeOptions,
    },
    { name: "serviceFamily", label: "Family", options: serviceFamilyOptions },
  ],
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.ServiceDepartmentWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { code: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }
    if (filters.departmentType) {
      where.departmentType = filters.departmentType;
    }
    if (filters.serviceFamily) {
      where.serviceFamily = filters.serviceFamily;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.serviceDepartment.findMany({
        where,
        include: { _count: { select: { services: true } } },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.serviceDepartment.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (code) => {
    const row = await prisma.serviceDepartment.findUnique({
      where: { code },
      include: { _count: { select: { services: true } } },
    });

    return row ? toFormValues(row) : null;
  },
  create: async (values) => {
    const data = toData(values);
    await prisma.serviceDepartment.create({ data });
    return data.code;
  },
  update: async (code, values) => {
    const existing = await prisma.serviceDepartment.findUnique({
      where: { code },
      select: { code: true },
    });

    if (!existing) {
      throw new AdminInputError("This service department no longer exists.");
    }

    const data = toData(values);
    await prisma.serviceDepartment.update({
      where: { code },
      data: { ...data, code },
    });

    return code;
  },
  remove: async (code) => {
    const existing = await prisma.serviceDepartment.findUnique({
      where: { code },
      select: { code: true },
    });

    if (!existing) {
      return [];
    }

    // Specialties keep a plain default code rather than a foreign key, so clear
    // it before deleting the department to avoid a dangling suggestion.
    await prisma.$transaction([
      prisma.serviceSpecialty.updateMany({
        where: { defaultDepartmentCode: code },
        data: { defaultDepartmentCode: null },
      }),
      prisma.serviceDepartment.delete({ where: { code } }),
    ]);

    return serviceCacheTags();
  },
  cacheTags: () => serviceCacheTags(),
};
