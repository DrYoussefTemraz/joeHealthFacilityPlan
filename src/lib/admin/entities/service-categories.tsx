import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";

import { AdminInputError } from "../errors";
import { serviceUnitOptions } from "../service-options";
import { optionalText, serviceCacheTags } from "../service-shared";
import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminRow,
  AdminValues,
} from "../types";

type CategoryRow = Prisma.ServiceCategoryDefGetPayload<{
  include: { _count: { select: { services: true } } };
}>;

const fields: AdminField[] = [
  {
    name: "name",
    label: "Category name",
    type: "text",
    required: true,
    readOnlyOnEdit: true,
    maxLength: 120,
    group: "Identity",
    help: "Workbook category name. Services reference it as their category.",
  },
  {
    name: "definition",
    label: "Definition",
    type: "textarea",
    required: true,
    rows: 3,
    maxLength: 2_000,
    group: "Content",
  },
  {
    name: "examples",
    label: "Examples",
    type: "textarea",
    rows: 2,
    maxLength: 1_000,
    group: "Content",
  },
  {
    name: "defaultUnit",
    label: "Default unit",
    type: "select",
    options: serviceUnitOptions,
    group: "Content",
    half: true,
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

function toFormValues(row: CategoryRow): AdminFormValues {
  return {
    name: row.name,
    definition: row.definition,
    examples: row.examples ?? "",
    defaultUnit: row.defaultUnit ?? "",
    notes: row.notes ?? "",
    sortOrder: String(row.sortOrder),
  };
}

function toData(values: AdminValues) {
  return {
    name: String(values.name),
    definition: String(values.definition),
    examples: optionalText(values.examples),
    defaultUnit: optionalText(values.defaultUnit),
    notes: optionalText(values.notes),
    sortOrder: Number(values.sortOrder),
    adminEdited: true,
  };
}

export const serviceCategoriesEntity: AdminEntity = {
  key: "service-categories",
  label: "Service categories",
  singular: "service category",
  group: "Services",
  idField: "name",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  resettable: false,
  searchPlaceholder: "Search by category name or definition",
  defaults: {
    sortOrder: "0",
  },
  note: "Categories group services in the planner picker. The workbook importer skips records edited here. A category that still has services cannot be deleted.",
  loadFields: async () => fields,
  validate: (values) => {
    const errors: Record<string, string> = {};
    const defaultUnit = String(values.defaultUnit ?? "");

    if (
      defaultUnit &&
      !serviceUnitOptions.some((option) => option.value === defaultUnit)
    ) {
      errors.defaultUnit = "Choose a unit from the list.";
    }

    return errors;
  },
  columns: [
    {
      key: "name",
      label: "Category",
      cell: (row) => {
        const category = row as unknown as CategoryRow;
        return (
          <div className="min-w-48">
            <p className="font-medium text-foreground">{category.name}</p>
            <p className="line-clamp-2 text-xs text-muted-foreground">
              {category.definition}
            </p>
          </div>
        );
      },
    },
    {
      key: "defaultUnit",
      label: "Default unit",
      cell: (row) => (row as unknown as CategoryRow).defaultUnit ?? "—",
    },
    {
      key: "services",
      label: "Services",
      align: "right",
      cell: (row) => (row as unknown as CategoryRow)._count.services,
    },
    {
      key: "sortOrder",
      label: "Order",
      align: "right",
      cell: (row) => (row as unknown as CategoryRow).sortOrder,
    },
  ],
  loadFilters: async (): Promise<AdminFilter[]> => [],
  list: async ({ q, page, pageSize }) => {
    const where: Prisma.ServiceCategoryDefWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { definition: { contains: q, mode: "insensitive" } },
        { examples: { contains: q, mode: "insensitive" } },
      ];
    }

    const [rows, total] = await prisma.$transaction([
      prisma.serviceCategoryDef.findMany({
        where,
        include: { _count: { select: { services: true } } },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.serviceCategoryDef.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (name) => {
    const row = await prisma.serviceCategoryDef.findUnique({
      where: { name },
      include: { _count: { select: { services: true } } },
    });

    return row ? toFormValues(row) : null;
  },
  create: async (values) => {
    const data = toData(values);
    await prisma.serviceCategoryDef.create({ data });
    return data.name;
  },
  update: async (name, values) => {
    const existing = await prisma.serviceCategoryDef.findUnique({
      where: { name },
      select: { name: true },
    });

    if (!existing) {
      throw new AdminInputError("This service category no longer exists.");
    }

    const data = toData(values);
    await prisma.serviceCategoryDef.update({
      where: { name },
      data: { ...data, name },
    });

    return name;
  },
  remove: async (name) => {
    const existing = await prisma.serviceCategoryDef.findUnique({
      where: { name },
      select: { name: true },
    });

    if (!existing) {
      return [];
    }

    await prisma.serviceCategoryDef.delete({ where: { name } });
    return serviceCacheTags();
  },
  cacheTags: () => serviceCacheTags(),
};
