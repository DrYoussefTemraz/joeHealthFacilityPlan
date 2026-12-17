import ExcelJS from "exceljs";
import { Prisma, PrismaClient } from "@prisma/client";
import { resolve } from "node:path";
import { writeFileSync } from "node:fs";

import { getServiceRoomMapping } from "../src/lib/planner-data/service-room-map";
import { serviceChargeCode } from "../src/lib/service-codes";

const prisma = new PrismaClient();
const WORKBOOK = resolve(
  process.cwd(),
  "prisma/data/Youssef-Implementation-Template-healthcare-services.xlsx",
);
const REPORT = resolve(process.cwd(), "prisma/data/service-import-report.json");
const DRY_RUN = process.argv.includes("--dry-run");
const OVERWRITE = process.argv.includes("--overwrite");

const ALLOWED = {
  serviceFamily: new Set([
    "Clinical",
    "Diagnostic",
    "Ancillary",
    "Administrative",
    "Support",
  ]),
  departmentType: new Set([
    "OPD",
    "IPD",
    "ER",
    "Day Case",
    "Diagnostic",
    "Ancillary",
    "PAD",
    "Support",
    "Home Care",
    "Telemedicine",
  ]),
  serviceSetting: new Set([
    "Outpatient",
    "Inpatient",
    "Both",
    "Emergency",
    "Home",
    "Remote",
    "Facility-wide",
  ]),
  unit: new Set([
    "Visit",
    "Session",
    "Procedure",
    "Test",
    "Exam",
    "Day",
    "Bed-day",
    "Package",
    "Each",
    "Hour",
    "Case",
    "Trip",
  ]),
  priceStatus: new Set(["Priced", "Unpriced", "Not Billable"]),
  dataQuality: new Set([
    "Source",
    "Source + planning estimate",
    "Curated",
    "Curated + planning estimate",
  ]),
};

type Row = Record<string, unknown>;

function asText(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "string") {
    return value.replace(/\u0000/g, "").trim();
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value).trim();
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.text === "string") {
      return record.text.trim();
    }
    if (Array.isArray(record.richText)) {
      return record.richText
        .map((part) => {
          if (part && typeof part === "object" && "text" in part) {
            return String((part as { text: unknown }).text ?? "");
          }
          return "";
        })
        .join("")
        .trim();
    }
    if ("result" in record) {
      return asText(record.result);
    }
  }
  return String(value).trim();
}

function asNullableText(value: unknown): string | null {
  const text = asText(value);
  return text.length > 0 ? text : null;
}

function asInt(value: unknown): number | null {
  const text = asText(value).replace(/,/g, "");
  if (!text) {
    return null;
  }
  const number = Number(text);
  if (!Number.isFinite(number) || !Number.isInteger(number)) {
    throw new Error(`Expected an integer, received "${text}"`);
  }
  return number;
}

function asBool(value: unknown): boolean {
  const text = asText(value).toLowerCase();
  if (["yes", "true", "1", "y"].includes(text)) {
    return true;
  }
  if (["no", "false", "0", "n"].includes(text)) {
    return false;
  }
  throw new Error(`Expected Yes/No, received "${text}"`);
}

function readSheet(worksheet: ExcelJS.Worksheet): Row[] {
  const headerRow = worksheet.getRow(1);
  const headers: string[] = [];
  headerRow.eachCell({ includeEmpty: false }, (cell, column) => {
    headers[column] = asText(cell.value);
  });

  const rows: Row[] = [];
  worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) {
      return;
    }
    const record: Row = {};
    let hasValue = false;
    headers.forEach((header, column) => {
      if (!header) {
        return;
      }
      const value = row.getCell(column).value;
      record[header] = value;
      if (asText(value).length > 0) {
        hasValue = true;
      }
    });
    if (hasValue) {
      rows.push(record);
    }
  });
  return rows;
}

