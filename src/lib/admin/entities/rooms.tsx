import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import {
  plannerVerticalLabels,
  roomCategoryLabels,
} from "@/components/labels";
import { prisma } from "@/lib/db";
import { formatArea } from "@/lib/format";
import { getRoomCategoryOrder } from "@/lib/planner/catalog";
import type { PlannerVertical, RoomCategory } from "@/lib/types";

import { AdminInputError } from "../errors";
import {
  areaConfidenceOptions,
  ihfgMatchTypeLabels,
  ihfgMatchTypeOptions,
  medicalUtilityOptions,
  plannerVerticalOptions,
  roomCategoryOptions,
} from "../options";
import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminRow,
  AdminOption,
  AdminValues,
  SetupRow,
} from "../types";
import { assertBedClass, bedClassOptions } from "./bed-class-shared";
import {
  assertStaffingDepartment,
  staffingDepartmentOptions,
} from "./staffing-shared";

type RoomRecord = Prisma.RoomTemplateGetPayload<Record<string, never>>;
type RoomRow = RoomRecord & {
  _count: { recommendedSetup: number };
};

async function departmentOptions(): Promise<AdminOption[]> {
  const departments = await prisma.serviceDepartment.findMany({
    select: { code: true, name: true },
    orderBy: { name: "asc" },
    take: 500,
  });

  return departments.map((department) => ({
    value: department.code,
    label: `${department.name} (${department.code})`,
  }));
}

async function loadFields(): Promise<AdminField[]> {
  return [
    {
      name: "id",
      label: "Room ID",
      type: "text",
      required: true,
      readOnlyOnEdit: true,
      maxLength: 90,
      group: "Identity",
      help: "Stable kebab-case identifier. Hotel rooms start with hotel-.",
    },
    {
      name: "vertical",
      label: "Planner",
      type: "select",
      required: true,
      readOnlyOnEdit: true,
      options: plannerVerticalOptions,
      group: "Identity",
      help: "Cannot change after create; it selects which planner shows the room.",
    },
    { name: "name", label: "Name", type: "text", required: true, maxLength: 160, group: "Identity" },
    { name: "category", label: "Category", type: "select", required: true, options: roomCategoryOptions, group: "Identity" },
    { name: "description", label: "Description", type: "textarea", required: true, rows: 3, maxLength: 1_200, group: "Content" },
    { name: "defaultAreaSqm", label: "Default area", type: "integer", required: true, min: 0, unit: "m²", group: "Capacity", half: true },
    {
      name: "patientBeds",
      label: "Default beds",
      type: "integer",
      required: true,
      min: 0,
      max: 100,
      group: "Capacity",
      half: true,
      help: "Template default. Each placed room can override it, including a valid 0.",
    },
    {
      name: "defaultBedClassId",
      label: "Default bed class",
      type: "select",
      options: await bedClassOptions(),
      group: "Capacity",
      help: "Clinical bed class used by the planner until a room overrides it.",
    },
    {
      name: "defaultServiceDepartmentCode",
      label: "Default service department",
      type: "select",
      healthcareOnly: true,
      options: await departmentOptions(),
      group: "Services",
      help: "Optional profile that narrows the service picker for this room.",
    },
    {
      name: "defaultStaffingDepartmentId",
      label: "Default staffing department",
      type: "select",
      options: await staffingDepartmentOptions(),
      group: "Staffing",
      help: "Optional HR department used by the planner's HR tab. A saved plan can still override it on the room.",
    },
    {
      name: "utilities",
      label: "Utilities",
      type: "multiselect",
      options: medicalUtilityOptions,
      group: "Services",
    },
    { name: "ihfgCode", label: "iHFG code", type: "text", healthcareOnly: true, maxLength: 40, group: "iHFG (healthcare only)", half: true },
    { name: "ihfgMatchType", label: "iHFG match", type: "select", healthcareOnly: true, options: ihfgMatchTypeOptions, group: "iHFG (healthcare only)", half: true },
    { name: "ihfgName", label: "iHFG name", type: "text", healthcareOnly: true, maxLength: 200, group: "iHFG (healthcare only)" },
    { name: "ihfgUrl", label: "iHFG URL", type: "text", healthcareOnly: true, maxLength: 500, group: "iHFG (healthcare only)" },
    { name: "minimumAreaSqm", label: "iHFG minimum area", type: "integer", healthcareOnly: true, min: 0, unit: "m²", group: "iHFG (healthcare only)", half: true },
    { name: "areaConfidence", label: "Area confidence", type: "select", healthcareOnly: true, options: areaConfidenceOptions, group: "iHFG (healthcare only)", half: true },
    { name: "sortOrder", label: "Sort order", type: "integer", required: true, min: 0, max: 100_000, group: "Ordering", half: true },
    {
      name: "recommendedSetup",
      label: "Recommended setup",
      type: "setup",
      group: "Recommended setup",
      help: "Suggested items shown when this room is added to a plan. Only items from the same planner can be added.",
    },
  ];
}

