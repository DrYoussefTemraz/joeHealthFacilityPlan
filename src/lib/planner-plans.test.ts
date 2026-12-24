import type { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  plan: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
  },
  cookieStore: {
    get: vi.fn(),
    set: vi.fn(),
  },
  cookies: vi.fn(),
  getPlannerCatalog: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: { plannerPlan: mocks.plan },
}));
vi.mock("@/lib/data", () => ({
  getPlannerCatalog: mocks.getPlannerCatalog,
}));
vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}));

import {
  computePlanSummary,
  createPlanToken,
  getCurrentBrowserSavedPlan,
  getSavedPlanForToken,
  hashPlanToken,
  isPlannerPlanEditor,
  isPlannerPlanStatus,
  isPlannerVertical,
  normalizePlanPayload,
  PLANNER_COOKIE_NAME,
  readPlanToken,
  serializeBuilding,
  serializeSummary,
  setPlanCookie,
  toPlanMeta,
  toSavedPlan,
} from "@/lib/planner-plans";
import {
  calculateBuildingSummary,
  calculateServiceSummary,
  summarizeAccessibility,
  summarizeStaffing,
} from "@/lib/planner";
import type { PlannerCatalog } from "@/lib/types";

import {
  makeBuildingPlan,
  makeFloor,
  makeRoom,
  makeRoomTemplate,
} from "../../tests/factories/planner";
import { makeStaffingCatalog } from "../../tests/fixtures/catalog";

function makeRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: "plan-1",
    vertical: "healthcare",
    name: "Saved plan",
    status: "draft",
    ownerName: null,
    ownerEmail: null,
    data: makeBuildingPlan(),
    summary: null,
    revision: 1,
    lastEditedBy: "planner",
    editTokenHash: null,
    adminNotes: null,
    completedAt: null,
    createdAt: new Date("2026-01-02T03:04:05.000Z"),
    updatedAt: new Date("2026-01-03T04:05:06.000Z"),
    ...overrides,
  } as unknown as Prisma.PlannerPlanGetPayload<Record<string, never>>;
}

const validSummary = {
  floorCount: 1,
  roomCount: 2,
  includedBeds: 3,
  studentSeats: 0,
  areaSqm: 80,
  assetQuantity: 4,
  assetCostCents: 100_00,
  staffingHeadcount: 5,
  staffingFte: 1.25,
  serviceCount: 2,
  chargeEgp: 500,
  accessibleRoomCount: 1,
  accessibleBathroomCount: 1,
};

beforeEach(() => {
  mocks.cookieStore.get.mockReset();
  mocks.cookieStore.set.mockReset();
  mocks.cookies.mockReset();
  mocks.cookies.mockResolvedValue(mocks.cookieStore);
  mocks.plan.findFirst.mockReset();
  mocks.plan.findUnique.mockReset();
  mocks.getPlannerCatalog.mockReset();
});

