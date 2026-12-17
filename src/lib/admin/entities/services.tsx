import type { Prisma } from "@prisma/client";

import { Badge } from "@/components/badge";
import {
  servicePriceStatusLabels,
  servicePriceStatusVariants,
} from "@/components/labels";
import { prisma } from "@/lib/db";
import { formatDuration, formatEgp } from "@/lib/format";
import type {
  ServiceDepartmentType,
  ServiceFamily,
  ServicePriceStatus,
} from "@/lib/types";

import { AdminInputError } from "../errors";
import {
  serviceDataQualityOptions,
  serviceDepartmentTypeLabels,
  servicePriceStatusOptions,
  serviceSettingOptions,
  serviceUnitOptions,
} from "../service-options";
import {
  assertRoomTemplates,
  assertServiceCategory,
  assertServiceSpecialty,
  cleanedList,
  healthcareRoomCategories,
  optionalText,
  resolveServiceDepartment,
  serviceCacheTags,
  serviceCategoryOptions,
  serviceDepartmentOptions,
  serviceSpecialtyOptions,
} from "../service-shared";
import { getRoomCategoryOptionsForVertical } from "../options";
import type {
  AdminEntity,
  AdminField,
  AdminFilter,
  AdminFormValues,
  AdminRow,
  AdminValues,
} from "../types";

type ServiceRow = Prisma.ServiceTemplateGetPayload<{
  include: { department: true };
}>;

const PRICE_STATUS_VALUES = new Set(
  servicePriceStatusOptions.map((option) => option.value),
);

function buildFields(options: {
  departments: Awaited<ReturnType<typeof serviceDepartmentOptions>>;
  specialties: Awaited<ReturnType<typeof serviceSpecialtyOptions>>;
  categories: Awaited<ReturnType<typeof serviceCategoryOptions>>;
}): AdminField[] {
  return [
    {
      name: "id",
      label: "Service code",
      type: "text",
      required: true,
      readOnlyOnEdit: true,
      maxLength: 90,
      group: "Identity",
      help: "Workbook service code. Saved plans reference it, so it cannot change after create.",
    },
    {
      name: "name",
      label: "Name",
      type: "text",
      required: true,
      maxLength: 200,
      group: "Identity",
    },
    {
      name: "arabicName",
      label: "Arabic name",
      type: "text",
      maxLength: 200,
      group: "Identity",
      half: true,
    },
    {
      name: "synonyms",
      label: "Synonyms",
      type: "text",
      maxLength: 500,
      group: "Identity",
      half: true,
      help: "Comma-separated search terms shown in the planner picker.",
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      rows: 3,
      maxLength: 2_000,
      group: "Identity",
    },
    {
      name: "isActive",
      label: "Active in the planner",
      type: "boolean",
      group: "Availability",
      help: "Turn off to hide the service from every room picker without deleting it. Saved plans keep working.",
    },
    {
      name: "category",
      label: "Service category",
      type: "select",
      required: true,
      options: options.categories,
      group: "Classification",
    },
    {
      name: "specialtyCode",
      label: "Specialty",
      type: "select",
      required: true,
      options: options.specialties,
      group: "Classification",
    },
    {
      name: "departmentCode",
      label: "Service department",
      type: "select",
      required: true,
      options: options.departments,
      group: "Classification",
      help: "Sets the service family and department type shown in the planner.",
    },
    {
      name: "subspecialty",
      label: "Subspecialty",
      type: "text",
      maxLength: 200,
      group: "Classification",
      half: true,
    },
    {
      name: "serviceSetting",
      label: "Service setting",
      type: "select",
      required: true,
      options: serviceSettingOptions,
      group: "Classification",
      half: true,
    },
    {
      name: "unit",
      label: "Unit",
      type: "select",
      required: true,
      options: serviceUnitOptions,
      group: "Planning",
      half: true,
    },
    {
      name: "durationMinutes",
      label: "Duration",
      type: "integer",
      min: 0,
      max: 100_000,
      unit: "minutes",
      group: "Planning",
      half: true,
    },
    {
      name: "planningUnit",
      label: "Planning unit",
      type: "text",
      maxLength: 120,
      group: "Planning",
      half: true,
      help: "Workbook room brief used to decide where the service is delivered.",
    },
    {
      name: "staffRoles",
      label: "Staff roles",
      type: "text",
      maxLength: 500,
      group: "Planning",
      half: true,
    },
    {
      name: "equipmentGroup",
      label: "Equipment group",
      type: "text",
      maxLength: 200,
      group: "Planning",
    },
    {
      name: "isClinical",
      label: "Clinical service",
      type: "boolean",
      group: "Planning",
      half: true,
    },
    {
      name: "isBillable",
      label: "Billable",
      type: "boolean",
      group: "Planning",
      half: true,
    },
    {
      name: "isRoomBased",
      label: "Delivered in a room",
      type: "boolean",
      group: "Room relevance",
      help: "Turn off for facility-wide, home or remote services that should not appear in a room picker.",
    },
    {
      name: "roomCategories",
      label: "Room categories",
      type: "multiselect",
      options: getRoomCategoryOptionsForVertical("healthcare"),
      group: "Room relevance",
      help: "Fallback compatibility when no exact room template is listed.",
    },
    {
      name: "roomTemplateIds",
      label: "Exact room templates",
      type: "list",
      rows: 4,
      group: "Room relevance",
      help: "One healthcare room template id per line, for example icu-bay. These override the category fallback. Check ids on the Rooms page.",
    },
    {
      name: "priceStatus",
      label: "Price status",
      type: "select",
      required: true,
      options: servicePriceStatusOptions,
      group: "Pricing",
      half: true,
    },
    {
      name: "chargeAmountEgp",
      label: "Charge amount",
      type: "integer",
      min: 0,
      max: 10_000_000,
      unit: "EGP",
      group: "Pricing",
      half: true,
      help: "Whole Egyptian pounds, not cents. Required when the status is Priced.",
    },
    {
      name: "chargeCode",
      label: "Charge code",
      type: "text",
      maxLength: 80,
      group: "Pricing",
      half: true,
    },
    {
      name: "chargeCurrency",
      label: "Currency",
      type: "text",
      maxLength: 8,
      group: "Pricing",
      half: true,
      help: "Defaults to EGP.",
    },
    {
      name: "dataQuality",
      label: "Data quality",
      type: "select",
      required: true,
      options: serviceDataQualityOptions,
      group: "Metadata",
      half: true,
    },
    {
      name: "sortOrder",
      label: "Sort order",
      type: "integer",
      required: true,
      min: 0,
      max: 100_000,
      group: "Metadata",
      half: true,
    },
  ];
}

