import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import {
  facilityStatusLabels,
  facilityStatusVariants,
  facilityTypeLabels,
} from "@/components/labels";
import { prisma } from "@/lib/db";
import { formatPercent } from "@/lib/format";
import type { FacilityStatus, FacilityType } from "@/lib/types";

import { facilityStatusOptions, facilityTypeOptions } from "../options";
import type {
  AdminEntity,
  AdminField,
  AdminFormValues,
  AdminRow,
  AdminValues,
} from "../types";

type FacilityRecord = Prisma.FacilityGetPayload<Record<string, never>>;
type FacilityRow = FacilityRecord & {
  _count: { zones: number; projects: number };
};

const fields: AdminField[] = [
  {
    name: "slug",
    label: "Slug",
    type: "text",
    required: true,
    readOnlyOnEdit: true,
    maxLength: 80,
    group: "Identity",
    help: "URL-safe identifier used by /facilities/[slug]. Cannot change after create.",
    placeholder: "central-hospital",
  },
  { name: "name", label: "Name", type: "text", required: true, maxLength: 160, group: "Identity" },
  { name: "type", label: "Facility type", type: "select", required: true, options: facilityTypeOptions, group: "Identity" },
  { name: "status", label: "Status", type: "select", required: true, options: facilityStatusOptions, group: "Identity" },
  { name: "city", label: "City", type: "text", required: true, maxLength: 120, group: "Location" },
  { name: "region", label: "Region", type: "text", required: true, maxLength: 120, group: "Location" },
  { name: "openedYear", label: "Opened year", type: "integer", required: true, min: 1800, max: 2200, group: "Capacity", half: true },
  { name: "occupancyPct", label: "Occupancy", type: "integer", required: true, min: 0, max: 100, unit: "%", group: "Capacity", half: true },
  { name: "siteAreaSqm", label: "Site area", type: "integer", required: true, min: 0, unit: "m²", group: "Capacity", half: true },
  { name: "grossFloorAreaSqm", label: "Gross floor area", type: "integer", required: true, min: 0, unit: "m²", group: "Capacity", half: true },
  { name: "licensedBeds", label: "Licensed beds", type: "integer", min: 0, max: 100_000, group: "Capacity", half: true, help: "Leave empty for outpatient sites." },
  { name: "sortOrder", label: "Sort order", type: "integer", required: true, min: 0, max: 100_000, group: "Capacity", half: true },
  { name: "summary", label: "Summary", type: "textarea", required: true, rows: 4, maxLength: 1_200, group: "Content" },
  { name: "serviceLines", label: "Service lines", type: "list", help: "One service line per line.", group: "Content" },
];

function toFormValues(row: FacilityRecord): AdminFormValues {
  return {
    slug: row.slug,
    name: row.name,
    type: row.type,
    status: row.status,
    city: row.city,
    region: row.region,
    openedYear: String(row.openedYear),
    siteAreaSqm: String(row.siteAreaSqm),
    grossFloorAreaSqm: String(row.grossFloorAreaSqm),
    licensedBeds: row.licensedBeds === null ? "" : String(row.licensedBeds),
    occupancyPct: String(row.occupancyPct),
    summary: row.summary,
    serviceLines: row.serviceLines,
    sortOrder: String(row.sortOrder),
  };
}

function toData(values: AdminValues) {
  return {
    slug: String(values.slug),
    name: String(values.name),
    type: String(values.type),
    status: String(values.status),
    city: String(values.city),
    region: String(values.region),
    openedYear: Number(values.openedYear),
    siteAreaSqm: Number(values.siteAreaSqm),
    grossFloorAreaSqm: Number(values.grossFloorAreaSqm),
    licensedBeds: values.licensedBeds === null ? null : Number(values.licensedBeds),
    occupancyPct: Number(values.occupancyPct),
    summary: String(values.summary),
    serviceLines: (values.serviceLines as string[]) ?? [],
    sortOrder: Number(values.sortOrder),
  };
}

function cacheTags(slug: string): string[] {
  return ["facilities", "projects", `facility-${slug}`];
}

export const facilitiesEntity: AdminEntity = {
  key: "facilities",
  label: "Facilities",
  singular: "facility",
  group: "Portfolio",
  idField: "slug",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  searchPlaceholder: "Search by name, slug or city",
  defaults: {
    type: "hospital",
    status: "planning",
    occupancyPct: "0",
    siteAreaSqm: "0",
    grossFloorAreaSqm: "0",
    sortOrder: "0",
  },
  columns: [
    {
      key: "name",
      label: "Facility",
      cell: (row) => {
        const facility = row as unknown as FacilityRow;
        return (
          <div className="min-w-40">
            <p className="font-medium text-foreground">{facility.name}</p>
            <p className="text-xs text-muted-foreground">{facility.slug}</p>
          </div>
        );
      },
    },
    {
      key: "type",
      label: "Type",
      cell: (row) => facilityTypeLabels[(row as unknown as FacilityRow).type as FacilityType],
    },
    {
      key: "status",
      label: "Status",
      cell: (row) => {
        const status = (row as unknown as FacilityRow).status as FacilityStatus;
        return <Badge variant={facilityStatusVariants[status]}>{facilityStatusLabels[status]}</Badge>;
      },
    },
    {
      key: "location",
      label: "Location",
      cell: (row) => {
        const facility = row as unknown as FacilityRow;
        return `${facility.city}, ${facility.region}`;
      },
    },
    {
      key: "occupancy",
      label: "Occupancy",
      align: "right",
      cell: (row) => formatPercent((row as unknown as FacilityRow).occupancyPct),
    },
    {
      key: "zones",
      label: "Zones",
      align: "right",
      cell: (row) => (row as unknown as FacilityRow)._count.zones,
    },
    {
      key: "projects",
      label: "Projects",
      align: "right",
      cell: (row) => (row as unknown as FacilityRow)._count.projects,
    },
  ],
  loadFields: async () => fields,
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.FacilityWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
        { city: { contains: q, mode: "insensitive" } },
        { region: { contains: q, mode: "insensitive" } },
      ];
    }

    if (filters.status) {
      where.status = filters.status;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.facility.findMany({
        where,
        include: { _count: { select: { zones: true, projects: true } } },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.facility.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (slug) => {
    const row = await prisma.facility.findUnique({ where: { slug } });
    return row ? toFormValues(row) : null;
  },
  create: async (values) => {
    const data = toData(values);
    await prisma.facility.create({ data });
    return data.slug;
  },
  update: async (slug, values) => {
    await prisma.facility.update({
      where: { slug },
      data: { ...toData(values), slug },
    });
    return slug;
  },
  remove: async (slug) => {
    const row = await prisma.facility.findUnique({
      where: { slug },
      select: { slug: true },
    });
    if (!row) {
      return [];
    }
    await prisma.facility.delete({ where: { slug } });
    return cacheTags(row.slug);
  },
  cacheTags: (values) => cacheTags(String(values.slug ?? "")),
};
