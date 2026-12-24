import { describe, expect, it } from "vitest";

import {
  groupRoomInfectionControl,
  INFECTION_CONTROL_DOMAIN_ORDER,
  isHighRiskRoom,
  resolveRoomInfectionControl,
  summarizeInfectionControl,
} from "@/lib/planner/infection-control";
import type {
  InfectionControlDomain,
  InfectionControlMeasure,
  InfectionControlRequirement,
} from "@/lib/types";

import {
  makeBuildingPlan,
  makeCatalog,
  makeRoom,
  makeRoomTemplate,
} from "../../../tests/factories/planner";

const DOMAINS: InfectionControlDomain[] = [
  "hand-hygiene",
  "ppe",
  "isolation-precautions",
  "environmental-cleaning",
  "surfaces-furnishings",
  "ventilation-air",
  "water-safety",
  "waste-sharps",
];

function measure(
  overrides: Partial<InfectionControlMeasure> & {
    measureId: string;
    measureKey: string;
    scope: "category" | "room";
    scopeId: string;
  },
): InfectionControlMeasure {
  const index = Number.parseInt(
    overrides.measureId.replace(/[^0-9]/g, ""),
    10,
  ) || 0;

  return {
    vertical: "healthcare",
    roomCategory: "critical-care",
    domain: DOMAINS[index % DOMAINS.length] ?? "hand-hygiene",
    title: `Measure ${overrides.measureId}`,
    requirement: "mandatory",
    precautionTypes: ["standard"],
    appliesTo: ["staff"],
    quantityPerRoom: null,
    lifecycleStage: "design",
    designRequirement: "Design requirement",
    operationalRequirement: "Operational requirement",
    verification: "Verify during commissioning",
    confidence: "high",
    lastVerifiedAt: "2026-01-10",
    primarySourceId: "src-a",
    sources: [
      {
        sourceId: "src-a",
        role: "primary",
        sourceTitle: "WHO IPC guidance",
        publisher: "WHO",
        year: 2024,
        guidanceType: "guideline",
        verifiedOn: "2026-01-10",
      },
    ],
    ...overrides,
  };
}

const criticalCareMeasures = Array.from({ length: 8 }, (_, index) => {
  const id = index + 1;
  return measure({
    measureId: `m${id}`,
    measureKey: `key-${id}`,
    scope: "category",
    scopeId: "critical-care",
    title: `Critical care measure ${id}`,
    requirement: (["mandatory", "recommended", "conditional"] as InfectionControlRequirement[])[index % 3],
    confidence: index === 7 ? "low" : "high",
    lastVerifiedAt: index === 2 ? "2025-06-01" : "2026-01-10",
  });
});

describe("isHighRiskRoom", () => {
  it("flags high-risk categories and airborne precautions", () => {
    expect(
      isHighRiskRoom(
        makeRoomTemplate({ id: "er", category: "emergency-trauma" }),
      ),
    ).toBe(true);
    expect(
      isHighRiskRoom(
        makeRoomTemplate({
          id: "ward",
          category: "inpatient",
          utilities: ["negative-pressure"],
        }),
      ),
    ).toBe(true);
    expect(
      isHighRiskRoom(
        makeRoomTemplate({
          id: "ward-hepa",
          category: "inpatient",
          utilities: ["hepa-filtration"],
        }),
      ),
    ).toBe(true);
  });

  it("flags named high-risk room ids even outside high-risk categories", () => {
    expect(
      isHighRiskRoom(
        makeRoomTemplate({ id: "ldr-room", category: "maternal-pediatric" }),
      ),
    ).toBe(true);
  });

  it("excludes procedure-support rooms and ordinary rooms", () => {
    expect(
      isHighRiskRoom(
        makeRoomTemplate({ id: "cast-room", category: "surgical-procedural" }),
      ),
    ).toBe(false);
    expect(
      isHighRiskRoom(
        makeRoomTemplate({
          id: "cast-room",
          category: "surgical-procedural",
          utilities: ["negative-pressure"],
        }),
      ),
    ).toBe(false);
    expect(
      isHighRiskRoom(
        makeRoomTemplate({ id: "ward", category: "inpatient", utilities: [] }),
      ),
    ).toBe(false);
  });
});

