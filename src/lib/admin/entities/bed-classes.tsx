import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import {
  bedClassGroupLabels,
  plannerVerticalLabels,
} from "@/components/labels";
import { prisma } from "@/lib/db";
import { isBedClassGroup } from "@/lib/planner-data/bed-classes";
import type { BedClassGroup, PlannerVertical } from "@/lib/types";

import {
  bedClassGroupOptions,
  plannerVerticalOptions,
} from "../options";
import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminRow,
  AdminValues,
} from "../types";

import { bedClassCacheTags } from "./bed-class-shared";

type BedClassRow = Prisma.BedClassGetPayload<Record<string, never>>;

const fields: AdminField[] = [
  {
    name: "id",
    label: "Bed class ID",
    type: "text",
    required: true,
    readOnlyOnEdit: true,
    maxLength: 90,
    group: "Identity",
    help: "Stable kebab-case identifier, for example incubator-transport.",
  },
  {
    name: "vertical",
    label: "Planner",
    type: "select",
    required: true,
    readOnlyOnEdit: true,
    options: plannerVerticalOptions,
    group: "Identity",
    help: "Cannot change after create; it selects which planner shows the class.",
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
    name: "shortName",
    label: "Short name",
    type: "text",
    required: true,
    maxLength: 80,
    group: "Identity",
    help: "Used in room badges, for example ICU or Transport.",
  },
  {
    name: "group",
    label: "Class group",
    type: "select",
    required: true,
    options: bedClassGroupOptions,
    group: "Classification",
  },
  {
    name: "includeInBedCount",
    label: "Include in headline bed total",
    type: "boolean",
    group: "Classification",
    help: "Turn off for spaces that stay visible but are not counted as beds, such as nursery bassinets, procedure spaces or staff beds.",
  },
  {
    name: "unitLabel",
    label: "Unit label",
    type: "text",
    maxLength: 40,
    group: "Classification",
    placeholder: "bed",
    help: "Singular noun used in badges: bed, incubator, bassinet, space or warmer.",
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

function toFormValues(row: BedClassRow): AdminFormValues {
  return {
    id: row.id,
    vertical: row.vertical,
    name: row.name,
    shortName: row.shortName,
    group: row.group,
    includeInBedCount: row.includeInBedCount,
    unitLabel: row.unitLabel ?? "",
    description: row.description ?? "",
    sortOrder: String(row.sortOrder),
  };
}

function optionalText(value: unknown): string | null {
  const text = String(value ?? "").trim();
  return text || null;
}

function toData(values: AdminValues) {
  return {
    id: String(values.id),
    vertical: String(values.vertical ?? "healthcare") as PlannerVertical,
    name: String(values.name),
    shortName: String(values.shortName),
    group: String(values.group) as BedClassGroup,
    includeInBedCount: Boolean(values.includeInBedCount),
    unitLabel: optionalText(values.unitLabel),
    description: optionalText(values.description),
    sortOrder: Number(values.sortOrder),
  };
}

export const bedClassesEntity: AdminEntity = {
  key: "bed-classes",
  label: "Bed classes",
  singular: "bed class",
  group: "Planner catalog",
  idField: "id",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  resettable: true,
  searchPlaceholder: "Search by bed class, ID or description",
  defaults: {
    vertical: "healthcare",
    group: "inpatient",
    includeInBedCount: true,
    unitLabel: "bed",
    description: "",
    sortOrder: "0",
  },
  note: "Bed classes control the headline bed figure. Nursery bassinets, procedure, treatment and staff spaces can stay visible without being counted. Seeding replaces these rows.",
  validate: (values) => {
    const errors: Record<string, string> = {};
    const group = String(values.group ?? "");

    if (!isBedClassGroup(group)) {
      errors.group = "Choose a valid bed class group.";
    }

    return errors;
  },
  columns: [
    {
      key: "name",
      label: "Bed class",
      cell: (row) => {
        const bedClass = row as unknown as BedClassRow;
        return (
          <div className="min-w-48">
            <p className="font-medium text-foreground">{bedClass.name}</p>
            <p className="text-xs text-muted-foreground">{bedClass.id}</p>
          </div>
        );
      },
    },
    {
      key: "vertical",
      label: "Planner",
      cell: (row) => {
        const vertical = (row as unknown as BedClassRow)
          .vertical as PlannerVertical;
        return (
          <Badge variant={vertical === "hospitality" ? "brand" : "neutral"}>
            {plannerVerticalLabels[vertical]}
          </Badge>
        );
      },
    },
    {
      key: "group",
      label: "Group",
      cell: (row) =>
        bedClassGroupLabels[
          (row as unknown as BedClassRow).group as BedClassGroup
        ] ?? (row as unknown as BedClassRow).group,
    },
    {
      key: "include",
      label: "Headline",
      cell: (row) =>
        (row as unknown as BedClassRow).includeInBedCount ? (
          <Badge variant="good">Counted</Badge>
        ) : (
          <Badge variant="neutral">Separate</Badge>
        ),
    },
    {
      key: "unit",
      label: "Unit",
      cell: (row) => (row as unknown as BedClassRow).unitLabel ?? "bed",
    },
    {
      key: "sortOrder",
      label: "Order",
      align: "right",
      cell: (row) => (row as unknown as BedClassRow).sortOrder,
    },
  ],
  loadFields: async () => fields,
  loadFilters: async (): Promise<AdminFilter[]> => [
    { name: "vertical", label: "Planner", options: plannerVerticalOptions },
    { name: "group", label: "Group", options: bedClassGroupOptions },
  ],
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.BedClassWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { shortName: { contains: q, mode: "insensitive" } },
        { id: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    if (filters.vertical) {
      where.vertical = filters.vertical;
    }

    if (filters.group) {
      where.group = filters.group;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.bedClass.findMany({
        where,
        orderBy: [{ vertical: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.bedClass.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.bedClass.findUnique({ where: { id } });
    return row ? toFormValues(row) : null;
  },
  create: async (values) => {
    const data = toData(values);
    await prisma.bedClass.create({ data });
    return data.id;
  },
  update: async (id, values) => {
    const data = toData(values);
    const existing = await prisma.bedClass.findUnique({
      where: { id },
      select: { vertical: true },
    });

    if (!existing) {
      throw new Error("This bed class no longer exists.");
    }

    await prisma.bedClass.update({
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
    const row = await prisma.bedClass.findUnique({
      where: { id },
      select: { vertical: true },
    });
    if (!row) {
      return [];
    }
    await prisma.bedClass.delete({ where: { id } });
    return bedClassCacheTags(row.vertical);
  },
  cacheTags: (values) => bedClassCacheTags(String(values.vertical ?? "")),
};
