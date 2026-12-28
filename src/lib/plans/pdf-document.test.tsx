// @vitest-environment node
import { describe, expect, it } from "vitest";

import {
  renderPlanPdf,
  safePdfText,
} from "@/lib/plans/pdf-document";
import { buildPlanReport } from "@/lib/plans/report";
import type { PlannerPlanMeta } from "@/lib/types";

import {
  makeBuildingPlan,
  makeFloor,
  makeRoom,
  makeRoomTemplate,
} from "../../../tests/factories/planner";
import { makeStaffingCatalog } from "../../../tests/fixtures/catalog";

function makeMeta(overrides: Partial<PlannerPlanMeta> = {}): PlannerPlanMeta {
  return {
    id: "plan-1",
    vertical: "healthcare",
    name: "Clinic plan",
    status: "draft",
    ownerName: "Dr Ada",
    ownerEmail: "ada@example.com",
    adminNotes: "Reviewed with the planning office.",
    summary: null,
    revision: 3,
    lastEditedBy: "planner",
    completedAt: null,
    createdAt: "2026-12-20T09:00:00.000Z",
    updatedAt: "2026-12-23T12:30:00.000Z",
    ...overrides,
  };
}

function makeReport() {
  const catalog = makeStaffingCatalog({
    bedClasses: [
      {
        id: "inpatient",
        vertical: "healthcare",
        name: "Inpatient bed",
        shortName: "Inpatient",
        group: "inpatient",
        includeInBedCount: true,
        unitLabel: "bed",
        sortOrder: 1,
      },
    ],
    assetTemplates: [
      {
        id: "monitor",
        name: "Bedside monitor",
        category: "device",
        description: "Vital signs monitor",
        unitCostCents: 50_000,
        utilities: [],
        roomCategories: "all",
        installation: "mobile",
      },
    ],
    roomTemplates: [
      makeRoomTemplate({
        id: "room-er",
        name: "Emergency room",
        category: "emergency-trauma",
        defaultAreaSqm: 40,
        minimumAreaSqm: 35,
        ihfgCode: "ER-1",
        ihfgMatchType: "exact",
        patientBeds: 2,
        defaultBedClassId: "inpatient",
        defaultStaffingDepartmentId: "dept-clinical",
        bathroomType: "ensuite",
      }),
    ],
    egyCodeRoomSpecs: [
      {
        id: "room-er",
        roomTemplateId: "room-er",
        kind: "app-room",
        category: "emergency-trauma",
        nameEn: "Emergency room",
        nameAr: "غرفة طوارئ",
        matchType: "direct",
        codeMinAreaSqm: 40,
        areaBasis: "per room",
        areaBasisType: "room",
        codeClause: "1.1.2.3",
        codePage: "4",
        sortOrder: 0,
      },
    ],
    egyCodeGeneralRules: [
      {
        id: "gahar-rule-1",
        topic: "Doors",
        appliesTo: "Rooms used by patients",
        requirement: "≥1.20 m",
        sortOrder: 0,
      },
    ],
    egyCodeFinishes: [
      {
        id: "gahar-finish-1-patient-rooms",
        spaceType: "Patient rooms",
        floorCriteria: "disinfectable",
        wallCriteria: "impact resistant",
        ceilingCriteria: "",
        sortOrder: 0,
      },
    ],
  });
  const building = makeBuildingPlan({
    name: "Clinic plan \u2014 phase 1",
    floors: [
      makeFloor({
        id: "floor-ground",
        name: "Ground floor",
        grossAreaSqm: 150,
        nonRoomAreas: [{ id: "n1", label: "Corridor \u2192 lobby", areaSqm: 20 }],
      }),
    ],
    rooms: [
      makeRoom({
        id: "room-er-1",
        name: "ER A \u2014 \u201cfast track\u201d",
        templateId: "room-er",
        areaSqm: 36,
        assets: [{ id: "a1", assetId: "monitor", quantity: 2 }],
        accessibleBathroom: true,
        accessible: true,
      }),
    ],
    actionFlow: {
      nodes: [
        {
          id: "node-a",
          kind: "start-end",
          text: "Start \u2022 intake",
          x: 0,
          y: 0,
        },
      ],
      edges: [],
    },
  });
  return buildPlanReport(
    building,
    catalog,
    new Date("2026-12-24T09:15:00.000Z"),
  );
}

describe("safePdfText", () => {
  it("normalizes unicode punctuation for WinAnsi PDF fonts", () => {
    expect(safePdfText("\u2192 \u2190 \u2018x\u2019 \u201cY\u201d \u2013 \u2014 \u2026 \u2022\u00a0")).toBe(
      "-> <- 'x' \"Y\" -  -  ... - ",
    );
    expect(safePdfText("\u4e2d\u6587")).toBe("??");
    expect(safePdfText(null)).toBe("");
    expect(safePdfText(undefined)).toBe("");
    expect(safePdfText(42)).toBe("42");
  });
});

describe("renderPlanPdf", () => {
  it("renders a healthcare report to a non-empty PDF buffer", async () => {
    const report = makeReport();
    const bytes = await renderPlanPdf(report, makeMeta());

    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes.byteLength).toBeGreaterThan(5_000);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    expect(new TextDecoder().decode(bytes.slice(-6))).toContain("%%EOF");
  }, 30_000);

  it("renders hospitality and university reports with their own sections", async () => {
    const report = makeReport();
    const hospitality = {
      ...report,
      vertical: "hospitality" as const,
      serviceSummary: null,
      designRequirements: null,
      infectionControl: null,
    };
    const hospitalityBytes = await renderPlanPdf(
      hospitality,
      makeMeta({ vertical: "hospitality", name: "Hotel plan" }),
    );
    expect(new TextDecoder().decode(hospitalityBytes.slice(0, 5))).toBe("%PDF-");
    expect(hospitalityBytes.byteLength).toBeGreaterThan(5_000);

    const universityCatalog = makeStaffingCatalog({
      vertical: "universities",
      staffingDepartments: [],
      staffRoles: [],
      staffingLines: [],
      roomTemplates: [],
      universityPrograms: [],
      universityFields: [],
    });
    const universityReport = buildPlanReport(
      makeBuildingPlan({ name: "Campus plan" }),
      universityCatalog,
      new Date("2026-12-24T09:15:00.000Z"),
    );
    const universityBytes = await renderPlanPdf(
      universityReport,
      makeMeta({ vertical: "universities", name: "Campus plan" }),
    );
    expect(new TextDecoder().decode(universityBytes.slice(0, 5))).toBe("%PDF-");
    expect(universityBytes.byteLength).toBeGreaterThan(2_000);
  }, 60_000);
});
