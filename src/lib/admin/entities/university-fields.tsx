import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";

import { AdminInputError } from "../errors";
import type {
  AdminEntity,
  AdminField,
  AdminFormValues,
  AdminRow,
  AdminValues,
} from "../types";

import { universityCacheTags } from "./university-shared";

type FieldRow = Prisma.UniversityFieldGetPayload<{
  include: { _count: { select: { programs: true } } };
}>;

const fields: AdminField[] = [
  {
    name: "id",
    label: "Field ID",
    type: "text",
    required: true,
    readOnlyOnEdit: true,
    maxLength: 90,
    group: "Identity",
    help: "Stable kebab-case identifier, for example university-field-engineering.",
  },
  {
    name: "name",
    label: "Field name",
    type: "text",
    required: true,
    maxLength: 160,
    group: "Identity",
  },
  {
    name: "description",
    label: "Description",
    type: "textarea",
    required: true,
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

function toFormValues(row: FieldRow): AdminFormValues {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    sortOrder: String(row.sortOrder),
  };
}

function toData(values: AdminValues) {
  return {
    id: String(values.id).trim(),
    name: String(values.name).trim(),
    description: String(values.description).trim(),
    sortOrder: Number(values.sortOrder),
  };
}

export const universityFieldsEntity: AdminEntity = {
  key: "university-fields",
  label: "University fields",
  singular: "university field",
  group: "Planner catalog",
  idField: "id",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  resettable: false,
  searchPlaceholder: "Search by field, ID or description",
  defaults: {
    sortOrder: "0",
  },
  note: "Study fields group the university programmes. Authored rows survive db:seed while edited or admin-created rows are kept; deleting a field also deletes its programmes.",
  validate: (values) => {
    const errors: Record<string, string> = {};
    const id = String(values.id ?? "").trim();

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
      errors.id = "Use a kebab-case id such as university-field-engineering.";
    }

    return errors;
  },
  columns: [
    {
      key: "name",
      label: "Field",
      cell: (row) => {
        const field = row as unknown as FieldRow;
        return (
          <div className="min-w-48">
            <p className="font-medium text-foreground">{field.name}</p>
            <p className="text-xs text-muted-foreground">{field.id}</p>
          </div>
        );
      },
    },
    {
      key: "programs",
      label: "Programmes",
      align: "right",
      cell: (row) => (row as unknown as FieldRow)._count.programs,
    },
    {
      key: "sortOrder",
      label: "Order",
      align: "right",
      cell: (row) => (row as unknown as FieldRow).sortOrder,
    },
  ],
  loadFields: async () => fields,
  list: async ({ q, page, pageSize }) => {
    const where: Prisma.UniversityFieldWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { id: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    const [rows, total] = await prisma.$transaction([
      prisma.universityField.findMany({
        where,
        include: { _count: { select: { programs: true } } },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.universityField.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.universityField.findUnique({
      where: { id },
      include: { _count: { select: { programs: true } } },
    });
    return row ? toFormValues(row) : null;
  },
  create: async (values) => {
    const data = toData(values);
    await prisma.universityField.create({
      data: { ...data, adminEdited: true },
    });
    return data.id;
  },
  update: async (id, values) => {
    const existing = await prisma.universityField.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AdminInputError("This university field no longer exists.");
    }
    const data = toData(values);
    await prisma.universityField.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        sortOrder: data.sortOrder,
        adminEdited: true,
      },
    });
    return id;
  },
  remove: async (id) => {
    const row = await prisma.universityField.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!row) {
      return [];
    }
    await prisma.universityField.delete({ where: { id } });
    return universityCacheTags();
  },
  cacheTags: () => universityCacheTags(),
};