function toFormValues(row: RoomRecord): AdminFormValues {
  return {
    id: row.id,
    vertical: row.vertical,
    name: row.name,
    category: row.category,
    description: row.description,
    defaultAreaSqm: String(row.defaultAreaSqm),
    patientBeds: String(row.patientBeds),
    defaultBedClassId: row.defaultBedClassId ?? "",
    defaultServiceDepartmentCode: row.defaultServiceDepartmentCode ?? "",
    defaultStaffingDepartmentId: row.defaultStaffingDepartmentId ?? "",
    utilities: row.utilities,
    ihfgCode: row.ihfgCode ?? "",
    ihfgName: row.ihfgName ?? "",
    ihfgUrl: row.ihfgUrl ?? "",
    ihfgMatchType: row.ihfgMatchType ?? "",
    minimumAreaSqm:
      row.minimumAreaSqm === null ? "" : String(row.minimumAreaSqm),
    areaConfidence: row.areaConfidence ?? "",
    sortOrder: String(row.sortOrder),
    recommendedSetup: [],
  };
}

function optionalText(value: unknown): string | null {
  const text = String(value ?? "").trim();
  return text || null;
}

function toData(values: AdminValues) {
  const setup = (values.recommendedSetup as SetupRow[]) ?? [];

  return {
    data: {
      id: String(values.id),
      vertical: String(values.vertical),
      name: String(values.name),
      category: String(values.category),
      description: String(values.description),
      defaultAreaSqm: Number(values.defaultAreaSqm),
      patientBeds: Number(values.patientBeds),
      defaultBedClassId: optionalText(values.defaultBedClassId),
      defaultServiceDepartmentCode: optionalText(
        values.defaultServiceDepartmentCode,
      ),
      defaultStaffingDepartmentId: optionalText(
        values.defaultStaffingDepartmentId,
      ),
      utilities: (values.utilities as string[]) ?? [],
      ihfgCode: optionalText(values.ihfgCode),
      ihfgName: optionalText(values.ihfgName),
      ihfgUrl: optionalText(values.ihfgUrl),
      ihfgMatchType: optionalText(values.ihfgMatchType),
      minimumAreaSqm:
        values.minimumAreaSqm === null || values.minimumAreaSqm === undefined
          ? null
          : Number(values.minimumAreaSqm),
      areaConfidence: optionalText(values.areaConfidence),
      sortOrder: Number(values.sortOrder),
    },
    setup,
  };
}

async function assertSetupAssets(vertical: string, setup: SetupRow[]) {
  if (setup.length === 0) {
    return;
  }

  const assets = await prisma.assetTemplate.findMany({
    where: { id: { in: setup.map((row) => row.assetId) } },
    select: { id: true, name: true, vertical: true },
  });

  if (assets.length !== setup.length) {
    throw new AdminInputError(
      "One or more setup items no longer exist. Refresh the page and try again.",
      "recommendedSetup",
    );
  }

  const wrongVertical = assets.find((asset) => asset.vertical !== vertical);

  if (wrongVertical) {
    throw new AdminInputError(
      `"${wrongVertical.name}" belongs to the other planner. Remove it from the setup.`,
      "recommendedSetup",
    );
  }
}

function cacheTags(vertical: string): string[] {
  return ["planner-catalog", `planner-catalog-${vertical}`];
}