describe("planner plan guards and tokens", () => {
  it("recognizes valid verticals, statuses and editors", () => {
    expect(isPlannerVertical("healthcare")).toBe(true);
    expect(isPlannerVertical("hospitality")).toBe(true);
    expect(isPlannerVertical("universities")).toBe(true);
    expect(isPlannerVertical("clinics")).toBe(false);
    expect(isPlannerVertical(null)).toBe(false);
    expect(isPlannerPlanStatus("draft")).toBe(true);
    expect(isPlannerPlanStatus("completed")).toBe(true);
    expect(isPlannerPlanStatus("archived")).toBe(false);
    expect(isPlannerPlanEditor("planner")).toBe(true);
    expect(isPlannerPlanEditor("admin")).toBe(true);
    expect(isPlannerPlanEditor("system")).toBe(false);
  });

  it("creates unique URL-safe tokens and stable sha-256 hashes", () => {
    const first = createPlanToken();
    const second = createPlanToken();
    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(second).not.toBe(first);
    expect(hashPlanToken(first)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashPlanToken(first)).toBe(hashPlanToken(first));
    expect(hashPlanToken(first)).not.toBe(hashPlanToken(second));
  });

  it("reads only plausible browser tokens and sets the expected cookie", async () => {
    mocks.cookieStore.get.mockReturnValue(undefined);
    expect(await readPlanToken()).toBeNull();

    mocks.cookieStore.get.mockReturnValue({ value: "short" });
    expect(await readPlanToken()).toBeNull();

    const token = "a".repeat(24);
    mocks.cookieStore.get.mockReturnValue({ value: token });
    expect(await readPlanToken()).toBe(token);
    expect(mocks.cookieStore.get).toHaveBeenCalledWith(PLANNER_COOKIE_NAME);

    await setPlanCookie(token);
    expect(mocks.cookieStore.set).toHaveBeenCalledWith(PLANNER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  });
});

describe("normalizePlanPayload", () => {
  it("rejects missing, unserializable and oversized payloads", () => {
    expect(normalizePlanPayload(null)).toEqual({
      ok: false,
      message: "The plan data is missing or invalid.",
    });
    expect(normalizePlanPayload("plan")).toEqual({
      ok: false,
      message: "The plan data is missing or invalid.",
    });

    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    expect(normalizePlanPayload(cyclic)).toEqual({
      ok: false,
      message: "The plan data cannot be serialized.",
    });

    expect(
      normalizePlanPayload({ name: "x".repeat(900_001), floors: [], rooms: [] }),
    ).toEqual({
      ok: false,
      message:
        "This plan is too large to save. Remove some rooms or items and try again.",
    });
  });

  it("rejects invalid plan shapes and trims the saved name", () => {
    expect(normalizePlanPayload({ name: "Broken" })).toEqual({
      ok: false,
      message: "The plan data is not a valid building plan.",
    });

    const valid = normalizePlanPayload({
      ...makeBuildingPlan({ name: "   My clinic   " }),
    });
    expect(valid).toEqual({
      ok: true,
      building: expect.objectContaining({ name: "My clinic" }),
    });

    const blank = normalizePlanPayload({
      ...makeBuildingPlan({ name: "   " }),
    });
    expect(blank).toEqual({
      ok: true,
      building: expect.objectContaining({ name: "Untitled plan" }),
    });
  });

  it("enforces floors, rooms, assets and services limits", () => {
    const floors = normalizePlanPayload({
      name: "Many floors",
      floors: Array.from({ length: 61 }, (_, index) => ({
        id: `floor-${index}`,
        level: index,
        nonRoomAreas: [],
      })),
      rooms: [],
    });
    expect(floors).toEqual({
      ok: false,
      message: "A saved plan can contain at most 60 floors.",
    });

    const rooms = normalizePlanPayload({
      name: "Many rooms",
      floors: [makeFloor()],
      rooms: Array.from({ length: 801 }, (_, index) => ({
        id: `room-${index}`,
        templateId: "room-er",
        name: "Room",
        floorId: "floor-ground",
        areaSqm: 10,
      })),
    });
    expect(rooms).toEqual({
      ok: false,
      message: "A saved plan can contain at most 800 rooms.",
    });

    const assets = normalizePlanPayload({
      name: "Many assets",
      floors: [makeFloor()],
      rooms: [
        {
          id: "room-1",
          templateId: "room-er",
          name: "Room",
          floorId: "floor-ground",
          areaSqm: 10,
          assets: Array.from({ length: 20_001 }, () => ({
            id: "a",
            assetId: "b",
            quantity: 1,
          })),
        },
      ],
    });
    expect(assets).toEqual({
      ok: false,
      message: "A saved plan can contain at most 20000 item lines.",
    });

    const services = normalizePlanPayload({
      name: "Many services",
      floors: [makeFloor()],
      rooms: [
        {
          id: "room-1",
          templateId: "room-er",
          name: "Room",
          floorId: "floor-ground",
          areaSqm: 10,
          services: Array.from({ length: 10_001 }, (_, index) => ({
            id: "s",
            serviceId: `s${index.toString(36)}`,
          })),
        },
      ],
    });
    expect(services).toEqual({
      ok: false,
      message: "A saved plan can contain at most 10000 service lines.",
    });
  });

  it("enforces action-flow shape and arrow limits", () => {
    const nodes = normalizePlanPayload({
      name: "Many shapes",
      floors: [makeFloor()],
      rooms: [],
      actionFlow: {
        nodes: Array.from({ length: 301 }, (_, index) => ({
          id: `node-${index}`,
          kind: "process",
          text: "Step",
          x: 0,
          y: 0,
        })),
        edges: [],
      },
    });
    expect(nodes).toEqual({
      ok: false,
      message: "The plan of action can contain at most 300 shapes.",
    });

    const nodeCount = 26;
    const flowNodes = Array.from({ length: nodeCount }, (_, index) => ({
      id: `node-${index}`,
      kind: "process",
      text: "Step",
      x: 0,
      y: 0,
    }));
    const flowEdges: Array<{ id: string; from: string; to: string }> = [];
    for (let from = 0; from < nodeCount && flowEdges.length < 601; from += 1) {
      for (let to = 0; to < nodeCount && flowEdges.length < 601; to += 1) {
        if (from === to) {
          continue;
        }
        flowEdges.push({
          id: `edge-${from}-${to}`,
          from: `node-${from}`,
          to: `node-${to}`,
        });
      }
    }

    const edges = normalizePlanPayload({
      name: "Many arrows",
      floors: [makeFloor()],
      rooms: [],
      actionFlow: { nodes: flowNodes, edges: flowEdges },
    });
    expect(edges).toEqual({
      ok: false,
      message: "The plan of action can contain at most 600 arrows.",
    });
  });
});

describe("plan summaries", () => {
  it("computes healthcare summaries from the shared pure planners", () => {
    const catalog: PlannerCatalog = makeStaffingCatalog({
      roomTemplates: [
        makeRoomTemplate({
          id: "room-er",
          name: "Emergency room",
          defaultAreaSqm: 40,
          patientBeds: 2,
          recommendedSetup: [],
        }),
      ],
      assetTemplates: [
        {
          id: "monitor",
          name: "Monitor",
          category: "device",
          description: "Monitor",
          unitCostCents: 50_000,
          utilities: [],
          roomCategories: "all",
          installation: "mobile",
        },
      ],
      serviceTemplates: [
        {
          id: "ct-scan",
          code: "CT",
          name: "CT scan",
          category: "Imaging",
          serviceFamily: "Diagnostic",
          specialtyCode: "RAD",
          specialty: "Radiology",
          departmentCode: "RAD",
          department: "Radiology",
          departmentType: "OPD",
          serviceSetting: "Outpatient",
          unit: "scan",
          durationMinutes: 30,
          isClinical: true,
          isBillable: true,
          priceStatus: "Priced",
          chargeAmountEgp: 750,
          chargeCurrency: "EGP",
          isRoomBased: true,
          roomCategories: ["emergency-trauma"],
          roomTemplateIds: ["room-er"],
          dataQuality: "test",
        },
      ],
    });

    const building = makeBuildingPlan({
      floors: [
        makeFloor({
          grossAreaSqm: 100,
          nonRoomAreas: [{ id: "l1", label: "Corridors", areaSqm: 20 }],
        }),
      ],
      rooms: [
        makeRoom({
          areaSqm: 60,
          bedCount: 3,
          assets: [{ id: "a1", assetId: "monitor", quantity: 2 }],
          services: [{ id: "s1", serviceId: "ct-scan" }],
          accessibleBathroom: true,
          accessible: true,
        }),
      ],
      staffing: {
        includedDepartmentIds: ["dept-support"],
        lineStaffCounts: {},
      },
      site: {
        landAreaSqm: 1000,
        footprintPercent: 20,
        allowedFloorCount: 3,
        futureExtensionPercent: 10,
        accessibleParkingSpaces: 2,
      },
    });

    const buildingSummary = calculateBuildingSummary(building, catalog);
    const staffing = summarizeStaffing(building, catalog);
    const accessibility = summarizeAccessibility(building, catalog);
    const services = calculateServiceSummary(building, catalog);

    expect(computePlanSummary(building, catalog)).toEqual({
      floorCount: buildingSummary.floorCount,
      roomCount: buildingSummary.roomCount,
      includedBeds: buildingSummary.includedBeds,
      studentSeats: buildingSummary.studentSeats,
      areaSqm: buildingSummary.areaSqm,
      assetQuantity: buildingSummary.assetQuantity,
      assetCostCents: buildingSummary.assetCostCents,
      staffingHeadcount: staffing.totalHeadcount,
      staffingFte: Math.round(staffing.totalFte * 100) / 100,
      serviceCount: services.serviceCount,
      chargeEgp: services.chargeEgp,
      accessibleRoomCount: accessibility.accessibleRoomCount,
      accessibleBathroomCount: accessibility.accessibleBathroomCount,
    });
    expect(services.serviceCount).toBe(1);
    expect(services.chargeEgp).toBe(750);
  });

  it("omits service charges for non-healthcare verticals", () => {
    const catalog = makeStaffingCatalog({ vertical: "hospitality" });
    const building = makeBuildingPlan({
      rooms: [
        makeRoom({
          assets: [{ id: "a1", assetId: "monitor", quantity: 1 }],
          services: [{ id: "s1", serviceId: "ct-scan" }],
        }),
      ],
    });
    const summary = computePlanSummary(building, catalog);
    expect(summary.serviceCount).toBe(0);
    expect(summary.chargeEgp).toBe(0);
  });
});

describe("plan record mapping and serialization", () => {
  it("maps rows to metadata with safe fallback values", () => {
    const meta = toPlanMeta(
      makeRecord({
        vertical: "unknown",
        status: "weird",
        lastEditedBy: "robot",
        completedAt: new Date("2026-02-01T00:00:00.000Z"),
        summary: validSummary,
      }),
    );
    expect(meta).toEqual({
      id: "plan-1",
      vertical: "healthcare",
      name: "Saved plan",
      status: "draft",
      ownerName: null,
      ownerEmail: null,
      adminNotes: null,
      summary: validSummary,
      revision: 1,
      lastEditedBy: "planner",
      completedAt: "2026-02-01T00:00:00.000Z",
      createdAt: "2026-01-02T03:04:05.000Z",
      updatedAt: "2026-01-03T04:05:06.000Z",
    });

    const preserved = toPlanMeta(
      makeRecord({
        vertical: "hospitality",
        status: "completed",
        lastEditedBy: "admin",
        summary: { ...validSummary, serviceCount: "two" },
      }),
    );
    expect(preserved.vertical).toBe("hospitality");
    expect(preserved.status).toBe("completed");
    expect(preserved.lastEditedBy).toBe("admin");
    expect(preserved.summary).toBeNull();
    expect(preserved.completedAt).toBeNull();

    expect(toPlanMeta(makeRecord({ summary: [1, 2, 3] })).summary).toBeNull();
  });

  it("returns null from toSavedPlan when stored plan data cannot be migrated", () => {
    expect(toSavedPlan(makeRecord({ data: { name: "Broken" } }))).toBeNull();
    const saved = toSavedPlan(
      makeRecord({
        data: makeBuildingPlan({ name: "Stored" }),
        summary: validSummary,
      }),
    );
    expect(saved?.building.name).toBe("Stored");
    expect(saved?.summary).toEqual(validSummary);
  });

  it("round-trips plain JSON serialization helpers", () => {
    const building = makeBuildingPlan({ name: "Serialized" });
    expect(serializeBuilding(building)).toEqual(building);
    expect(serializeSummary(validSummary)).toEqual(validSummary);
  });
});

describe("saved plan lookups", () => {
  it("returns null without a token or when no row matches", async () => {
    expect(await getSavedPlanForToken("healthcare", null)).toBeNull();
    expect(mocks.plan.findFirst).not.toHaveBeenCalled();

    const token = "b".repeat(30);
    mocks.plan.findFirst.mockResolvedValue(null);
    expect(await getSavedPlanForToken("hospitality", token)).toBeNull();
    expect(mocks.plan.findFirst).toHaveBeenCalledWith({
      where: { vertical: "hospitality", editTokenHash: hashPlanToken(token) },
      orderBy: { updatedAt: "desc" },
    });
  });

  it("returns a migrated saved plan and wires current-browser cookies", async () => {
    const token = "c".repeat(30);
    mocks.cookieStore.get.mockReturnValue({ value: token });
    mocks.plan.findFirst.mockResolvedValue(
      makeRecord({
        vertical: "universities",
        data: makeBuildingPlan({ name: "University plan" }),
      }),
    );

    const saved = await getCurrentBrowserSavedPlan("universities");
    expect(saved).toMatchObject({
      id: "plan-1",
      vertical: "universities",
      building: { name: "University plan" },
    });
    expect(mocks.plan.findFirst).toHaveBeenCalledWith({
      where: {
        vertical: "universities",
        editTokenHash: hashPlanToken(token),
      },
      orderBy: { updatedAt: "desc" },
    });

    mocks.plan.findFirst.mockResolvedValue(
      makeRecord({ data: { broken: true } }),
    );
    expect(await getCurrentBrowserSavedPlan("healthcare")).toBeNull();
  });
});
