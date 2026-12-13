import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import {
  projectCategoryLabels,
  projectPhaseLabels,
  projectPhaseVariants,
} from "@/components/labels";
import { prisma } from "@/lib/db";
import { formatCurrency, formatPercent } from "@/lib/format";
import type { ProjectCategory, ProjectPhase } from "@/lib/types";

import { projectCategoryOptions, projectPhaseOptions } from "../options";
import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminOption,
  AdminRow,
  AdminValues,
} from "../types";

type ProjectRow = Prisma.CapitalProjectGetPayload<{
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
      label: "Project ID",
      type: "text",
      required: true,
      readOnlyOnEdit: true,
      maxLength: 80,
      group: "Identity",
      help: "Stable kebab-case identifier. Cannot change after create.",
      placeholder: "central-hospital-new-tower",
    },
    {
      name: "facilitySlug",
      label: "Facility",
      type: "select",
      required: true,
      options: await facilityOptions(),
      group: "Identity",
    },
    { name: "name", label: "Name", type: "text", required: true, maxLength: 180, group: "Identity" },
    {
      name: "category",
      label: "Category",
      type: "select",
      required: true,
      options: projectCategoryOptions,
      group: "Classification",
      half: true,
    },
    {
      name: "phase",
      label: "Phase",
      type: "select",
      required: true,
      options: projectPhaseOptions,
      group: "Classification",
      half: true,
    },
    {
      name: "budgetCents",
      label: "Budget",
      type: "money",
      required: true,
      group: "Budget and schedule",
      unit: "USD",
      half: true,
    },
    { name: "progressPct", label: "Progress", type: "integer", required: true, min: 0, max: 100, unit: "%", group: "Budget and schedule", half: true },
    { name: "startYear", label: "Start year", type: "integer", required: true, min: 1800, max: 2200, group: "Budget and schedule", half: true },
    { name: "targetYear", label: "Target year", type: "integer", required: true, min: 1800, max: 2200, group: "Budget and schedule", half: true },
    { name: "sortOrder", label: "Sort order", type: "integer", required: true, min: 0, max: 100_000, group: "Budget and schedule", half: true },
    { name: "description", label: "Description", type: "textarea", required: true, rows: 4, maxLength: 1_200, group: "Content" },
  ];
}

async function loadFilters(): Promise<AdminFilter[]> {
  return [
    { name: "facilitySlug", label: "Facility", options: await facilityOptions() },
    { name: "phase", label: "Phase", options: projectPhaseOptions },
    { name: "category", label: "Category", options: projectCategoryOptions },
  ];
}

function toFormValues(row: ProjectRow): AdminFormValues {
  return {
    id: row.id,
    facilitySlug: row.facilitySlug,
    name: row.name,
    category: row.category,
    phase: row.phase,
    budgetCents: (Number(row.budgetCents) / 100).toFixed(2),
    startYear: String(row.startYear),
    targetYear: String(row.targetYear),
    progressPct: String(row.progressPct),
    description: row.description,
    sortOrder: String(row.sortOrder),
  };
}

function toData(values: AdminValues) {
  return {
    id: String(values.id),
    facilitySlug: String(values.facilitySlug),
    name: String(values.name),
    category: String(values.category),
    phase: String(values.phase),
    // Prisma accepts a number for BIGINT; validation caps it at safe range.
    budgetCents: BigInt(Number(values.budgetCents)),
    startYear: Number(values.startYear),
    targetYear: Number(values.targetYear),
    progressPct: Number(values.progressPct),
    description: String(values.description),
    sortOrder: Number(values.sortOrder),
  };
}

function cacheTags(facilitySlug: string): string[] {
  return ["facilities", "projects", `facility-${facilitySlug}`];
}

export const projectsEntity: AdminEntity = {
  key: "projects",
  label: "Capital projects",
  singular: "project",
  group: "Portfolio",
  idField: "id",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  searchPlaceholder: "Search by project, facility or description",
  defaults: {
    category: "new-build",
    phase: "concept",
    progressPct: "0",
    sortOrder: "0",
  },
  validate: (values) => {
    const errors: Record<string, string> = {};
    const startYear = Number(values.startYear);
    const targetYear = Number(values.targetYear);

    if (
      Number.isFinite(startYear) &&
      Number.isFinite(targetYear) &&
      targetYear < startYear
    ) {
      errors.targetYear = "Target year cannot be before the start year.";
    }

    return errors;
  },
  columns: [
    {
      key: "name",
      label: "Project",
      cell: (row) => {
        const project = row as unknown as ProjectRow;
        return (
          <div className="min-w-48">
            <p className="font-medium text-foreground">{project.name}</p>
            <p className="text-xs text-muted-foreground">{project.id}</p>
          </div>
        );
      },
    },
    {
      key: "facility",
      label: "Facility",
      cell: (row) => (row as unknown as ProjectRow).facility.name,
    },
    {
      key: "phase",
      label: "Phase",
      cell: (row) => {
        const phase = (row as unknown as ProjectRow).phase as ProjectPhase;
        return (
          <Badge variant={projectPhaseVariants[phase]}>
            {projectPhaseLabels[phase]}
          </Badge>
        );
      },
    },
    {
      key: "category",
      label: "Category",
      cell: (row) =>
        projectCategoryLabels[(row as unknown as ProjectRow).category as ProjectCategory],
    },
    {
      key: "budget",
      label: "Budget",
      align: "right",
      cell: (row) => formatCurrency(Number((row as unknown as ProjectRow).budgetCents)),
    },
    {
      key: "schedule",
      label: "Schedule",
      align: "right",
      cell: (row) => {
        const project = row as unknown as ProjectRow;
        return `${project.startYear}–${project.targetYear}`;
      },
    },
    {
      key: "progress",
      label: "Progress",
      align: "right",
      cell: (row) => formatPercent((row as unknown as ProjectRow).progressPct),
    },
  ],
  loadFields,
  loadFilters,
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.CapitalProjectWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { id: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { facility: { name: { contains: q, mode: "insensitive" } } },
      ];
    }

    if (filters.facilitySlug) {
      where.facilitySlug = filters.facilitySlug;
    }

    if (filters.phase) {
      where.phase = filters.phase;
    }

    if (filters.category) {
      where.category = filters.category;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.capitalProject.findMany({
        where,
        include: { facility: { select: { name: true } } },
        orderBy: [{ facilitySlug: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.capitalProject.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.capitalProject.findUnique({
      where: { id },
      include: { facility: { select: { name: true } } },
    });
    return row ? toFormValues(row) : null;
  },
  create: async (values) => {
    const data = toData(values);
    await prisma.capitalProject.create({ data });
    return data.id;
  },
  update: async (id, values) => {
    await prisma.capitalProject.update({
      where: { id },
      data: { ...toData(values), id },
    });
    return id;
  },
  remove: async (id) => {
    const row = await prisma.capitalProject.findUnique({
      where: { id },
      select: { facilitySlug: true },
    });
    if (!row) {
      return [];
    }
    await prisma.capitalProject.delete({ where: { id } });
    return cacheTags(row.facilitySlug);
  },
  cacheTags: (values) => cacheTags(String(values.facilitySlug ?? "")),
};