export const roomsEntity: AdminEntity = {
  key: "rooms",
  label: "Rooms",
  singular: "room",
  group: "Planner catalog",
  idField: "id",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  resettable: true,
  searchPlaceholder: "Search by room, ID or description",
  defaults: {
    vertical: "healthcare",
    patientBeds: "0",
    defaultBedClassId: "",
    defaultAreaSqm: "0",
    sortOrder: "0",
    utilities: [],
    recommendedSetup: [],
  },
  note: "Changes affect the planners immediately after save. Deleting a room also removes it from every preset that uses it.",
  validate: (values) => {
    const errors: Record<string, string> = {};
    const defaultArea = Number(values.defaultAreaSqm);
    const minimumArea = values.minimumAreaSqm;
    const vertical = String(values.vertical ?? "healthcare") as PlannerVertical;
    const category = String(values.category ?? "");

    if (!getRoomCategoryOrder(vertical).includes(category as RoomCategory)) {
      errors.category =
        "Choose a room category that belongs to this planner.";
    }

    if (
      minimumArea !== null &&
      minimumArea !== undefined &&
      Number.isFinite(defaultArea) &&
      Number.isFinite(Number(minimumArea)) &&
      defaultArea < Number(minimumArea)
    ) {
      errors.defaultAreaSqm =
        "Default area cannot be below the iHFG minimum area.";
    }

    return errors;
  },
  columns: [
    {
      key: "name",
      label: "Room",
      cell: (row) => {
        const room = row as unknown as RoomRow;
        return (
          <div className="min-w-48">
            <p className="font-medium text-foreground">{room.name}</p>
            <p className="text-xs text-muted-foreground">{room.id}</p>
          </div>
        );
      },
    },
    {
      key: "vertical",
      label: "Planner",
      cell: (row) => {
        const vertical = (row as unknown as RoomRow).vertical as PlannerVertical;
        return (
          <Badge variant={vertical === "hospitality" ? "brand" : "neutral"}>
            {plannerVerticalLabels[vertical]}
          </Badge>
        );
      },
    },
    {
      key: "category",
      label: "Category",
      cell: (row) =>
        roomCategoryLabels[(row as unknown as RoomRow).category as RoomCategory],
    },
    {
      key: "area",
      label: "Area",
      align: "right",
      cell: (row) => formatArea((row as unknown as RoomRow).defaultAreaSqm),
    },
    {
      key: "beds",
      label: "Default beds",
      align: "right",
      cell: (row) => (row as unknown as RoomRow).patientBeds,
    },
    {
      key: "setup",
      label: "Setup",
      align: "right",
      cell: (row) => (row as unknown as RoomRow)._count.recommendedSetup,
    },
    {
      key: "ihfg",
      label: "iHFG",
      cell: (row) => {
        const room = row as unknown as RoomRow;
        return room.ihfgCode
          ? `${room.ihfgCode} · ${ihfgMatchTypeLabels[room.ihfgMatchType ?? ""] ?? "Mapped"}`
          : "—";
      },
    },
  ],
  loadFields,
  loadFilters: async (): Promise<AdminFilter[]> => [
    { name: "vertical", label: "Planner", options: plannerVerticalOptions },
    { name: "category", label: "Category", options: roomCategoryOptions },
    { name: "ihfgMatchType", label: "iHFG match", options: ihfgMatchTypeOptions },
  ],
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.RoomTemplateWhereInput = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { id: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    if (filters.vertical) {
      where.vertical = filters.vertical;
    }

    if (filters.category) {
      where.category = filters.category;
    }

    if (filters.ihfgMatchType) {
      where.ihfgMatchType = filters.ihfgMatchType;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.roomTemplate.findMany({
        where,
        include: { _count: { select: { recommendedSetup: true } } },
        orderBy: [{ vertical: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.roomTemplate.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.roomTemplate.findUnique({
      where: { id },
      include: {
        recommendedSetup: { orderBy: [{ sortOrder: "asc" }, { assetId: "asc" }] },
      },
    });

    if (!row) {
      return null;
    }

    return {
      ...toFormValues(row),
      recommendedSetup: row.recommendedSetup.map((item) => ({
        assetId: item.assetId,
        quantity: item.quantity,
      })),
    };
  },
  create: async (values) => {
    const { data, setup } = toData(values);
    await assertSetupAssets(data.vertical, setup);
    await assertBedClass(data.vertical, data.defaultBedClassId);
    await assertStaffingDepartment(
      data.vertical,
      data.defaultStaffingDepartmentId,
    );

    await prisma.roomTemplate.create({
      data: {
        ...data,
        ...(setup.length
          ? {
              recommendedSetup: {
                create: setup.map((row, index) => ({
                  assetId: row.assetId,
                  quantity: row.quantity,
                  sortOrder: index,
                })),
              },
            }
          : {}),
      },
    });

    return data.id;
  },
  update: async (id, values) => {
    const { data, setup } = toData(values);
    const existing = await prisma.roomTemplate.findUnique({
      where: { id },
      select: { vertical: true },
    });

    if (!existing) {
      throw new AdminInputError("This room no longer exists.");
    }

    await assertSetupAssets(existing.vertical, setup);
    await assertBedClass(existing.vertical, data.defaultBedClassId);
    await assertStaffingDepartment(
      existing.vertical,
      data.defaultStaffingDepartmentId,
    );

    await prisma.roomTemplate.update({
      where: { id },
      data: {
        ...data,
        id,
        vertical: existing.vertical,
        recommendedSetup: {
          deleteMany: {},
          ...(setup.length
            ? {
                create: setup.map((row, index) => ({
                  assetId: row.assetId,
                  quantity: row.quantity,
                  sortOrder: index,
                })),
              }
            : {}),
        },
      },
    });

    return id;
  },
  remove: async (id) => {
    const row = await prisma.roomTemplate.findUnique({
      where: { id },
      select: { vertical: true },
    });
    if (!row) {
      return [];
    }
    await prisma.roomTemplate.delete({ where: { id } });
    return cacheTags(row.vertical);
  },
  cacheTags: (values) => cacheTags(String(values.vertical ?? "")),
};