describe("resolveRoomInfectionControl", () => {
  const catalog = makeCatalog("healthcare", {
    infectionControlMeasures: [
      ...criticalCareMeasures,
      measure({
        measureId: "room-override",
        measureKey: "key-1",
        scope: "room",
        scopeId: "room-icu",
        title: "ICU room override",
        domain: "ppe",
        confidence: "medium",
      }),
      measure({
        measureId: "hotel-measure",
        measureKey: "hotel-only",
        vertical: "hospitality",
        scope: "category",
        scopeId: "critical-care",
      }),
      measure({
        measureId: "other-category",
        measureKey: "key-other",
        scope: "category",
        scopeId: "inpatient",
      }),
    ],
  });

  it("layers room overrides over category baselines and ignores other verticals", () => {
    const measures = resolveRoomInfectionControl(catalog, {
      id: "room-icu",
      category: "critical-care",
      utilities: [],
    });

    expect(measures).toHaveLength(8);
    const overridden = measures.find((item) => item.measureKey === "key-1");
    expect(overridden?.measureId).toBe("room-override");
    expect(overridden?.title).toBe("ICU room override");
    expect(measures.some((item) => item.measureId === "hotel-measure")).toBe(
      false,
    );
    expect(measures.some((item) => item.measureId === "other-category")).toBe(
      false,
    );
  });

  it("sorts by domain, requirement and title", () => {
    const measures = resolveRoomInfectionControl(catalog, {
      id: "room-other",
      category: "critical-care",
      utilities: [],
    });
    const domainIndexes = measures.map((item) =>
      INFECTION_CONTROL_DOMAIN_ORDER.indexOf(item.domain),
    );
    expect(domainIndexes).toEqual([...domainIndexes].sort((a, b) => a - b));
  });

  it("groups measures by domain in display order", () => {
    const groups = groupRoomInfectionControl(resolveRoomInfectionControl(catalog, {
      id: "room-other",
      category: "critical-care",
      utilities: [],
    }));
    expect(groups.map((group) => group.domain)).toEqual(
      INFECTION_CONTROL_DOMAIN_ORDER.filter((domain) =>
        DOMAINS.slice(0, 8).includes(domain),
      ),
    );
  });
});

