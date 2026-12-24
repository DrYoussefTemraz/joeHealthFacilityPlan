import type {
  BedClass,
  BedClassGroup,
  PlacedRoom,
  PlannerCatalog,
  RoomTemplate,
} from "../types";

import { clampRoomBedCount } from "./bed-limits";
import { createBedClassMap, createRoomMap } from "./catalog";

export const BED_CLASS_GROUPS: BedClassGroup[] = [
  "inpatient",
  "critical-care",
  "maternal",
  "pediatric",
  "nursery",
  "incubator",
  "emergency",
  "observation",
  "recovery",
  "treatment",
  "procedure",
  "staff",
  "guest",
  "other",
];

export interface BedClassSummaryRow {
  bedClassId: string | null;
  name: string;
  shortName: string;
  group: BedClassGroup;
  unitLabel: string;
  count: number;
  included: boolean;
  sortOrder: number;
}

export interface BedGroupSummary {
  group: BedClassGroup;
  includedCount: number;
  excludedCount: number;
  total: number;
}

export interface BedSummary {
  /** The headline figure: only classes marked includeInBedCount. */
  includedBeds: number;
  /** Every bed/space with a count, including excluded and unclassified. */
  allBedSpaces: number;
  excludedBedSpaces: number;
  unclassifiedBeds: number;
  roomsWithBeds: number;
  byClass: BedClassSummaryRow[];
  byGroup: BedGroupSummary[];
}

/** Effective count. A saved 0 must not fall back to the template. */
export function getRoomBedCount(
  room: Pick<PlacedRoom, "bedCount">,
  template: Pick<RoomTemplate, "id" | "patientBeds">,
): number {
  const value = room.bedCount ?? template.patientBeds;
  return clampRoomBedCount(template.id, value);
}

/** Effective student seats. A saved 0 must not fall back to the template. */
export function getRoomStudentSeats(
  room: Pick<PlacedRoom, "studentSeats">,
  template: Pick<RoomTemplate, "defaultStudentSeats">,
): number {
  const value = room.studentSeats ?? template.defaultStudentSeats ?? 0;
  return Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
}

/** Effective class id, with the room override taking priority. */
export function getRoomBedClassId(
  room: Pick<PlacedRoom, "bedClassId">,
  template: Pick<RoomTemplate, "defaultBedClassId">,
): string | undefined {
  return room.bedClassId ?? template.defaultBedClassId;
}

export function getRoomBedClass(
  room: Pick<PlacedRoom, "bedClassId">,
  template: Pick<RoomTemplate, "defaultBedClassId">,
  bedClasses: Map<string, BedClass>,
): BedClass | undefined {
  const classId = getRoomBedClassId(room, template);
  return classId ? bedClasses.get(classId) : undefined;
}

export function isBedClassIncluded(
  bedClass: Pick<BedClass, "includeInBedCount"> | undefined,
): boolean {
  return bedClass?.includeInBedCount ?? false;
}

export function pluralizeBedUnit(unitLabel: string, count: number): string {
  return count === 1 ? unitLabel : `${unitLabel}s`;
}

/** For a row without a class, for example "2 beds (unclassified)". */
export function formatBedCount(count: number, unitLabel = "bed"): string {
  return `${count} ${pluralizeBedUnit(unitLabel, count)}`;
}

/** "1 ICU bed", "2 Internal medicine beds", "10 Conventional incubators". */
export function formatBedClassCount(
  count: number,
  bedClass: Pick<BedClass, "shortName" | "unitLabel">,
): string {
  const unit = bedClass.unitLabel ?? "bed";
  return `${count} ${bedClass.shortName} ${pluralizeBedUnit(unit, count)}`;
}

/**
 * Aggregate effective bed counts by class and group. This is the single
 * calculation used by the headline summary, floor lines and room badges.
 */
export function summarizeBeds(
  rooms: PlacedRoom[],
  catalog: PlannerCatalog,
): BedSummary {
  const roomMap = createRoomMap(catalog);
  const bedClassMap = createBedClassMap(catalog);
  const rows = new Map<string, BedClassSummaryRow>();
  let includedBeds = 0;
  let allBedSpaces = 0;
  let excludedBedSpaces = 0;
  let unclassifiedBeds = 0;
  let roomsWithBeds = 0;

  for (const room of rooms) {
    const template = roomMap.get(room.templateId);
    if (!template) {
      continue;
    }

    const count = getRoomBedCount(room, template);
    if (count <= 0) {
      continue;
    }

    roomsWithBeds += 1;
    allBedSpaces += count;

    const bedClass = getRoomBedClass(room, template, bedClassMap);
    const included = isBedClassIncluded(bedClass);
    if (included) {
      includedBeds += count;
    } else {
      excludedBedSpaces += count;
      if (!bedClass) {
        unclassifiedBeds += count;
      }
    }

    const key = bedClass?.id ?? "__unclassified";
    const existing = rows.get(key);
    if (existing) {
      existing.count += count;
      continue;
    }

    rows.set(key, {
      bedClassId: bedClass?.id ?? null,
      name: bedClass?.name ?? "Unclassified",
      shortName: bedClass?.shortName ?? "Unclassified",
      group: bedClass?.group ?? "other",
      unitLabel: bedClass?.unitLabel ?? "bed",
      count,
      included,
      sortOrder: bedClass?.sortOrder ?? Number.MAX_SAFE_INTEGER,
    });
  }

  const byClass = Array.from(rows.values()).sort(
    (a, b) =>
      BED_CLASS_GROUPS.indexOf(a.group) - BED_CLASS_GROUPS.indexOf(b.group) ||
      a.sortOrder - b.sortOrder ||
      a.name.localeCompare(b.name),
  );

  const groupTotals = new Map<BedClassGroup, BedGroupSummary>(
    BED_CLASS_GROUPS.map((group) => [
      group,
      { group, includedCount: 0, excludedCount: 0, total: 0 },
    ]),
  );

  for (const row of byClass) {
    const group = groupTotals.get(row.group);
    if (!group) {
      continue;
    }

    group.total += row.count;
    if (row.included) {
      group.includedCount += row.count;
    } else {
      group.excludedCount += row.count;
    }
  }

  return {
    includedBeds,
    allBedSpaces,
    excludedBedSpaces,
    unclassifiedBeds,
    roomsWithBeds,
    byClass,
    byGroup: BED_CLASS_GROUPS.map((group) => groupTotals.get(group)!).filter(
      (group) => group.total > 0,
    ),
  };
}