function toFormValues(row: ServiceRow): AdminFormValues {
  return {
    id: row.id,
    name: row.name,
    arabicName: row.arabicName ?? "",
    synonyms: row.synonyms ?? "",
    description: row.description ?? "",
    isActive: row.isActive,
    category: row.category,
    specialtyCode: row.specialtyCode,
    departmentCode: row.departmentCode,
    subspecialty: row.subspecialty ?? "",
    serviceSetting: row.serviceSetting,
    unit: row.unit,
    durationMinutes:
      row.durationMinutes === null ? "" : String(row.durationMinutes),
    planningUnit: row.planningUnit ?? "",
    staffRoles: row.staffRoles ?? "",
    equipmentGroup: row.equipmentGroup ?? "",
    isClinical: row.isClinical,
    isBillable: row.isBillable,
    isRoomBased: row.isRoomBased,
    roomCategories: row.roomCategories,
    roomTemplateIds: row.roomTemplateIds,
    priceStatus: row.priceStatus,
    chargeAmountEgp:
      row.chargeAmountEgp === null ? "" : String(row.chargeAmountEgp),
    chargeCode: row.chargeCode ?? "",
    chargeCurrency: row.chargeCurrency,
    dataQuality: row.dataQuality,
    sortOrder: String(row.sortOrder),
  };
}

