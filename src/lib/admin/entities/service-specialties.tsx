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
import {
  optionalText,
  serviceCacheTags,
  serviceDepartmentOptions,
} from "../service-shared";import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminRow,
  AdminValues,
} from "../types";

type SpecialtyRow = Prisma.ServiceSpecialtyGetPayload<{
  include: { _count: { select: { services: true } } };
}>;

function buildFields(departments: Awaited<ReturnType<typeof serviceDepartmentOptions>>): AdminField[] {
  return [
    {
      name: "code",
      label: "Specialty code",
      type: "text",
      required: true,
      readOnlyOnEdit: true,
      maxLength: 60,
      group: "Identity",
      help: "Workbook specialty code, for example CARDIOLOGY.",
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
      name: "serviceFamily",
      label: "Service family",
      type: "select",
      required: true,
      options: serviceFamilyOptions,
      group: "Classification",
      half: true,
    },
    {
      name: "defaultDepartmentType",
      label: "Default department type",
      type: "select",
      required: true,
      options: serviceDepartmentTypeOptions,
      group: "Classification",
      half: true,
    },
    {
      name: "defaultDepartmentCode",
      label: "Default service department",
      type: "select",
      options: departments,
      group: "Classification",
      help: "Optional. Used as the starting department when a service in this specialty is created.",
    },
    {
      name: "defaultEquipment",
      label: "Default equipment",
      type: "text",
      maxLength: 300,
      group: "Content",
    },
    {
      name: "subspecialties",
      label: "Subspecialties",
      type: "textarea",
      rows: 2,
      maxLength: 1_000,
      group: "Content",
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
      name: "commonServices",
      label: "Common services",
      type: "textarea",
      rows: 2,
      maxLength: 1_000,
      group: "Content",
    },
    {
      name: "planningNotes",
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
}

function toFormValues(row: SpecialtyRow): AdminFormValues {
  return {
    code: row.code,
    name: row.name,
    serviceFamily: row.serviceFamily,
    defaultDepartmentType: row.defaultDepartmentType,
    defaultDepartmentCode: row.defaultDepartmentCode ?? "",
    defaultEquipment: row.defaultEquipment ?? "",
    subspecialties: row.subspecialties ?? "",
    description: row.description ?? "",
    commonServices: row.commonServices ?? "",
    planningNotes: row.planningNotes ?? "",
    sortOrder: String(row.sortOrder),
  };
}

function toData(values: AdminValues) {
  return {
    code: String(values.code),
    name: String(values.name),
    serviceFamily: String(values.serviceFamily) as ServiceFamily,
    defaultDepartmentType: String(
      values.defaultDepartmentType,
    ) as ServiceDepartmentType,
    defaultDepartmentCode: optionalText(values.defaultDepartmentCode),
    defaultEquipment: optionalText(values.defaultEquipment),
    subspecialties: optionalText(values.subspecialties),
    description: optionalText(values.description),
    commonServices: optionalText(values.commonServices),
    planningNotes: optionalText(values.planningNotes),
    sortOrder: Number(values.sortOrder),
    adminEdited: true,
  };
}

async function assertDefaultDepartment(code: string | null) {
  if (!code) {
    return;
  }

  const department = await prisma.serviceDepartment.findUnique({
    where: { code },
    select: { code: true },
  });

  if (!department) {
    throw new AdminInputError(
      "The selected default department no longer exists. Refresh the page and try again.",
      "defaultDepartmentCode",
    );
  }
}

export const serviceSpecialtiesEntity: AdminEntity = {
  key: "service-specialties",
  label: "Service specialties",
  singular: "service specialty",
  group: "Services",
  idField: "code",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  resettable: false,
  searchPlaceholder: "Search by specialty name or code",
  defaults: {
    serviceFamily: "Clinical",
    defaultDepartmentType: "OPD",
    sortOrder: "0",
  },
  note: "Specialties classify services and suggest a default department. The workbook importer skips records edited here.",
  loadFields: async () =>
    buildFields(await serviceDepartmentOptions()),
  validate: (values) => {
    const errors: Record<string, string> = {};
    const family = String(values.serviceFamily ?? "");
    const departmentType = String(values.defaultDepartmentType ?? "");

    if (!SERVICE_FAMILIES.includes(family as ServiceFamily)) {
      errors.serviceFamily = "Choose a service family.";
    }
    if (
      !SERVICE_DEPARTMENT_TYPES.includes(
        departmentType as ServiceDepartmentType,
      )
    ) {
      errors.defaultDepartmentType = "Choose a department type.";
    }

    return errors;
  },
  columns: [
    {
      key: "name",
      label: "Specialty",
      cell: (row) => {
        const specialty = row as unknown as SpecialtyRow;
        return (
          <div className="min-w-48">
            <p className="font-medium text-foreground">{specialty.name}</p>
            <p className="text-xs text-muted-foreground">{specialty.code}</p>
          </div>
        );
      },
    },
    {
      key: "family",
      label: "Family",
      cell: (row) =>
        serviceFamilyLabels[
          (row as unknown as SpecialtyRow).serviceFamily as ServiceFamily
        ] ?? (row as unknown as SpecialtyRow).serviceFamily,
    },
    {
      key: "departmentType",
      label: "Default type",
      cell: (row) =>
        serviceDepartmentTypeLabels[
          (row as unknown as SpecialtyRow)
            .defaultDepartmentType as ServiceDepartmentType
        ] ?? (row as unknown as SpecialtyRow).defaultDepartmentType,
    },
    {
      key: "services",
      label: "Services",
      align: "right",
      cell: (row) => (row as unknown as SpecialtyRow)._count.services,
    },
    {
      key: "sortOrder",
      label: "Order",
      align: "right",
      cell: (row) => (row as unknown as SpecialtyRow).sortOrder,
    },
  ],
  loadFilters: async (): Promise<AdminFilter[]> => [
    { name: "serviceFamily", label: "Family", options: serviceFamilyOptions },
    {
      name: "defaultDepartmentType",
      label: "Default type",
      options: serviceDepartmentTypeOptions,
    },
  ],
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.ServiceSpecialtyWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { code: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }
    if (filters.serviceFamily) {
      where.serviceFamily = filters.serviceFamily;
    }
    if (filters.defaultDepartmentType) {
      where.defaultDepartmentType = filters.defaultDepartmentType;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.serviceSpecialty.findMany({
        where,
        include: { _count: { select: { services: true } } },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.serviceSpecialty.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (code) => {
    const row = await prisma.serviceSpecialty.findUnique({
      where: { code },
      include: { _count: { select: { services: true } } },
    });

    return row ? toFormValues(row) : null;
  },
  create: async (values) => {
    const data = toData(values);
    await assertDefaultDepartment(data.defaultDepartmentCode);
    await prisma.serviceSpecialty.create({ data });
    return data.code;
  },
  update: async (code, values) => {
    const existing = await prisma.serviceSpecialty.findUnique({
      where: { code },
      select: { code: true },
    });

    if (!existing) {
      throw new AdminInputError("This specialty no longer exists.");
    }

    const data = toData(values);
    await assertDefaultDepartment(data.defaultDepartmentCode);
    await prisma.serviceSpecialty.update({
      where: { code },
      data: { ...data, code },
    });

    return code;
  },
  remove: async (code) => {
    const existing = await prisma.serviceSpecialty.findUnique({
      where: { code },
      select: { code: true },
    });

    if (!existing) {
      return [];
    }

    await prisma.serviceSpecialty.delete({ where: { code } });
    return serviceCacheTags();
  },
  cacheTags: () => serviceCacheTags(),
};
