import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import {
  assetCategoryLabels,
  assetInstallationLabels,
  plannerVerticalLabels,
} from "@/components/labels";
import { prisma } from "@/lib/db";
import { formatCurrency } from "@/lib/format";
import { getAssetCategoryOrder, getRoomCategoryOrder } from "@/lib/planner/catalog";
import type {
  AssetCategory,
  PlannerVertical,
} from "@/lib/types";

import { AdminInputError } from "../errors";

import {
  assetCategoryOptions,
  assetInstallationOptions,
  medicalUtilityOptions,
  plannerVerticalOptions,
  priceConfidenceLabels,
  priceConfidenceOptions,
  roomCategoryOptions,
} from "../options";
import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminRow,
  AdminValues,
} from "../types";

type AssetRow = Prisma.AssetTemplateGetPayload<Record<string, never>>;

const fields: AdminField[] = [
  {
    name: "id",
    label: "Asset ID",
    type: "text",
    required: true,
    readOnlyOnEdit: true,
    maxLength: 90,
    group: "Identity",
    help: "Stable kebab-case identifier. Hotel assets start with hotel-.",
  },
  {
    name: "vertical",
    label: "Planner",
    type: "select",
    required: true,
    readOnlyOnEdit: true,
    options: plannerVerticalOptions,
    group: "Identity",
    help: "Cannot change after create; it selects which planner shows the item.",
  },
  { name: "name", label: "Name", type: "text", required: true, maxLength: 160, group: "Identity" },
  {
    name: "category",
    label: "Category",
    type: "select",
    required: true,
    options: assetCategoryOptions,
    group: "Identity",
    help: "Use one of the five item groups for the selected planner.",
  },
  { name: "description", label: "Description", type: "textarea", required: true, rows: 3, maxLength: 1_200, group: "Content" },
  {
    name: "unitCostCents",
    label: "Unit cost",
    type: "money",
    required: true,
    unit: "USD",
    group: "Preliminary pricing",
    half: true,
  },
  {
    name: "priceConfidence",
    label: "Price confidence",
    type: "select",
    required: true,
    options: priceConfidenceOptions,
    group: "Preliminary pricing",
    half: true,
  },
  { name: "priceSourceType", label: "Source type", type: "text", maxLength: 120, group: "Preliminary pricing", half: true, placeholder: "expert-estimate" },
  { name: "priceCheckedAt", label: "Price checked on", type: "date", group: "Preliminary pricing", half: true },
  { name: "priceSourceTitle", label: "Source title", type: "text", maxLength: 240, group: "Preliminary pricing" },
  { name: "priceSourcePublisher", label: "Publisher", type: "text", maxLength: 160, group: "Preliminary pricing", half: true },
  { name: "priceSourceUrl", label: "Source URL", type: "text", maxLength: 500, group: "Preliminary pricing", half: true },
  { name: "priceBasis", label: "Price basis", type: "text", maxLength: 240, group: "Preliminary pricing" },
  {
    name: "utilities",
    label: "Utilities",
    type: "multiselect",
    options: medicalUtilityOptions,
    group: "Room fit",
  },
  {
    name: "appliesToAllRooms",
    label: "Fits every room",
    type: "boolean",
    group: "Room fit",
    help: "Reserve this for genuinely universal items such as waste bins or Wi-Fi access points.",
  },
  {
    name: "roomCategories",
    label: "Compatible room categories",
    type: "multiselect",
    options: roomCategoryOptions,
    group: "Room fit",
    help: "Ignored when the item fits every room.",
  },
  {
    name: "installation",
    label: "Installation",
    type: "select",
    required: true,
    options: assetInstallationOptions,
    group: "Room fit",
    half: true,
  },
  { name: "sortOrder", label: "Sort order", type: "integer", required: true, min: 0, max: 100_000, group: "Room fit", half: true },
];

function toFormValues(row: AssetRow): AdminFormValues {
  return {
    id: row.id,
    vertical: row.vertical,
    name: row.name,
    category: row.category,
    description: row.description,
    unitCostCents: (row.unitCostCents / 100).toFixed(2),
    priceConfidence: row.priceConfidence,
    priceSourceType: row.priceSourceType ?? "",
    priceSourceTitle: row.priceSourceTitle ?? "",
    priceSourcePublisher: row.priceSourcePublisher ?? "",
    priceSourceUrl: row.priceSourceUrl ?? "",
    priceCheckedAt: row.priceCheckedAt
      ? row.priceCheckedAt.toISOString().slice(0, 10)
      : "",
    priceBasis: row.priceBasis ?? "",
    utilities: row.utilities,
    appliesToAllRooms: row.appliesToAllRooms,
    roomCategories: row.roomCategories,
    installation: row.installation,
    sortOrder: String(row.sortOrder),
  };
}

function optionalText(value: unknown): string | null {
  const text = String(value ?? "").trim();
  return text || null;
}

function toData(values: AdminValues) {
  const appliesToAllRooms = Boolean(values.appliesToAllRooms);

  return {
    id: String(values.id),
    vertical: String(values.vertical),
    name: String(values.name),
    category: String(values.category),
    description: String(values.description),
    unitCostCents: Number(values.unitCostCents),
    priceConfidence: String(values.priceConfidence),
    priceSourceType: optionalText(values.priceSourceType),
    priceSourceTitle: optionalText(values.priceSourceTitle),
    priceSourcePublisher: optionalText(values.priceSourcePublisher),
    priceSourceUrl: optionalText(values.priceSourceUrl),
    priceCheckedAt: values.priceCheckedAt
      ? new Date(`${String(values.priceCheckedAt)}T00:00:00Z`)
      : null,
    priceBasis: optionalText(values.priceBasis),
    utilities: (values.utilities as string[]) ?? [],
    roomCategories: appliesToAllRooms
      ? []
      : ((values.roomCategories as string[]) ?? []),
    appliesToAllRooms,
    installation: String(values.installation),
    sortOrder: Number(values.sortOrder),
  };
}