function toData(
  values: AdminValues,
  department: { serviceFamily: string; departmentType: string },
) {
  const priceStatus = String(values.priceStatus) as ServicePriceStatus;
  const amount =
    values.chargeAmountEgp === null || values.chargeAmountEgp === undefined
      ? null
      : Number(values.chargeAmountEgp);

  return {
    id: String(values.id),
    vertical: "healthcare",
    name: String(values.name),
    category: String(values.category),
    serviceFamily: department.serviceFamily as ServiceFamily,
    specialtyCode: String(values.specialtyCode),
    subspecialty: optionalText(values.subspecialty),
    departmentCode: String(values.departmentCode),
    departmentType: department.departmentType as ServiceDepartmentType,
    serviceSetting: String(values.serviceSetting),
    unit: String(values.unit),
    description: optionalText(values.description),
    durationMinutes:
      values.durationMinutes === null || values.durationMinutes === undefined
        ? null
        : Number(values.durationMinutes),
    planningUnit: optionalText(values.planningUnit),
    staffRoles: optionalText(values.staffRoles),
    equipmentGroup: optionalText(values.equipmentGroup),
    isClinical: Boolean(values.isClinical),
    isBillable: Boolean(values.isBillable),
    priceStatus,
    chargeCode: optionalText(values.chargeCode),
    chargeAmountEgp: priceStatus === "Priced" ? amount : null,
    chargeCurrency:
      optionalText(values.chargeCurrency)?.toUpperCase() ?? "EGP",
    isActive: Boolean(values.isActive),
    arabicName: optionalText(values.arabicName),
    synonyms: optionalText(values.synonyms),
    dataQuality: String(values.dataQuality),
    roomCategories: cleanedList(values.roomCategories),
    roomTemplateIds: cleanedList(values.roomTemplateIds),
    isRoomBased: Boolean(values.isRoomBased),
    sortOrder: Number(values.sortOrder),
    adminEdited: true,
  };
}

async function validateRelations(data: {
  category: string;
  specialtyCode: string;
  departmentCode: string;
  roomTemplateIds: string[];
}) {
  await assertServiceCategory(data.category);
  await assertServiceSpecialty(data.specialtyCode);
  await resolveServiceDepartment(data.departmentCode);
  await assertRoomTemplates(data.roomTemplateIds);
}

