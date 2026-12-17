import { prisma } from "@/lib/db";
import { getRoomCategoryOrder } from "@/lib/planner/catalog";
import type { RoomCategory } from "@/lib/types";

import { AdminInputError } from "./errors";
import type { AdminOption } from "./types";

/**
 * The service catalogue is healthcare-only and is not replaced by db:seed, so
 * admin edits only need to invalidate the planner catalog cache.
 */
export function serviceCacheTags(): string[] {
  return ["planner-catalog", "planner-catalog-healthcare"];
}

export function optionalText(value: unknown): string | null {
  const text = String(value ?? "").trim();
  return text || null;
}

export function cleanedList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set<string>();
  for (const entry of value) {
    const text = String(entry ?? "").trim();
    if (text) {
      seen.add(text);
    }
  }
  return [...seen];
}

export function healthcareRoomCategories(): RoomCategory[] {
  return getRoomCategoryOrder("healthcare");
}

export async function serviceDepartmentOptions(): Promise<AdminOption[]> {
  const departments = await prisma.serviceDepartment.findMany({
    select: { code: true, name: true, departmentType: true },
    orderBy: [{ departmentType: "asc" }, { name: "asc" }],
  });

  return departments.map((department) => ({
    value: department.code,
    label: `${department.name} (${department.code})`,
  }));
}

export async function serviceSpecialtyOptions(): Promise<AdminOption[]> {
  const specialties = await prisma.serviceSpecialty.findMany({
    select: { code: true, name: true },
    orderBy: { name: "asc" },
  });

  return specialties.map((specialty) => ({
    value: specialty.code,
    label: `${specialty.name} (${specialty.code})`,
  }));
}

export async function serviceCategoryOptions(): Promise<AdminOption[]> {
  const categories = await prisma.serviceCategoryDef.findMany({
    select: { name: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return categories.map((category) => ({
    value: category.name,
    label: category.name,
  }));
}

export async function resolveServiceDepartment(code: string) {
  const department = await prisma.serviceDepartment.findUnique({
    where: { code },
    select: { code: true, serviceFamily: true, departmentType: true },
  });

  if (!department) {
    throw new AdminInputError(
      "The selected service department no longer exists. Refresh the page and try again.",
      "departmentCode",
    );
  }

  return department;
}

export async function assertServiceCategory(category: string) {
  const existing = await prisma.serviceCategoryDef.findUnique({
    where: { name: category },
    select: { name: true },
  });

  if (!existing) {
    throw new AdminInputError(
      "The selected service category no longer exists. Refresh the page and try again.",
      "category",
    );
  }
}

export async function assertServiceSpecialty(code: string) {
  const existing = await prisma.serviceSpecialty.findUnique({
    where: { code },
    select: { code: true },
  });

  if (!existing) {
    throw new AdminInputError(
      "The selected specialty no longer exists. Refresh the page and try again.",
      "specialtyCode",
    );
  }
}

export async function assertRoomTemplates(roomTemplateIds: string[]) {
  if (roomTemplateIds.length === 0) {
    return;
  }

  const templates = await prisma.roomTemplate.findMany({
    where: { id: { in: roomTemplateIds } },
    select: { id: true, vertical: true },
  });

  const found = new Map(templates.map((template) => [template.id, template]));
  const missing = roomTemplateIds.filter((id) => !found.has(id));
  if (missing.length > 0) {
    throw new AdminInputError(
      `Unknown room template id: ${missing.join(", ")}. Check the exact template ids on the Rooms page.`,
      "roomTemplateIds",
    );
  }

  const wrongVertical = templates.find(
    (template) => template.vertical !== "healthcare",
  );
  if (wrongVertical) {
    throw new AdminInputError(
      `"${wrongVertical.id}" belongs to the hotel planner. Services can only map to hospital rooms.`,
      "roomTemplateIds",
    );
  }
}
