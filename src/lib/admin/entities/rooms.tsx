import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import {
  plannerVerticalLabels,
  roomCategoryLabels,
} from "@/components/labels";
import { prisma } from "@/lib/db";
import { formatArea } from "@/lib/format";
import { getRoomMaxBedCount } from "@/lib/planner/bed-limits";
import { getRoomCategoryOrder } from "@/lib/planner/catalog";
import { isBathroomType } from "@/lib/planner/accessibility";
import type { PlannerVertical, RoomCategory } from "@/lib/types";

import { AdminInputError } from "../errors";
import {
  areaConfidenceOptions,
  areaMinimumBasisOptions,
  bathroomTypeOptions,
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
      verticals: ["healthcare", "hospitality"],
      group: "Capacity",
      half: true,
      help: "Template default. Each placed room can override it, including a valid 0.",
    },
    {
      name: "defaultStudentSeats",
      label: "Default student seats",
      type: "integer",
      required: true,
      min: 0,
      max: 10_000,
      verticals: ["universities"],
      group: "Capacity",
      half: true,
      help: "University capacity figure. Each placed room can override it, including a valid 0.",
    },
    {
      name: "defaultBedClassId",
      label: "Default bed class",
      type: "select",
      verticals: ["healthcare", "hospitality"],
      options: await bedClassOptions(),
      group: "Capacity",
      help: "Clinical bed class used by the planner until a room overrides it.",
    },
    {
      name: "bathroomType",
      label: "Bathroom",
      type: "select",
      required: true,
      options: bathroomTypeOptions,
      group: "Bathroom & accessibility",
      half: true,
      help: "Ensuite is inside the room; shared block is provided on the floor. Accessible ensuite also sets the accessible bathroom flag.",
    },
    {
      name: "accessibleBathroom",
      label: "Accessible bathroom",
      type: "boolean",
      group: "Bathroom & accessibility",
      half: true,
      help: "The room's bathroom or restroom block includes step-free, wheelchair-accessible provision.",
    },
    {
      name: "accessible",
      label: "Step-free / wheelchair accessible room",
      type: "boolean",
      group: "Bathroom & accessibility",
      help: "Door widths, turning space and a step-free route to the room meet accessibility guidance.",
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
      help: "Optional HR department used by the planner's Staffing & HR step. A saved plan can still override it on the room.",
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
    { name: "minimumAreaSqm", label: "iHFG minimum area", type: "integer", healthcareOnly: true, min: 0, unit: "m²", group: "iHFG (healthcare only)", half: true, help: "When the area basis below is per bed, enter the minimum for one bed or bassinet." },
    { name: "areaConfidence", label: "Area confidence", type: "select", healthcareOnly: true, options: areaConfidenceOptions, group: "iHFG (healthcare only)", half: true },
    { name: "minimumAreaBasis", label: "Area minimum basis", type: "select", healthcareOnly: true, options: areaMinimumBasisOptions, group: "Bed area rules (healthcare only)", half: true, help: "Per bed scales the minimum area with the room's effective bed count. Use it for a bay briefed for one baby or bed." },
    { name: "multiBedMinimumAreaPerBedSqm", label: "Multi-bed minimum per bed", type: "integer", healthcareOnly: true, min: 1, max: 500, unit: "m²/bed", group: "Bed area rules (healthcare only)", half: true, help: "Applied when a placed room holds more than one bed. Leave blank when the room minimum does not scale with bed count." },
    { name: "bedAreaRuleSource", label: "Bed area rule source", type: "text", healthcareOnly: true, maxLength: 200, group: "Bed area rules (healthcare only)", help: "Provenance shown next to a local bed-area rule, for example a local critical-care planning standard." },
    { name: "bedAreaRuleConfidence", label: "Bed area rule confidence", type: "select", healthcareOnly: true, options: areaConfidenceOptions, group: "Bed area rules (healthcare only)", half: true },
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
    defaultStudentSeats: String(row.defaultStudentSeats),
    bathroomType: row.bathroomType ?? "none",
    accessibleBathroom: row.accessibleBathroom,
    accessible: row.accessible,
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
    minimumAreaBasis: row.minimumAreaBasis ?? "room",
    multiBedMinimumAreaPerBedSqm:
      row.multiBedMinimumAreaPerBedSqm === null
        ? ""
        : String(row.multiBedMinimumAreaPerBedSqm),
    bedAreaRuleSource: row.bedAreaRuleSource ?? "",
    bedAreaRuleConfidence: row.bedAreaRuleConfidence ?? "",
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
  const vertical = String(values.vertical ?? "healthcare");
  const isUniversity = vertical === "universities";

  return {
    data: {
      id: String(values.id),
      vertical,
      name: String(values.name),
      category: String(values.category),
      description: String(values.description),
      defaultAreaSqm: Number(values.defaultAreaSqm),
      patientBeds: isUniversity ? 0 : Number(values.patientBeds),
      defaultStudentSeats: isUniversity
        ? Number(values.defaultStudentSeats ?? 0)
        : 0,
      bathroomType: String(values.bathroomType ?? "none"),
      accessibleBathroom: Boolean(values.accessibleBathroom),
      accessible: Boolean(values.accessible),
      defaultBedClassId: isUniversity
        ? null
        : optionalText(values.defaultBedClassId),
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
      minimumAreaBasis:
        values.vertical === "healthcare"
          ? optionalText(values.minimumAreaBasis) ?? "room"
          : null,
      multiBedMinimumAreaPerBedSqm:
        values.vertical === "healthcare" &&
        values.multiBedMinimumAreaPerBedSqm !== null &&
        values.multiBedMinimumAreaPerBedSqm !== undefined &&
        String(values.multiBedMinimumAreaPerBedSqm).trim() !== ""
          ? Number(values.multiBedMinimumAreaPerBedSqm)
          : null,
      bedAreaRuleSource:
        values.vertical === "healthcare"
          ? optionalText(values.bedAreaRuleSource)
          : null,
      bedAreaRuleConfidence:
        values.vertical === "healthcare"
          ? optionalText(values.bedAreaRuleConfidence)
          : null,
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
    defaultStudentSeats: "0",
    bathroomType: "none",
    accessibleBathroom: false,
    accessible: false,
    defaultBedClassId: "",
    defaultAreaSqm: "0",
    minimumAreaBasis: "room",
    multiBedMinimumAreaPerBedSqm: "",
    bedAreaRuleSource: "",
    bedAreaRuleConfidence: "",
    sortOrder: "0",
    utilities: [],
    recommendedSetup: [],
  },
  note: "Changes affect the planners immediately after save. Deleting a room also removes it from every preset that uses it.",
  validate: (values) => {
    const errors: Record<string, string> = {};
    const defaultArea = Number(values.defaultAreaSqm);
    const vertical = String(values.vertical ?? "healthcare") as PlannerVertical;
    const category = String(values.category ?? "");
    const patientBeds = Number(values.patientBeds);
    const bathroomType = String(values.bathroomType ?? "none");
    const accessibleBathroom = Boolean(values.accessibleBathroom);
    const basis = String(values.minimumAreaBasis ?? "room");
    const minimumValue = values.minimumAreaSqm;
    const hasMinimum =
      minimumValue !== null &&
      minimumValue !== undefined &&
      String(minimumValue).trim() !== "";
    const minimumArea = hasMinimum ? Number(minimumValue) : undefined;
    const multiBedValue = values.multiBedMinimumAreaPerBedSqm;
    const hasMultiBed =
      multiBedValue !== null &&
      multiBedValue !== undefined &&
      String(multiBedValue).trim() !== "";
    const multiBed = hasMultiBed ? Number(multiBedValue) : undefined;

    if (!getRoomCategoryOrder(vertical).includes(category as RoomCategory)) {
      errors.category =
        "Choose a room category that belongs to this planner.";
    }

    if (!isBathroomType(bathroomType)) {
      errors.bathroomType = "Choose a valid bathroom type.";
    }

    if (bathroomType === "accessible-ensuite" && !accessibleBathroom) {
      errors.accessibleBathroom =
        "An accessible ensuite must also be marked as an accessible bathroom.";
    }

    if (vertical === "healthcare") {
      const maxBedCount = getRoomMaxBedCount(String(values.id ?? ""));

      if (
        maxBedCount !== undefined &&
        Number.isFinite(patientBeds) &&
        patientBeds > maxBedCount
      ) {
        errors.patientBeds = `This isolation room is single-patient; the count cannot exceed ${maxBedCount} bed.`;
      }
      if (
        basis === "bed" &&
        (!Number.isFinite(patientBeds) || patientBeds <= 0)
      ) {
        errors.minimumAreaBasis =
          "A per-bed minimum needs at least one bed.";
      }
      if (
        hasMultiBed &&
        (!Number.isFinite(patientBeds) || patientBeds <= 0)
      ) {
        errors.multiBedMinimumAreaPerBedSqm =
          "A multi-bed rate needs at least one bed.";
      }
      if (
        hasMultiBed &&
        (!Number.isFinite(multiBed) || (multiBed ?? 0) <= 0)
      ) {
        errors.multiBedMinimumAreaPerBedSqm =
          "Enter a positive per-bed minimum.";
      }
      if (basis === "bed" && hasMultiBed) {
        errors.minimumAreaBasis =
          "Choose either a per-bed basis or a multi-bed rate, not both.";
      }

      const scaledMinimum =
        Number.isFinite(patientBeds) && patientBeds > 0
          ? basis === "bed" && minimumArea !== undefined
            ? minimumArea * patientBeds
            : Math.max(
                minimumArea ?? 0,
                hasMultiBed &&
                  patientBeds > 1 &&
                  multiBed !== undefined &&
                  Number.isFinite(multiBed)
                  ? multiBed * patientBeds
                  : 0,
              )
          : 0;

      if (Number.isFinite(defaultArea) && defaultArea < scaledMinimum) {
        errors.defaultAreaSqm = `Default area must be at least ${scaledMinimum} m² for ${patientBeds} beds.`;
      }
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
      label: "Capacity",
      align: "right",
      cell: (row) => {
        const room = row as unknown as RoomRow;
        return room.vertical === "universities"
          ? `${room.defaultStudentSeats} seats`
          : room.patientBeds;
      },
    },
    {
      key: "bathroom",
      label: "Bathroom",
      cell: (row) => {
        const room = row as unknown as RoomRow;
        const label =
          room.bathroomType === "accessible-ensuite"
            ? "Accessible ensuite"
            : room.bathroomType === "ensuite"
              ? "Ensuite"
              : room.bathroomType === "shared-block"
                ? "Shared block"
                : "—";
        return room.accessible ? `${label} · accessible` : label;
      },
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
    {
      key: "bedAreaRule",
      label: "Bed area rule",
      cell: (row) => {
        const room = row as unknown as RoomRow;
        if (room.multiBedMinimumAreaPerBedSqm) {
          return `${room.multiBedMinimumAreaPerBedSqm} m²/bed`;
        }
        if (room.minimumAreaBasis === "bed") {
          return "Per bed";
        }
        return "—";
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