export const servicesEntity: AdminEntity = {
  key: "services",
  label: "Services",
  singular: "service",
  group: "Services",
  idField: "id",
  allowCreate: true,
  allowEdit: true,
  allowRemove: false,
  resettable: false,
  pageSize: 25,
  searchPlaceholder: "Search by name, code, Arabic name or synonym",
  defaults: {
    isActive: true,
    isClinical: true,
    isBillable: true,
    isRoomBased: true,
    roomCategories: [],
    roomTemplateIds: [],
    priceStatus: "Unpriced",
    chargeAmountEgp: "",
    chargeCurrency: "EGP",
    dataQuality: "Curated",
    sortOrder: "0",
  },
  note: "Services are healthcare-only. The workbook importer skips records edited here; run npm run db:import-services -- --overwrite to force workbook values back. Deactivate a service instead of deleting it so saved plans keep resolving.",
  loadFields: async () => {
    const [departments, specialties, categories] = await Promise.all([
      serviceDepartmentOptions(),
      serviceSpecialtyOptions(),
      serviceCategoryOptions(),
    ]);

    return buildFields({ departments, specialties, categories });
  },
  validate: (values) => {
    const errors: Record<string, string> = {};
    const isRoomBased = Boolean(values.isRoomBased);
    const roomCategories = cleanedList(values.roomCategories);
    const roomTemplateIds = cleanedList(values.roomTemplateIds);
    const priceStatus = String(values.priceStatus ?? "");
    const amount =
      values.chargeAmountEgp === null || values.chargeAmountEgp === undefined
        ? null
        : Number(values.chargeAmountEgp);

    if (
      !serviceSettingOptions.some(
        (option) => option.value === values.serviceSetting,
      )
    ) {
      errors.serviceSetting = "Choose a service setting.";
    }

    if (!serviceUnitOptions.some((option) => option.value === values.unit)) {
      errors.unit = "Choose a unit.";
    }

    const healthcareCategories = new Set(healthcareRoomCategories());
    const incompatible = roomCategories.find(
      (value) => !healthcareCategories.has(value as never),
    );
    if (incompatible) {
      errors.roomCategories = `"${incompatible}" is not a hospital room category.`;
    }

    if (
      isRoomBased &&
      roomCategories.length === 0 &&
      roomTemplateIds.length === 0
    ) {
      errors.roomCategories =
        "A room-based service needs at least one room category or exact template.";
    }

    if (!PRICE_STATUS_VALUES.has(priceStatus)) {
      errors.priceStatus = "Choose a price status.";
    }

    if (priceStatus === "Priced") {
      if (amount === null || !Number.isFinite(amount) || amount <= 0) {
        errors.chargeAmountEgp =
          "A priced service needs a positive charge amount.";
      }
    }

    return errors;
  },
  columns: [
    {
      key: "name",
      label: "Service",
      cell: (row) => {
        const service = row as unknown as ServiceRow;
        return (
          <div className="min-w-56">
            <p className="font-medium text-foreground">{service.name}</p>
            <p className="text-xs text-muted-foreground">{service.id}</p>
          </div>
        );
      },
    },
    {
      key: "department",
      label: "Department",
      cell: (row) => {
        const service = row as unknown as ServiceRow;
        return (
          <div className="min-w-40">
            <p>{service.department.name}</p>
            <p className="text-xs text-muted-foreground">
              {serviceDepartmentTypeLabels[
                service.departmentType as ServiceDepartmentType
              ] ?? service.departmentType}
            </p>
          </div>
        );
      },
    },
    {
      key: "category",
      label: "Category",
      cell: (row) => (row as unknown as ServiceRow).category,
    },
    {
      key: "unit",
      label: "Unit",
      cell: (row) => (row as unknown as ServiceRow).unit,
    },
    {
      key: "duration",
      label: "Duration",
      align: "right",
      cell: (row) =>
        formatDuration((row as unknown as ServiceRow).durationMinutes ?? 0),
    },
    {
      key: "price",
      label: "Price",
      align: "right",
      cell: (row) => {
        const service = row as unknown as ServiceRow;
        if (
          service.priceStatus === "Priced" &&
          service.chargeAmountEgp !== null
        ) {
          return formatEgp(service.chargeAmountEgp);
        }
        return (
          <Badge
            variant={
              servicePriceStatusVariants[
                service.priceStatus as ServicePriceStatus
              ]
            }
          >
            {servicePriceStatusLabels[
              service.priceStatus as ServicePriceStatus
            ]}
          </Badge>
        );
      },
    },
    {
      key: "active",
      label: "Planner",
      cell: (row) =>
        (row as unknown as ServiceRow).isActive ? (
          <Badge variant="good">Active</Badge>
        ) : (
          <Badge variant="neutral">Inactive</Badge>
        ),
    },
  ],
  loadFilters: async (): Promise<AdminFilter[]> => {
    const [departments, specialties, categories] = await Promise.all([
      serviceDepartmentOptions(),
      serviceSpecialtyOptions(),
      serviceCategoryOptions(),
    ]);

    return [
      { name: "departmentCode", label: "Department", options: departments },
      { name: "specialtyCode", label: "Specialty", options: specialties },
      { name: "category", label: "Category", options: categories },
      {
        name: "priceStatus",
        label: "Price",
        options: servicePriceStatusOptions,
      },
      {
        name: "isActive",
        label: "Planner",
        options: [
          { value: "true", label: "Active" },
          { value: "false", label: "Inactive" },
        ],
      },
    ];
  },
  list: async ({ q, page, pageSize, filters }) => {
    const where: Prisma.ServiceTemplateWhereInput = { vertical: "healthcare" };

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { id: { contains: q, mode: "insensitive" } },
        { arabicName: { contains: q, mode: "insensitive" } },
        { synonyms: { contains: q, mode: "insensitive" } },
      ];
    }

    if (filters.departmentCode) {
      where.departmentCode = filters.departmentCode;
    }
    if (filters.specialtyCode) {
      where.specialtyCode = filters.specialtyCode;
    }
    if (filters.category) {
      where.category = filters.category;
    }
    if (filters.priceStatus) {
      where.priceStatus = filters.priceStatus;
    }
    if (filters.isActive) {
      where.isActive = filters.isActive === "true";
    }

    const [rows, total] = await prisma.$transaction([
      prisma.serviceTemplate.findMany({
        where,
        include: { department: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.serviceTemplate.count({ where }),
    ]);

    return { rows: rows as unknown as AdminRow[], total };
  },
  get: async (id) => {
    const row = await prisma.serviceTemplate.findUnique({
      where: { id },
      include: { department: true },
    });

    return row ? toFormValues(row) : null;
  },
  create: async (values) => {
    const department = await resolveServiceDepartment(
      String(values.departmentCode),
    );
    const data = toData(values, department);
    await validateRelations(data);

    await prisma.serviceTemplate.create({ data });
    return data.id;
  },
  update: async (id, values) => {
    const existing = await prisma.serviceTemplate.findUnique({
      where: { id },
      select: { vertical: true },
    });

    if (!existing) {
      throw new AdminInputError("This service no longer exists.");
    }

    const department = await resolveServiceDepartment(
      String(values.departmentCode),
    );
    const data = toData(values, department);
    await validateRelations(data);

    await prisma.serviceTemplate.update({
      where: { id },
      data: {
        ...data,
        id,
        vertical: existing.vertical,
      },
    });

    return id;
  },
  cacheTags: () => serviceCacheTags(),
};