function requireHeaders(worksheet: ExcelJS.Worksheet, required: string[]) {
  const headerRow = worksheet.getRow(1);
  const headers = new Set<string>();
  headerRow.eachCell({ includeEmpty: false }, (cell) => {
    headers.add(asText(cell.value));
  });
  const missing = required.filter((header) => !headers.has(header));
  if (missing.length > 0) {
    throw new Error(
      `Sheet "${worksheet.name}" is missing headers: ${missing.join(", ")}`,
    );
  }
}

function addError(errors: string[], row: number, message: string) {
  errors.push(`Row ${row}: ${message}`);
}

async function loadAdminEditedRows() {
  const [services, specialties, departments, categories] = await Promise.all([
    prisma.serviceTemplate.findMany({
      where: { adminEdited: true },
      select: { id: true },
    }),
    prisma.serviceSpecialty.findMany({
      where: { adminEdited: true },
      select: { code: true },
    }),
    prisma.serviceDepartment.findMany({
      where: { adminEdited: true },
      select: { code: true },
    }),
    prisma.serviceCategoryDef.findMany({
      where: { adminEdited: true },
      select: { name: true },
    }),
  ]);

  return {
    services: new Set(services.map((row) => row.id)),
    specialties: new Set(specialties.map((row) => row.code)),
    departments: new Set(departments.map((row) => row.code)),
    categories: new Set(categories.map((row) => row.name)),
  };
}

