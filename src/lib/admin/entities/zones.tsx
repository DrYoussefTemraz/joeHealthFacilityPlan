import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import {
  zoneConditionLabels,
  zoneConditionVariants,
} from "@/components/labels";
import { prisma } from "@/lib/db";
import { formatArea, formatPercent } from "@/lib/format";
import type { ZoneCondition } from "@/lib/types";

import { zoneConditionOptions } from "../options";
import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminRow,
  AdminValues,
  AdminOption,
} from "../types";

type ZoneRow = Prisma.ZoneGetPayload<{
  include: { facility: { select: { name: true } } };
}>;

async function facilityOptions(): Promise<AdminOption[]> {
  const facilities = await prisma.facility.findMany({
    select: { slug: true, name: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return facilities.map((facility) => ({
    value: facility.slug,
    label: facility.name,
  }));
}

async function loadFields(): Promise<AdminField[]> {
  return [
    {
      name: "id",
      label: "Zone ID",
      type: "text",
      required: true,
      readOnlyOnEdit: true,
      maxLength: 80,
      group: "Identity",
      help: "Stable kebab-case identifier. Cannot change after create.",
      placeholder: "central-hospital-icu-zone",
    },
    {
      name: "facilitySlug",
      label: "Facility",
      type: "select",
      required: true,
      options: await facilityOptions(),
      group: "Identity",
    },
    { name: "name", label: "Name", type: "text", required: true, maxLength: 160, group: "Identity" },
    {
      name: "function",
      label: "Clinical function",
      type: "text",
      required: true,
      maxLength: 160,
      group: "Identity",
      help: "For example acute care, diagnostic, surgical or support.",
    },
    { name: "areaSqm", label: "Area", type: "integer", required: true, min: 0, unit: "m²", group: "Capacity", half: true },
    { name: "utilizationPct", label: "Utilization", type: "integer", required: true, min: 0, max: 100, unit: "%", group: "Capacity", half: true },
    {
      name: "condition",
      label: "Condition",
      type: "select",
      required: true,
      options: zoneConditionOptions,
      group: "Condition",
    },
    { name: "sortOrder", label: "Sort order", type: "integer", required: true, min: 0, max: 100_000, group: "Condition", half: true },
  ];
}

async function loadFilters(): Promise<AdminFilter[]> {
  return [
    { name: "facilitySlug", label: "Facility", options: await facilityOptions() },
    { name: "condition", label: "Condition", options: zoneConditionOptions },
  ];
}

function toFormValues(row: ZoneRow): AdminFormValues {
  return {
    id: row.id,
    facilitySlug: row.facilitySlug,
    name: row.name,
    function: row.function,
    areaSqm: String(row.areaSqm),
    utilizationPct: String(row.utilizationPct),
    condition: row.condition,
    sortOrder: String(row.sortOrder),
  };
}

function toData(values: AdminValues) {
  return {
    id: String(values.id),
    facilitySlug: String(values.facilitySlug),
    name: String(values.name),
    function: String(values.function),
    areaSqm: Number(values.areaSqm),
    utilizationPct: Number(values.utilizationPct),
    condition: String(values.condition),
    sortOrder: Number(values.sortOrder),
  };
}

function cacheTags(facilitySlug: string): string[] {
  return ["facilities", `facility-${facilitySlug}`];
}

export const zonesEntity: AdminEntity = {
  key: "zones",
  label: "Zones",
  singular: "zone",
  group: "Portfolio",
  idField: "id",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  searchPlaceholder: "Search by zone, facility or function",
  defaults: { condition: "good", sortOrder: "0", utilizationPct: "0", areaSqm: "0" },
  columns: [
    {
      key: "name",
      label: "Zone",
      cell: (row) => {
        const zone = row as unknown as ZoneRow;
        return (
          <div className="min-w-40">
            <p className="font-medium text-foreground">{zone.name}</p>
            <p className="text-xs text-muted-foreground">{zone.id}</p>
          </div>
        );
      },
    },
    {
      key: "facility",
      label: "Facility",
      cell: (row) => (row as unknown as ZoneRow).facility.name,
    },
    {
      key: "function",
      label: "Function",
      cell: (row) => (row as unknown as ZoneRow).function,
    },
    {
      key: "area",
      label: "Area",
      align: "right",
      cell: (row) => formatArea((row as unknown as ZoneRow).areaSqm),
    },
    {
      key: "utilization",
      label: "Utilization",
      align: "right",
      cell: (row) => formatPercent((row as unknown as ZoneRow).utilizationPct),
    },
    {
      key: "condition",
      label: "Condition",
      cell: (row) => {
        const condition = (row as unknown as ZoneRow).condition as ZoneCondition;
        return (
          <Badge variant={zoneConditionVariants[condition]}>
            {zoneConditionLabels[condition]}
          </Badge>
        );
      },
    },
  ],
  loadFields,
  loadFilters,
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.ZoneWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { id: { contains: q, mode: "insensitive" } },
        { function: { contains: q, mode: "insensitive" } },
        { facility: { name: { contains: q, mode: "insensitive" } } },
      ];
    }

    if (filters.facilitySlug) {
      where.facilitySlug = filters.facilitySlug;
    }

    if (filters.condition) {
      where.condition = filters.condition;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.zone.findMany({
        where,
        include: { facility: { select: { name: true } } },
        orderBy: [{ facilitySlug: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.zone.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.zone.findUnique({
      where: { id },
      include: { facility: { select: { name: true } } },
    });
    return row ? toFormValues(row) : null;
  },
  create: async (values) => {
    const data = toData(values);
    await prisma.zone.create({ data });
    return data.id;
  },
  update: async (id, values) => {
    await prisma.zone.update({
      where: { id },
      data: { ...toData(values), id },
    });
    return id;
  },
  remove: async (id) => {
    const row = await prisma.zone.findUnique({
      where: { id },
      select: { facilitySlug: true },
    });
    if (!row) {
      return [];
    }
    await prisma.zone.delete({ where: { id } });
    return cacheTags(row.facilitySlug);
  },
  cacheTags: (values) => cacheTags(String(values.facilitySlug ?? "")),
};
