import "server-only";

import type { Prisma } from "@prisma/client";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

import { migrateBuildingPlan, STORAGE_VERSION } from "@/components/planner/state/building-migrations";
import { prisma } from "@/lib/db";
import { getPlannerCatalog } from "@/lib/data";
import {
  calculateBuildingSummary,
  calculateServiceSummary,
  summarizeAccessibility,
  summarizeStaffing,
} from "@/lib/planner";
import type {
  BuildingPlan,
  PlannerCatalog,
  PlannerPlanEditor,
  PlannerPlanMeta,
  PlannerPlanStatus,
  PlannerPlanSummary,
  PlannerVertical,
  SavedPlannerPlan,
} from "@/lib/types";

export const PLANNER_COOKIE_NAME = "jhp_planner_token";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const MAX_SERIALIZED_LENGTH = 900_000;
const MAX_FLOORS = 60;
const MAX_ROOMS = 800;
const MAX_ASSETS = 20_000;
const MAX_SERVICES = 10_000;
const MAX_FLOW_NODES = 300;
const MAX_FLOW_EDGES = 600;

type PlannerPlanRecord = Prisma.PlannerPlanGetPayload<Record<string, never>>;

export function isPlannerVertical(value: unknown): value is PlannerVertical {
  return (
    value === "healthcare" ||
    value === "hospitality" ||
    value === "universities"
  );
}

export function isPlannerPlanStatus(value: unknown): value is PlannerPlanStatus {
  return value === "draft" || value === "completed";
}

export function isPlannerPlanEditor(value: unknown): value is PlannerPlanEditor {
  return value === "planner" || value === "admin";
}

export function createPlanToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashPlanToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function readPlanToken(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(PLANNER_COOKIE_NAME)?.value;
  return token && token.length >= 20 ? token : null;
}

export async function setPlanCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(PLANNER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

export type NormalizePlanResult =
  | { ok: true; building: BuildingPlan }
  | { ok: false; message: string };

/**
 * Normalize untrusted plan JSON with the same migration pipeline as browser
 * drafts, then enforce practical size limits before it reaches Postgres.
 */
export function normalizePlanPayload(raw: unknown): NormalizePlanResult {
  if (!raw || typeof raw !== "object") {
    return { ok: false, message: "The plan data is missing or invalid." };
  }

  let serializedLength = 0;
  try {
    serializedLength = JSON.stringify(raw).length;
  } catch {
    return { ok: false, message: "The plan data cannot be serialized." };
  }

  if (serializedLength > MAX_SERIALIZED_LENGTH) {
    return {
      ok: false,
      message:
        "This plan is too large to save. Remove some rooms or items and try again.",
    };
  }

  const migrated = migrateBuildingPlan(raw, STORAGE_VERSION);
  if (!migrated) {
    return { ok: false, message: "The plan data is not a valid building plan." };
  }

  if (migrated.floors.length > MAX_FLOORS) {
    return {
      ok: false,
      message: `A saved plan can contain at most ${MAX_FLOORS} floors.`,
    };
  }

  if (migrated.rooms.length > MAX_ROOMS) {
    return {
      ok: false,
      message: `A saved plan can contain at most ${MAX_ROOMS} rooms.`,
    };
  }

  const assetCount = migrated.rooms.reduce(
    (total, room) => total + room.assets.length,
    0,
  );
  if (assetCount > MAX_ASSETS) {
    return {
      ok: false,
      message: `A saved plan can contain at most ${MAX_ASSETS} item lines.`,
    };
  }

  const serviceCount = migrated.rooms.reduce(
    (total, room) => total + room.services.length,
    0,
  );
  if (serviceCount > MAX_SERVICES) {
    return {
      ok: false,
      message: `A saved plan can contain at most ${MAX_SERVICES} service lines.`,
    };
  }

  if (migrated.actionFlow.nodes.length > MAX_FLOW_NODES) {
    return {
      ok: false,
      message: `The plan of action can contain at most ${MAX_FLOW_NODES} shapes.`,
    };
  }

  if (migrated.actionFlow.edges.length > MAX_FLOW_EDGES) {
    return {
      ok: false,
      message: `The plan of action can contain at most ${MAX_FLOW_EDGES} arrows.`,
    };
  }

  const name = migrated.name.trim().slice(0, 160) || "Untitled plan";

  return {
    ok: true,
    building: {
      ...migrated,
      name,
    },
  };
}

export function computePlanSummary(
  building: BuildingPlan,
  catalog: PlannerCatalog,
): PlannerPlanSummary {
  const buildingSummary = calculateBuildingSummary(building, catalog);
  const staffing = summarizeStaffing(building, catalog);
  const accessibility = summarizeAccessibility(building, catalog);
  const services =
    catalog.vertical === "healthcare"
      ? calculateServiceSummary(building, catalog)
      : null;

  return {
    floorCount: buildingSummary.floorCount,
    roomCount: buildingSummary.roomCount,
    includedBeds: buildingSummary.includedBeds,
    studentSeats: buildingSummary.studentSeats,
    areaSqm: buildingSummary.areaSqm,
    assetQuantity: buildingSummary.assetQuantity,
    assetCostCents: buildingSummary.assetCostCents,
    staffingHeadcount: staffing.totalHeadcount,
    staffingFte: Math.round(staffing.totalFte * 100) / 100,
    serviceCount: services?.serviceCount ?? 0,
    chargeEgp: services?.chargeEgp ?? 0,
    accessibleRoomCount: accessibility.accessibleRoomCount,
    accessibleBathroomCount: accessibility.accessibleBathroomCount,
  };
}

export async function buildPlanSummary(
  vertical: PlannerVertical,
  building: BuildingPlan,
): Promise<PlannerPlanSummary> {
  const catalog = await getPlannerCatalog(vertical);
  return computePlanSummary(building, catalog);
}

function parseSummary(value: Prisma.JsonValue | null): PlannerPlanSummary | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const candidate = value as Partial<PlannerPlanSummary>;
  const keys: Array<keyof PlannerPlanSummary> = [
    "floorCount",
    "roomCount",
    "includedBeds",
    "studentSeats",
    "areaSqm",
    "assetQuantity",
    "assetCostCents",
    "staffingHeadcount",
    "staffingFte",
    "serviceCount",
    "chargeEgp",
    "accessibleRoomCount",
    "accessibleBathroomCount",
  ];

  if (keys.some((key) => typeof candidate[key] !== "number")) {
    return null;
  }

  return candidate as PlannerPlanSummary;
}

