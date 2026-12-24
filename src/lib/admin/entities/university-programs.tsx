import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import type { UniversityProgramRoom } from "@/lib/types";

import { AdminInputError } from "../errors";
import type {
  AdminEntity,
  AdminField,
  AdminFormValues,
  AdminRow,
  AdminValues,
} from "../types";

import {
  assertProgramRoomTemplates,
  assertUniversityField,
  formatProgramRoomLines,
  parseProgramRoomLines,
  universityCacheTags,
  universityFieldOptions,
} from "./university-shared";

type ProgramRow = Prisma.UniversityProgramGetPayload<{
  include: { field: { select: { name: true } } };
}>;

function readRooms(value: unknown): UniversityProgramRoom[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((room) => {
    if (
      typeof room === "object" &&
      room !== null &&
      typeof (room as { templateId?: unknown }).templateId === "string"
    ) {
      const quantity = Number(
        (room as { quantity?: unknown }).quantity ?? 1,
      );
      return [
        {
          templateId: (room as { templateId: string }).templateId,
          quantity: Number.isFinite(quantity) && quantity >= 1 ? quantity : 1,
        },
      ];
    }
    return [];
  });
}

async function loadFields(): Promise<AdminField[]> {
  return [
    {
      name: "id",
      label: "Programme ID",
      type: "text",
      required: true,
      readOnlyOnEdit: true,
      maxLength: 90,
      group: "Identity",
      help: "Stable kebab-case identifier, for example university-program-architecture.",
    },
    {
      name: "fieldId",
      label: "Field",
      type: "select",
      required: true,
      options: await universityFieldOptions(),
      group: "Identity",
    },
    {
      name: "name",
      label: "Programme name",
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
      name: "requiredRooms",
      label: "Required teaching and lab spaces",
      type: "list",
      required: true,
      rows: 6,
      group: "Room requirements",
      placeholder: "university-anatomy-lab:1",
      help: "One university room template per line as templateId:quantity (quantity defaults to 1). Coverage in the planner fails until each required space is placed.",
    },
    {
      name: "recommendedRooms",
      label: "Recommended spaces",
      type: "list",
      rows: 4,
      group: "Room requirements",
      placeholder: "university-examination-hall:1",
      help: "Optional additional university room templates in the same templateId:quantity format.",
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

function toFormValues(row: ProgramRow): AdminFormValues {
  return {
    id: row.id,
    fieldId: row.fieldId,
    name: row.name,
    description: row.description,
    requiredRooms: formatProgramRoomLines(readRooms(row.requiredRooms)),
    recommendedRooms: formatProgramRoomLines(readRooms(row.recommendedRooms)),
    sortOrder: String(row.sortOrder),
  };
}

function toData(values: AdminValues) {
  const required = parseProgramRoomLines(values.requiredRooms);
  const recommended = parseProgramRoomLines(values.recommendedRooms);

  return {
    id: String(values.id).trim(),
    fieldId: String(values.fieldId),
    name: String(values.name).trim(),
    description: String(values.description).trim(),
    requiredRooms: required.rooms,
    recommendedRooms: recommended.rooms,
    sortOrder: Number(values.sortOrder),
  };
}

export const universityProgramsEntity: AdminEntity = {
  key: "university-programs",
  label: "University programmes",
  singular: "university programme",
  group: "Planner catalog",
  idField: "id",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  resettable: false,
  pageSize: 50,
  searchPlaceholder: "Search by programme, ID, field or description",
  defaults: {
    fieldId: "",
    requiredRooms: [],
    recommendedRooms: [],
    sortOrder: "0",
  },
  note: "Programmes list the teaching and lab spaces the university planner checks once ticked. Authored rows survive db:seed while edited or admin-created rows are kept.",
  validate: (values) => {
    const errors: Record<string, string> = {};
    const id = String(values.id ?? "").trim();
    const required = parseProgramRoomLines(values.requiredRooms);
    const recommended = parseProgramRoomLines(values.recommendedRooms);

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
      errors.id = "Use a kebab-case id.";
    }
    if (required.errors.length > 0) {
      errors.requiredRooms = required.errors.join(" ");
    } else if (required.rooms.length === 0) {
      errors.requiredRooms =
        "Add at least one required teaching or lab space (templateId:quantity).";
    }
    if (recommended.errors.length > 0) {
      errors.recommendedRooms = recommended.errors.join(" ");
    }
    if (!String(values.fieldId ?? "").trim()) {
      errors.fieldId = "Choose a university field.";
    }

    return errors;
  },
  columns: [
    {
      key: "name",
      label: "Programme",
      cell: (row) => {
        const program = row as unknown as ProgramRow;
        return (
          <div className="min-w-48">
            <p className="font-medium text-foreground">{program.name}</p>
            <p className="text-xs text-muted-foreground">{program.id}</p>
          </div>
        );
      },
    },
    {
      key: "field",
      label: "Field",
      cell: (row) => (row as unknown as ProgramRow).field.name,
    },
    {
      key: "required",
      label: "Required spaces",
      align: "right",
      cell: (row) =>
        readRooms((row as unknown as ProgramRow).requiredRooms).length,
    },
    {
      key: "recommended",
      label: "Recommended",
      align: "right",
      cell: (row) =>
        readRooms((row as unknown as ProgramRow).recommendedRooms).length,
    },
    {
      key: "sortOrder",
      label: "Order",
      align: "right",
      cell: (row) => (row as unknown as ProgramRow).sortOrder,
    },
  ],
  loadFields,
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.UniversityProgramWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { id: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { field: { name: { contains: q, mode: "insensitive" } } },
      ];
    }

    if (filters.fieldId) {
      where.fieldId = filters.fieldId;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.universityProgram.findMany({
        where,
        include: { field: { select: { name: true } } },
        orderBy: [{ fieldId: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.universityProgram.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.universityProgram.findUnique({
      where: { id },
      include: { field: { select: { name: true } } },
    });
    return row ? toFormValues(row) : null;
  },
  loadFilters: async () => [
    {
      name: "fieldId",
      label: "Field",
      options: await universityFieldOptions(),
    },
  ],
  create: async (values) => {
    const data = toData(values);
    await assertUniversityField(data.fieldId);
    await assertProgramRoomTemplates(data.requiredRooms, "requiredRooms");
    await assertProgramRoomTemplates(
      data.recommendedRooms,
      "recommendedRooms",
    );

    await prisma.universityProgram.create({
      data: {
        ...data,
        requiredRooms: data.requiredRooms as unknown as Prisma.InputJsonValue,
        recommendedRooms:
          data.recommendedRooms as unknown as Prisma.InputJsonValue,
        adminEdited: true,
      },
    });
    return data.id;
  },
  update: async (id, values) => {
    const existing = await prisma.universityProgram.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new AdminInputError("This university programme no longer exists.");
    }

    const data = toData(values);
    await assertUniversityField(data.fieldId);
    await assertProgramRoomTemplates(data.requiredRooms, "requiredRooms");
    await assertProgramRoomTemplates(
      data.recommendedRooms,
      "recommendedRooms",
    );

    await prisma.universityProgram.update({
      where: { id },
      data: {
        fieldId: data.fieldId,
        name: data.name,
        description: data.description,
        requiredRooms: data.requiredRooms as unknown as Prisma.InputJsonValue,
        recommendedRooms:
          data.recommendedRooms as unknown as Prisma.InputJsonValue,
        sortOrder: data.sortOrder,
        adminEdited: true,
      },
    });
    return id;
  },
  remove: async (id) => {
    const row = await prisma.universityProgram.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!row) {
      return [];
    }
    await prisma.universityProgram.delete({ where: { id } });
    return universityCacheTags();
  },
  cacheTags: () => universityCacheTags(),
};