function cacheTags(vertical: string): string[] {
  return ["planner-catalog", `planner-catalog-${vertical}`];
}

export const assetsEntity: AdminEntity = {
  key: "assets",
  label: "Assets",
  singular: "asset",
  group: "Planner catalog",
  idField: "id",
  allowCreate: true,
  allowEdit: true,
  allowRemove: true,
  resettable: true,
  searchPlaceholder: "Search by item, ID or description",
  defaults: {
    vertical: "healthcare",
    priceConfidence: "low",
    installation: "mobile",
    appliesToAllRooms: false,
    sortOrder: "0",
  },
  note: "Changes affect both planners immediately after save. Deleting an asset also removes it from room setups and presets.",
  validate: (values) => {
    const errors: Record<string, string> = {};
    const vertical = String(values.vertical ?? "healthcare") as PlannerVertical;
    const category = String(values.category ?? "");
    const roomCategories = (values.roomCategories as string[]) ?? [];

    if (!getAssetCategoryOrder(vertical).includes(category as AssetCategory)) {
      errors.category =
        "Choose one of the five item groups that belongs to this planner.";
    }

    if (
      !Boolean(values.appliesToAllRooms) &&
      roomCategories.length === 0
    ) {
      errors.roomCategories =
        "Choose at least one room category, or mark the item as fitting every room.";
    }

    if (!Boolean(values.appliesToAllRooms) && roomCategories.length > 0) {
      const allowedRooms = new Set<string>(getRoomCategoryOrder(vertical));
      const incompatible = roomCategories.find(
        (roomCategory) => !allowedRooms.has(roomCategory),
      );

      if (incompatible) {
        errors.roomCategories =
          "Remove room categories that belong to the other planner.";
      }
    }

    if (!Number.isInteger(Number(values.unitCostCents))) {
      errors.unitCostCents = "Enter a valid unit cost.";
    }

    return errors;
  },
  columns: [
    {
      key: "name",
      label: "Asset",
      cell: (row) => {
        const asset = row as unknown as AssetRow;
        return (
          <div className="min-w-48">
            <p className="font-medium text-foreground">{asset.name}</p>
            <p className="text-xs text-muted-foreground">{asset.id}</p>
          </div>
        );
      },
    },
    {
      key: "vertical",
      label: "Planner",
      cell: (row) => {
        const vertical = (row as unknown as AssetRow).vertical as PlannerVertical;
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
        assetCategoryLabels[(row as unknown as AssetRow).category as AssetCategory],
    },
    {
      key: "cost",
      label: "Unit cost",
      align: "right",
      cell: (row) => formatCurrency((row as unknown as AssetRow).unitCostCents),
    },
    {
      key: "confidence",
      label: "Confidence",
      cell: (row) =>
        priceConfidenceLabels[(row as unknown as AssetRow).priceConfidence],
    },
    {
      key: "rooms",
      label: "Room fit",
      cell: (row) => {
        const asset = row as unknown as AssetRow;
        return asset.appliesToAllRooms
          ? "All rooms"
          : `${asset.roomCategories.length} categories`;
      },
    },
    {
      key: "installation",
      label: "Installation",
      cell: (row) =>
        assetInstallationLabels[
          (row as unknown as AssetRow).installation as keyof typeof assetInstallationLabels
        ],
    },
  ],
  loadFields: async () => fields,
  loadFilters: async (): Promise<AdminFilter[]> => [
    { name: "vertical", label: "Planner", options: plannerVerticalOptions },
    { name: "category", label: "Category", options: assetCategoryOptions },
    { name: "priceConfidence", label: "Confidence", options: priceConfidenceOptions },
  ],
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.AssetTemplateWhereInput = {};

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

    if (filters.priceConfidence) {
      where.priceConfidence = filters.priceConfidence;
    }

    const [rows, total] = await prisma.$transaction([
      prisma.assetTemplate.findMany({
        where,
        orderBy: [{ vertical: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.assetTemplate.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.assetTemplate.findUnique({ where: { id } });
    return row ? toFormValues(row) : null;
  },
  create: async (values) => {
    const data = toData(values);
    await prisma.assetTemplate.create({ data });
    return data.id;
  },
  update: async (id, values) => {
    const existing = await prisma.assetTemplate.findUnique({
      where: { id },
      select: { vertical: true },
    });

    if (!existing) {
      throw new AdminInputError("This asset no longer exists.");
    }

    await prisma.assetTemplate.update({
      where: { id },
      data: { ...toData(values), id, vertical: existing.vertical },
    });
    return id;
  },
  remove: async (id) => {
    const row = await prisma.assetTemplate.findUnique({
      where: { id },
      select: { vertical: true },
    });
    if (!row) {
      return [];
    }
    await prisma.assetTemplate.delete({ where: { id } });
    return cacheTags(row.vertical);
  },
  cacheTags: (values) => cacheTags(String(values.vertical ?? "")),
};