export function toPlanMeta(row: PlannerPlanRecord): PlannerPlanMeta {
  return {
    id: row.id,
    vertical: isPlannerVertical(row.vertical) ? row.vertical : "healthcare",
    name: row.name,
    status: isPlannerPlanStatus(row.status) ? row.status : "draft",
    ownerName: row.ownerName,
    ownerEmail: row.ownerEmail,
    adminNotes: row.adminNotes,
    summary: parseSummary(row.summary),
    revision: row.revision,
    lastEditedBy: isPlannerPlanEditor(row.lastEditedBy)
      ? row.lastEditedBy
      : "planner",
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toSavedPlan(row: PlannerPlanRecord): SavedPlannerPlan | null {
  const building = migrateBuildingPlan(row.data, STORAGE_VERSION);
  if (!building) {
    return null;
  }

  return {
    ...toPlanMeta(row),
    building,
  };
}

export async function getSavedPlanForToken(
  vertical: PlannerVertical,
  token: string | null,
): Promise<SavedPlannerPlan | null> {
  if (!token) {
    return null;
  }

  const row = await prisma.plannerPlan.findFirst({
    where: {
      vertical,
      editTokenHash: hashPlanToken(token),
    },
    orderBy: { updatedAt: "desc" },
  });

  return row ? toSavedPlan(row) : null;
}

export async function getCurrentBrowserSavedPlan(
  vertical: PlannerVertical,
): Promise<SavedPlannerPlan | null> {
  const token = await readPlanToken();
  return getSavedPlanForToken(vertical, token);
}

/** Latest plan owned by a signed-in account for one planner vertical. */
export async function getSavedPlanForViewer(
  vertical: PlannerVertical,
  ownerUserId: string,
): Promise<SavedPlannerPlan | null> {
  if (!ownerUserId) {
    return null;
  }

  const row = await prisma.plannerPlan.findFirst({
    where: {
      vertical,
      ownerUserId,
    },
    orderBy: { updatedAt: "desc" },
  });

  return row ? toSavedPlan(row) : null;
}

export async function getPlanRecordById(
  id: string,
): Promise<PlannerPlanRecord | null> {
  return prisma.plannerPlan.findUnique({ where: { id } });
}

export function serializeBuilding(building: BuildingPlan): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(building)) as Prisma.InputJsonValue;
}

export function serializeSummary(
  summary: PlannerPlanSummary,
): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(summary)) as Prisma.InputJsonValue;
}
