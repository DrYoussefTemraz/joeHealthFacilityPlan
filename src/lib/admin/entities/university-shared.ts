import { prisma } from "@/lib/db";
import type { UniversityProgramRoom } from "@/lib/types";

import { AdminInputError } from "../errors";
import type { AdminOption } from "../types";

export function universityCacheTags(): string[] {
  return ["planner-catalog", "planner-catalog-universities"];
}

export async function universityFieldOptions(): Promise<AdminOption[]> {
  const fields = await prisma.universityField.findMany({
    select: { id: true, name: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return fields.map((field) => ({
    value: field.id,
    label: `${field.name} (${field.id})`,
  }));
}

export function formatProgramRoomLines(
  rooms: UniversityProgramRoom[],
): string[] {
  return rooms.map((room) => `${room.templateId}:${room.quantity}`);
}

/**
 * Parse admin textarea lines such as `university-anatomy-lab:1` or
 * `university-anatomy-lab` (quantity defaults to 1).
 */
export function parseProgramRoomLines(value: unknown): {
  rooms: UniversityProgramRoom[];
  errors: string[];
} {
  const lines = Array.isArray(value) ? value.map((line) => String(line)) : [];
  const rooms: UniversityProgramRoom[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }
    const match = line.match(/^([a-z0-9-]+)(?:\s*[:x*]\s*(\d+))?$/i);
    if (!match) {
      errors.push(
        `"${line}" is not a room template id with an optional quantity.`,
      );
      continue;
    }
    const templateId = match[1];
    const quantity = match[2] ? Number(match[2]) : 1;
    if (!Number.isInteger(quantity) || quantity < 1) {
      errors.push(`Quantity for "${templateId}" must be a whole number of at least 1.`);
      continue;
    }
    if (seen.has(templateId)) {
      errors.push(`Room template "${templateId}" is listed more than once.`);
      continue;
    }
    seen.add(templateId);
    rooms.push({ templateId, quantity });
  }

  return { rooms, errors };
}

export async function assertUniversityField(fieldId: string): Promise<void> {
  const field = await prisma.universityField.findUnique({
    where: { id: fieldId },
    select: { id: true },
  });

  if (!field) {
    throw new AdminInputError(
      "The selected university field no longer exists. Refresh the page and try again.",
      "fieldId",
    );
  }
}

export async function assertProgramRoomTemplates(
  rooms: UniversityProgramRoom[],
  field: "requiredRooms" | "recommendedRooms",
): Promise<void> {
  if (rooms.length === 0) {
    return;
  }

  const templates = await prisma.roomTemplate.findMany({
    where: { id: { in: rooms.map((room) => room.templateId) } },
    select: { id: true, name: true, vertical: true },
  });

  if (templates.length !== rooms.length) {
    const found = new Set(templates.map((template) => template.id));
    const missing = rooms.find((room) => !found.has(room.templateId));
    throw new AdminInputError(
      `Room template "${missing?.templateId ?? "unknown"}" does not exist. Check the room ID in the Rooms list.`,
      field,
    );
  }

  const wrongVertical = templates.find(
    (template) => template.vertical !== "universities",
  );
  if (wrongVertical) {
    throw new AdminInputError(
      `"${wrongVertical.name}" is not a university room template.`,
      field,
    );
  }
}