async function main() {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(WORKBOOK);

  const servicesSheet = workbook.getWorksheet("HealthcareService");
  const specialtiesSheet = workbook.getWorksheet("Specialty");
  const departmentsSheet = workbook.getWorksheet("Department");
  const categoriesSheet = workbook.getWorksheet("ServiceCategory");

  if (!servicesSheet || !specialtiesSheet || !departmentsSheet || !categoriesSheet) {
    throw new Error(
      "Workbook is missing one of HealthcareService, Specialty, Department or ServiceCategory",
    );
  }

  requireHeaders(servicesSheet, [
    "name",
    "code",
    "category",
    "service_family",
    "specialty",
    "subspecialty",
    "department",
    "department_type",
    "service_setting",
    "unit",
    "description",
    "duration_minutes",
    "prep_instructions",
    "planning_unit",
    "staff_roles",
    "equipment_group",
    "is_clinical",
    "is_billable",
    "price_status",
    "charge_code",
    "charge_amount",
    "is_active",
    "source",
    "arabic_name",
    "synonyms",
    "data_quality",
  ]);
  requireHeaders(specialtiesSheet, [
    "specialty_code",
    "specialty",
    "service_family",
    "default_department_type",
    "default_department",
    "default_equipment",
    "subspecialties",
    "description",
    "common_services",
    "planning_notes",
  ]);
  requireHeaders(departmentsSheet, [
    "department_code",
    "department",
    "department_type",
    "service_family",
    "description",
    "typical_services",
    "adjacencies",
    "notes",
  ]);
  requireHeaders(categoriesSheet, [
    "category",
    "definition",
    "examples",
    "default_unit",
    "notes",
  ]);

  const errors: string[] = [];
  const specialtyRows = readSheet(specialtiesSheet);
  const departmentRows = readSheet(departmentsSheet);
  const categoryRows = readSheet(categoriesSheet);
  const serviceRows = readSheet(servicesSheet);

  const categories = new Map<
    string,
    { name: string; data: Prisma.ServiceCategoryDefUncheckedCreateInput }
  >();
  categoryRows.forEach((row, index) => {
    const name = asText(row.category);
    if (!name) {
      addError(errors, index + 2, "ServiceCategory has a blank category");
      return;
    }
    categories.set(name, {
      name,
      data: {
        name,
        definition: asText(row.definition) || name,
        examples: asNullableText(row.examples),
        defaultUnit: asNullableText(row.default_unit),
        notes: asNullableText(row.notes),
        sortOrder: index,
      },
    });
  });

  const departments = new Map<
    string,
    { code: string; name: string; data: Prisma.ServiceDepartmentUncheckedCreateInput }
  >();
  const departmentByName = new Map<string, string>();
  departmentRows.forEach((row, index) => {
    const code = asText(row.department_code);
    const name = asText(row.department);
    if (!code || !name) {
      addError(errors, index + 2, "Department has a blank code or name");
      return;
    }
    if (departmentByName.has(name)) {
      addError(errors, index + 2, `Duplicate department name "${name}"`);
      return;
    }
    departmentByName.set(name, code);
    departments.set(code, {
      code,
      name,
      data: {
        code,
        name,
        departmentType: asText(row.department_type),
        serviceFamily: asText(row.service_family),
        description: asNullableText(row.description),
        typicalServices: asNullableText(row.typical_services),
        adjacencies: asNullableText(row.adjacencies),
        notes: asNullableText(row.notes),
        sortOrder: index,
      },
    });
  });

  const specialties = new Map<
    string,
    { code: string; name: string; data: Prisma.ServiceSpecialtyUncheckedCreateInput }
  >();
  const specialtyByName = new Map<string, string>();
  specialtyRows.forEach((row, index) => {
    const code = asText(row.specialty_code);
    const name = asText(row.specialty);
    if (!code || !name) {
      addError(errors, index + 2, "Specialty has a blank code or name");
      return;
    }
    if (specialtyByName.has(name)) {
      addError(errors, index + 2, `Duplicate specialty name "${name}"`);
      return;
    }
    specialtyByName.set(name, code);
    specialties.set(code, {
      code,
      name,
      data: {
        code,
        name,
        serviceFamily: asText(row.service_family),
        defaultDepartmentType: asText(row.default_department_type),
        defaultDepartmentCode:
          departmentByName.get(asText(row.default_department)) ?? null,
        defaultEquipment: asNullableText(row.default_equipment),
        subspecialties: asNullableText(row.subspecialties),
        description: asNullableText(row.description),
        commonServices: asNullableText(row.common_services),
        planningNotes: asNullableText(row.planning_notes),
        sortOrder: index,
      },
    });
  });

  const serviceCodes = new Set<string>();
  const serviceNames = new Set<string>();
  const unmapped: Array<{
    code: string;
    name: string;
    department: string;
    planningUnit: string | null;
    serviceSetting: string;
  }> = [];
  const preparedServices: Array<{
    code: string;
    data: Prisma.ServiceTemplateUncheckedCreateInput;
  }> = [];

  serviceRows.forEach((row, index) => {
    const rowNumber = index + 2;
    const code = asText(row.code);
    const name = asText(row.name);
    const category = asText(row.category);
    const serviceFamily = asText(row.service_family);
    const specialtyName = asText(row.specialty);
    const departmentName = asText(row.department);
    const departmentType = asText(row.department_type);
    const serviceSetting = asText(row.service_setting);
    const unit = asText(row.unit);
    const priceStatus = asText(row.price_status);
    const dataQuality = asText(row.data_quality);
    const priceAmount = asInt(row.charge_amount);

    if (!code) {
      addError(errors, rowNumber, "Blank service code");
      return;
    }
    if (!name) {
      addError(errors, rowNumber, `Blank service name for ${code}`);
      return;
    }
    if (serviceCodes.has(code)) {
      addError(errors, rowNumber, `Duplicate service code ${code}`);
      return;
    }
    serviceCodes.add(code);
    if (serviceNames.has(name)) {
      addError(errors, rowNumber, `Duplicate service name "${name}" (${code})`);
      return;
    }
    serviceNames.add(name);

    const specialtyCode = specialtyByName.get(specialtyName);
    const departmentCode = departmentByName.get(departmentName);
    if (!specialtyCode) {
      addError(errors, rowNumber, `Unknown specialty "${specialtyName}"`);
    }
    if (!departmentCode) {
      addError(errors, rowNumber, `Unknown department "${departmentName}"`);
    }
    if (!categories.has(category)) {
      addError(errors, rowNumber, `Unknown category "${category}"`);
    }
    if (!ALLOWED.serviceFamily.has(serviceFamily)) {
      addError(errors, rowNumber, `Invalid service_family "${serviceFamily}"`);
    }
    if (!ALLOWED.departmentType.has(departmentType)) {
      addError(errors, rowNumber, `Invalid department_type "${departmentType}"`);
    }
    if (!ALLOWED.serviceSetting.has(serviceSetting)) {
      addError(errors, rowNumber, `Invalid service_setting "${serviceSetting}"`);
    }
    if (!ALLOWED.unit.has(unit)) {
      addError(errors, rowNumber, `Invalid unit "${unit}"`);
    }
    if (!ALLOWED.priceStatus.has(priceStatus)) {
      addError(errors, rowNumber, `Invalid price_status "${priceStatus}"`);
    }
    if (!ALLOWED.dataQuality.has(dataQuality)) {
      addError(errors, rowNumber, `Invalid data_quality "${dataQuality}"`);
    }
    if (priceStatus === "Priced" && priceAmount === null) {
      addError(errors, rowNumber, `Priced service ${code} has no charge_amount`);
    }
    if (priceStatus !== "Priced" && priceAmount !== null) {
      addError(
        errors,
        rowNumber,
        `Non-priced service ${code} has a charge_amount`,
      );
    }
    if (!specialtyCode || !departmentCode || !categories.has(category)) {
      return;
    }

    let isClinical = false;
    let isBillable = false;
    let isActive = true;
    try {
      isClinical = asBool(row.is_clinical);
      isBillable = asBool(row.is_billable);
      isActive = asBool(row.is_active);
    } catch (error) {
      addError(errors, rowNumber, (error as Error).message);
    }

    const planningUnit = asNullableText(row.planning_unit);
    const mapping = getServiceRoomMapping({
      code,
      name,
      planningUnit,
      serviceSetting,
      departmentCode,
    });

    if (mapping.isRoomBased && mapping.roomTemplateIds.length === 0) {
      unmapped.push({
        code,
        name,
        department: departmentName,
        planningUnit,
        serviceSetting,
      });
    }

    preparedServices.push({
      code,
      data: {
        id: code,
        vertical: "healthcare",
        name,
        category,
        serviceFamily,
        specialtyCode,
        subspecialty: asNullableText(row.subspecialty),
        departmentCode,
        departmentType,
        serviceSetting,
        unit,
        description: asNullableText(row.description),
        durationMinutes: asInt(row.duration_minutes),
        prepInstructions: asNullableText(row.prep_instructions),
        planningUnit,
        staffRoles: asNullableText(row.staff_roles),
        equipmentGroup: asNullableText(row.equipment_group),
        isClinical,
        isBillable,
        priceStatus,
        chargeCode: asNullableText(row.charge_code) ?? serviceChargeCode(code),
        chargeAmountEgp: priceAmount,
        chargeCurrency: "EGP",
        isActive,
        source: asNullableText(row.source),
        arabicName: asNullableText(row.arabic_name),
        synonyms: asNullableText(row.synonyms),
        dataQuality,
        roomCategories: mapping.roomCategories,
        roomTemplateIds: mapping.roomTemplateIds,
        isRoomBased: mapping.isRoomBased,
        sortOrder: index,
      },
    });
  });

  if (errors.length > 0) {
    console.error(`Validation failed with ${errors.length} error(s):`);
    errors.slice(0, 50).forEach((error) => console.error(`  ${error}`));
    if (errors.length > 50) {
      console.error(`  ... and ${errors.length - 50} more`);
    }
    process.exitCode = 1;
    return;
  }

  const adminEdited = OVERWRITE
    ? {
        services: new Set<string>(),
        specialties: new Set<string>(),
        departments: new Set<string>(),
        categories: new Set<string>(),
      }
    : await loadAdminEditedRows();

  const report = {
    workbook: WORKBOOK,
    generatedAt: new Date().toISOString(),
    overwrite: OVERWRITE,
    counts: {
      specialties: specialties.size,
      departments: departments.size,
      categories: categories.size,
      services: preparedServices.length,
      roomBased: preparedServices.filter((row) => row.data.isRoomBased).length,
      nonRoomBased: preparedServices.filter((row) => !row.data.isRoomBased)
        .length,
      unmappedRoomServices: unmapped.length,
    },
    preservedAdminEdited: {
      services: adminEdited.services.size,
      specialties: adminEdited.specialties.size,
      departments: adminEdited.departments.size,
      categories: adminEdited.categories.size,
    },
    unmappedRoomServices: unmapped.slice(0, 200),
  };

  if (DRY_RUN) {
    writeFileSync(REPORT, JSON.stringify(report, null, 2));
    console.log("Dry run complete", report.counts);
    console.log("Report:", REPORT);
    return;
  }

  for (const category of categories.values()) {
    if (adminEdited.categories.has(category.name)) {
      continue;
    }
    await prisma.serviceCategoryDef.upsert({
      where: { name: category.name },
      create: category.data,
      update: category.data,
    });
  }

  for (const department of departments.values()) {
    if (adminEdited.departments.has(department.code)) {
      continue;
    }
    await prisma.serviceDepartment.upsert({
      where: { code: department.code },
      create: department.data,
      update: department.data,
    });
  }

  for (const specialty of specialties.values()) {
    if (adminEdited.specialties.has(specialty.code)) {
      continue;
    }
    await prisma.serviceSpecialty.upsert({
      where: { code: specialty.code },
      create: specialty.data,
      update: specialty.data,
    });
  }

  for (const service of preparedServices) {
    if (adminEdited.services.has(service.code)) {
      continue;
    }
    await prisma.serviceTemplate.upsert({
      where: { id: service.code },
      create: service.data,
      update: service.data,
    });
  }

  if (OVERWRITE) {
    await prisma.$transaction([
      prisma.serviceCategoryDef.updateMany({
        where: { name: { in: [...categories.keys()] } },
        data: { adminEdited: false },
      }),
      prisma.serviceDepartment.updateMany({
        where: { code: { in: [...departments.keys()] } },
        data: { adminEdited: false },
      }),
      prisma.serviceSpecialty.updateMany({
        where: { code: { in: [...specialties.keys()] } },
        data: { adminEdited: false },
      }),
      prisma.serviceTemplate.updateMany({
        where: { id: { in: preparedServices.map((service) => service.code) } },
        data: { adminEdited: false },
      }),
    ]);
  }

  // Admin-created or admin-edited services stay active even when they are not
  // in the workbook. Deleting them is an explicit dashboard decision.
  await prisma.serviceTemplate.updateMany({
    where: {
      vertical: "healthcare",
      adminEdited: false,
      id: { notIn: preparedServices.map((service) => service.code) },
    },
    data: { isActive: false },
  });

  writeFileSync(REPORT, JSON.stringify(report, null, 2));

  const [serviceCount, pricedCount, unpricedCount, notBillableCount] =
    await Promise.all([
      prisma.serviceTemplate.count({ where: { vertical: "healthcare" } }),
      prisma.serviceTemplate.count({
        where: { vertical: "healthcare", priceStatus: "Priced" },
      }),
      prisma.serviceTemplate.count({
        where: { vertical: "healthcare", priceStatus: "Unpriced" },
      }),
      prisma.serviceTemplate.count({
        where: { vertical: "healthcare", priceStatus: "Not Billable" },
      }),
    ]);

  console.log("Import complete", {
    ...report.counts,
    database: {
      serviceCount,
      pricedCount,
      unpricedCount,
      notBillableCount,
    },
  });
  console.log("Report:", REPORT);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