describe("summarizeInfectionControl", () => {
  const catalog = makeCatalog("healthcare", {
    roomTemplates: [
      makeRoomTemplate({
        id: "room-icu",
        name: "ICU bay",
        category: "critical-care",
        utilities: [],
      }),
      makeRoomTemplate({
        id: "room-office",
        name: "Office",
        category: "administrative-staff",
        utilities: [],
      }),
      makeRoomTemplate({
        id: "room-no-ipc",
        name: "Store",
        category: "support-logistics",
        utilities: [],
      }),
    ],
    infectionControlMeasures: [
      ...criticalCareMeasures,
      measure({
        measureId: "room-override",
        measureKey: "key-1",
        scope: "room",
        scopeId: "room-icu",
        title: "ICU room override",
        domain: "ppe",
        confidence: "medium",
      }),
      measure({
        measureId: "office-1",
        measureKey: "office-key",
        scope: "category",
        scopeId: "administrative-staff",
        roomCategory: "administrative-staff",
        domain: "hand-hygiene",
        designRequirement: undefined,
        operationalRequirement: undefined,
        verification: undefined,
        confidence: "medium",
      }),
    ],
  });

  it("summarizes coverage, high-risk targets, domains, requirements and sources", () => {
    const building = makeBuildingPlan({
      rooms: [
        makeRoom({ id: "room-1", templateId: "room-icu", name: "ICU 1" }),
        makeRoom({ id: "room-2", templateId: "room-office", name: "Office 1" }),
        makeRoom({ id: "room-3", templateId: "room-no-ipc", name: "Store 1" }),
        makeRoom({ id: "room-4", templateId: "deleted", name: "Orphan" }),
      ],
    });

    const summary = summarizeInfectionControl(building, catalog);

    expect(summary.roomCount).toBe(4);
    expect(summary.coveredRoomCount).toBe(2);
    expect(summary.missingIpcRoomCount).toBe(2);
    expect(summary.missingIpcRooms).toEqual([
      { roomId: "room-3", roomName: "Store 1", templateId: "room-no-ipc" },
      { roomId: "room-4", roomName: "Orphan", templateId: "deleted" },
    ]);
    expect(summary.highRiskRoomCount).toBe(1);
    expect(summary.highRiskRoomsBelowTarget).toBe(0);
    expect(summary.resolvedMeasureCount).toBe(9);
    expect(summary.distinctMeasureCount).toBe(9);
    expect(summary.domainCount).toBe(8);

    expect(summary.requirements).toEqual([
      { requirement: "mandatory", measureCount: 4 },
      { requirement: "recommended", measureCount: 3 },
      { requirement: "conditional", measureCount: 2 },
    ]);
    expect(summary.confidences).toEqual([
      { confidence: "high", measureCount: 6 },
      { confidence: "medium", measureCount: 2 },
      { confidence: "low", measureCount: 1 },
    ]);

    const icu = summary.rooms.find((room) => room.roomId === "room-1");
    expect(icu).toMatchObject({
      isHighRisk: true,
      measureCount: 8,
      domainCount: 8,
      mandatoryCount: 3,
      lacksDesign: false,
      lacksOperations: false,
      lacksVerification: false,
      lowestConfidence: "low",
      oldestVerification: "2025-06-01",
    });

    const office = summary.rooms.find((room) => room.roomId === "room-2");
    expect(office).toMatchObject({
      isHighRisk: false,
      measureCount: 1,
      lacksDesign: true,
      lacksOperations: true,
      lacksVerification: true,
      lowestConfidence: "medium",
    });

    const sourceSummary = summary.sources.find(
      (item) => item.sourceId === "src-a",
    );
    expect(sourceSummary?.measureCount).toBe(9);
    expect(sourceSummary?.verifiedOn).toBe("2026-01-10");
  });

  it("flags high-risk rooms below the minimum measure or content target", () => {
    const thinCatalog = makeCatalog("healthcare", {
      roomTemplates: [
        makeRoomTemplate({
          id: "room-thin",
          name: "Thin ICU",
          category: "critical-care",
          utilities: [],
        }),
      ],
      infectionControlMeasures: [
        measure({
          measureId: "only",
          measureKey: "only",
          scope: "category",
          scopeId: "critical-care",
          designRequirement: "Design",
          operationalRequirement: undefined,
          verification: "Verify",
        }),
      ],
    });

    const summary = summarizeInfectionControl(
      makeBuildingPlan({
        rooms: [makeRoom({ id: "room-1", templateId: "room-thin" })],
      }),
      thinCatalog,
    );

    expect(summary.highRiskRoomCount).toBe(1);
    expect(summary.highRiskRoomsBelowTarget).toBe(1);
    expect(summary.rooms[0]?.lacksOperations).toBe(true);
    expect(summary.rooms[0]?.measureCount).toBe(1);
  });

  it("reports rooms with no catalogue matches as missing IPC without crashing", () => {
    const summary = summarizeInfectionControl(
      makeBuildingPlan({ rooms: [makeRoom({ id: "r1", templateId: "none" })] }),
      makeCatalog("healthcare", { roomTemplates: [makeRoomTemplate({ id: "none" })] }),
    );

    expect(summary.coveredRoomCount).toBe(0);
    expect(summary.missingIpcRoomCount).toBe(1);
    expect(summary.rooms[0]?.measureCount).toBe(0);
    expect(summary.rooms[0]?.lowestConfidence).toBeNull();
    expect(summary.rooms[0]?.oldestVerification).toBeNull();
  });
});
