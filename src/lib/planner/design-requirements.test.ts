import { describe, expect, it } from "vitest";

import {
  getRoomAreaAssessment,
  getRoomMinimumArea,
  groupRoomDesignRequirements,
  lowestDesignConfidence,
  oldestDesignVerification,
  resolveRoomDesignRequirements,
  summarizeDesignRequirements,
  type DesignRequirementSectionGroup,
} from "@/lib/planner/design-requirements";
import type {
  BedClass,
  DesignRequirement,
  DesignRequirementScope,
  DesignRequirementSource,
} from "@/lib/types";

import {
  makeBuildingPlan,
  makeCatalog,
  makeRoom,
  makeRoomTemplate,
} from "../../../tests/factories/planner";

const source = (overrides: Partial<DesignRequirementSource> = {}): DesignRequirementSource => ({
  sourceId: "src-1",
  role: "primary",
  sourceTitle: "iHFG Room Data Sheet",
  publisher: "WHO",
  year: 2024,
  guidanceType: "guideline",
  verifiedOn: "2026-01-15",
  ...overrides,
});

function requirement(
  overrides: Partial<DesignRequirement> & {
    scope: DesignRequirementScope;
    scopeId: string;
  },
): DesignRequirement {
  return {
    requirementId: `req-${overrides.requirementKey ?? "1"}`,
    requirementKey: "hand-wash",
    vertical: "healthcare",
    roomCategory: "inpatient",
    section: "fixtures-equipment",
    title: "Hand wash basin",
    requirement: "Provide a hand wash basin.",
    level: "mandatory",
    priority: "critical",
    stage: "design",
    appliesTo: ["patient"],
    confidence: "high",
    isKey: true,
    lastVerifiedAt: "2026-01-15",
    primarySourceId: "src-1",
    sortOrder: 1,
    sources: [source()],
    ...overrides,
  };
}

const bedClasses: BedClass[] = [
  {
    id: "bed-class-icu",
    vertical: "healthcare",
    name: "ICU bed",
    shortName: "ICU",
    group: "critical-care",
    includeInBedCount: true,
    unitLabel: "bed",
    sortOrder: 1,
  },
];

describe("design requirement resolution", () => {
  const catalog = makeCatalog("healthcare", {
    designRequirements: [
      requirement({
        requirementId: "req-general",
        requirementKey: "hand-wash",
        scope: "general",
        scopeId: "general",
        priority: "priority-2",
        title: "General basin",
      }),
      requirement({
        requirementId: "req-category",
        requirementKey: "hand-wash",
        scope: "category",
        scopeId: "inpatient",
        priority: "priority-1",
        title: "Inpatient basin",
      }),
      requirement({
        requirementId: "req-room",
        requirementKey: "hand-wash",
        scope: "room",
        scopeId: "room-1",
        priority: "critical",
        title: "Room basin",
      }),
      requirement({
        requirementId: "req-other-room",
        requirementKey: "other",
        scope: "room",
        scopeId: "room-2",
        title: "Other room only",
      }),
      requirement({
        requirementId: "req-hotel",
        requirementKey: "hotel-only",
        vertical: "hospitality",
        scope: "general",
        scopeId: "general",
      }),
    ],
  });

  it("layers general, category and room rows with narrower keys winning", () => {
    const result = resolveRoomDesignRequirements(catalog, {
      id: "room-1",
      category: "inpatient",
    });

    expect(result.map((item) => item.requirementId)).toEqual(["req-room"]);
    expect(result[0]?.title).toBe("Room basin");
  });

  it("uses the category row when no room override exists and ignores other verticals", () => {
    const result = resolveRoomDesignRequirements(catalog, {
      id: "room-2",
      category: "inpatient",
    });
    expect(result.map((item) => item.requirementId)).toEqual(
      expect.arrayContaining(["req-category", "req-other-room"]),
    );
    expect(result.map((item) => item.requirementId)).not.toContain("req-room");
    expect(result.map((item) => item.requirementId)).not.toContain("req-hotel");
  });

  it("sorts requirements by priority then sort order then title", () => {
    const catalogWithMultiple = makeCatalog("healthcare", {
      designRequirements: [
        requirement({
          requirementKey: "b",
          scope: "general",
          scopeId: "general",
          priority: "priority-2",
          sortOrder: 1,
          title: "B",
        }),
        requirement({
          requirementKey: "a",
          scope: "general",
          scopeId: "general",
          priority: "critical",
          sortOrder: 2,
          title: "A",
        }),
        requirement({
          requirementKey: "c",
          scope: "general",
          scopeId: "general",
          priority: "priority-1",
          sortOrder: 1,
          title: "C",
        }),
      ],
    });

    expect(
      resolveRoomDesignRequirements(catalogWithMultiple, {
        id: "room-1",
        category: "inpatient",
      }).map((item) => item.requirementKey),
    ).toEqual(["a", "c", "b"]);
  });

  it("groups resolved requirements by section in display order", () => {
    const grouped = groupRoomDesignRequirements([
      requirement({ requirementKey: "a", scope: "general", scopeId: "general", section: "building-services" }),
      requirement({ requirementKey: "b", scope: "general", scopeId: "general", section: "fabric-finishes" }),
    ]) as DesignRequirementSectionGroup[];

    expect(grouped.map((group) => group.section)).toEqual([
      "fabric-finishes",
      "building-services",
    ]);
  });
});

describe("room minimum area rules", () => {
  it("uses a fixed room minimum when a template has no bed scaling", () => {
    const template = makeRoomTemplate({
      defaultAreaSqm: 18,
      minimumAreaSqm: 20,
      ihfgMatchType: "exact",
    });

    expect(getRoomMinimumArea(template, 1)).toEqual({
      minimumAreaSqm: 20,
      basis: "room",
      source: "ihfg",
    });
    expect(getRoomMinimumArea(template, 4).minimumAreaSqm).toBe(20);
  });

  it("falls back to the template target when no iHFG match is mapped", () => {
    const template = makeRoomTemplate({
      defaultAreaSqm: 24,
      minimumAreaSqm: 24,
      ihfgMatchType: "unmapped",
    });

    expect(getRoomMinimumArea(template, 1)).toEqual({
      minimumAreaSqm: 24,
      basis: "room",
      source: "template",
    });
  });

  it("scales a per-bed basis with the effective bed count", () => {
    const template = makeRoomTemplate({
      defaultAreaSqm: 12,
      minimumAreaSqm: 12,
      ihfgMatchType: "exact",
      minimumAreaBasis: "bed",
    });

    expect(getRoomMinimumArea(template, 4)).toEqual({
      minimumAreaSqm: 48,
      basis: "bed",
      perBedAreaSqm: 12,
      source: "ihfg",
    });
    expect(getRoomMinimumArea(template, 0).minimumAreaSqm).toBe(12);
  });

  it("applies a multi-bed rate only above one bed and above the room base", () => {
    const template = makeRoomTemplate({
      defaultAreaSqm: 40,
      minimumAreaSqm: 40,
      ihfgMatchType: "exact",
      multiBedMinimumAreaPerBedSqm: 12,
    });

    expect(getRoomMinimumArea(template, 1).minimumAreaSqm).toBe(40);
    expect(getRoomMinimumArea(template, 2).minimumAreaSqm).toBe(40);
    expect(getRoomMinimumArea(template, 4)).toEqual({
      minimumAreaSqm: 48,
      basis: "bed",
      perBedAreaSqm: 12,
      source: "local-rule",
    });
  });

  it("keeps the iHFG source when the category base is larger than the local rule", () => {
    const template = makeRoomTemplate({
      defaultAreaSqm: 40,
      minimumAreaSqm: 40,
      ihfgMatchType: "exact",
      multiBedMinimumAreaPerBedSqm: 10,
    });

    expect(getRoomMinimumArea(template, 2)).toEqual({
      minimumAreaSqm: 40,
      basis: "bed",
      perBedAreaSqm: 10,
      source: "ihfg",
    });
  });
});

describe("room area assessment", () => {
  const template = makeRoomTemplate({
    defaultAreaSqm: 40,
    minimumAreaSqm: 40,
    ihfgMatchType: "exact",
    multiBedMinimumAreaPerBedSqm: 12,
  });

  it("flags areas below the minimum with a shortfall message", () => {
    const assessment = getRoomAreaAssessment(30, template, 1, "bed");
    expect(assessment.status).toBe("below-minimum");
    expect(assessment.minimumAreaSqm).toBe(40);
    expect(assessment.recommendedAreaSqm).toBe(40);
    expect(assessment.message).toMatch(/Below the 40 m² iHFG minimum/);
  });

  it("explains the per-bed minimum for multi-bed rooms", () => {
    const assessment = getRoomAreaAssessment(44, template, 4, "bed");
    expect(assessment.status).toBe("below-minimum");
    expect(assessment.basis).toBe("bed");
    expect(assessment.minimumAreaSqm).toBe(48);
    expect(assessment.perBedAreaSqm).toBe(12);
    expect(assessment.message).toMatch(/48 m² minimum for 4 beds \(12 m² per bed\)/);
  });

  it("treats areas above the recommendation as informational only", () => {
    const assessment = getRoomAreaAssessment(60, template, 1, "bed");
    expect(assessment.status).toBe("above-recommended");
    expect(assessment.message).toMatch(/informational, not a compliance failure/);
  });

  it("passes areas within the range", () => {
    const assessment = getRoomAreaAssessment(40, template, 1, "bed");
    expect(assessment.status).toBe("within-range");
    expect(assessment.message).toBe("Meets the 40 m² target.");
  });

  it("explains an unmapped template minimum as a planning prompt", () => {
    const localTemplate = makeRoomTemplate({
      defaultAreaSqm: 25,
      minimumAreaSqm: 25,
      ihfgMatchType: "unmapped",
    });
    const assessment = getRoomAreaAssessment(20, localTemplate, 1, "bed");
    expect(assessment.status).toBe("below-minimum");
    expect(assessment.source).toBe("template");
    expect(assessment.message).toMatch(/No verified iHFG room-level minimum/);
  });
});

describe("design requirement summary", () => {
  const catalog = makeCatalog("healthcare", {
    bedClasses,
    roomTemplates: [
      makeRoomTemplate({
        id: "room-mapped",
        name: "ICU bay",
        category: "critical-care",
        defaultAreaSqm: 12,
        minimumAreaSqm: 12,
        ihfgCode: "ICU-01",
        ihfgMatchType: "exact",
        defaultBedClassId: "bed-class-icu",
        patientBeds: 1,
        minimumAreaBasis: "bed",
      }),
      makeRoomTemplate({
        id: "room-unmapped",
        name: "Store",
        category: "support-logistics",
        defaultAreaSqm: 10,
        patientBeds: 0,
      }),
    ],
    designRequirements: [
      requirement({
        requirementId: "req-mapped-1",
        requirementKey: "basin",
        scope: "category",
        scopeId: "critical-care",
        section: "fixtures-equipment",
        priority: "critical",
        sources: [
          source({ sourceId: "src-a", verifiedOn: "2026-02-01" }),
          source({ sourceId: "src-b", role: "supporting", publisher: "Other", verifiedOn: "2025-12-01" }),
        ],
      }),
      requirement({
        requirementId: "req-mapped-2",
        requirementKey: "vent",
        scope: "category",
        scopeId: "critical-care",
        section: "building-services",
        priority: "priority-1",
        sources: [
          source({ sourceId: "src-a", verifiedOn: "2025-11-15" }),
        ],
      }),
    ],
  });

  const building = makeBuildingPlan({
    rooms: [
      makeRoom({
        id: "room-1",
        templateId: "room-mapped",
        name: "ICU 1",
        areaSqm: 24,
        bedCount: 2,
      }),
      makeRoom({
        id: "room-2",
        templateId: "room-unmapped",
        name: "Store 1",
        areaSqm: 15,
      }),
      makeRoom({ id: "room-3", templateId: "deleted-template", name: "Orphan" }),
    ],
  });

  it("aggregates coverage, area status, priorities, sections and sources", () => {
    const summary = summarizeDesignRequirements(building, catalog);

    expect(summary.roomCount).toBe(3);
    expect(summary.coveredRoomCount).toBe(1);
    expect(summary.unmappedRoomCount).toBe(1);
    expect(summary.areaBelowMinimumCount).toBe(0);
    expect(summary.areaAboveRecommendedCount).toBe(1);
    expect(summary.resolvedRequirementCount).toBe(2);
    expect(summary.distinctRequirementCount).toBe(2);
    expect(summary.criticalCount).toBe(1);
    expect(summary.priority1Count).toBe(1);
    expect(summary.priority2Count).toBe(0);
    expect(summary.rooms).toHaveLength(2);

    const mapped = summary.rooms.find((room) => room.roomId === "room-1");
    expect(mapped).toMatchObject({
      isMapped: true,
      requirementCount: 2,
      bedCount: 2,
      minimumAreaSqm: 24,
      areaStatus: "within-range",
      areaSource: "ihfg",
    });

    const store = summary.rooms.find((room) => room.roomId === "room-2");
    expect(store).toMatchObject({
      isMapped: false,
      requirementCount: 0,
      areaStatus: "above-recommended",
      recommendedAreaSqm: 10,
    });

    expect(
      summary.sections.find((section) => section.section === "building-services"),
    ).toEqual({ section: "building-services", requirementCount: 1, roomCount: 1 });

    const sourceSummary = summary.sources.find((s) => s.sourceId === "src-a");
    expect(sourceSummary?.requirementCount).toBe(2);
    expect(sourceSummary?.verifiedOn).toBe("2025-11-15");
    const other = summary.sources.find((s) => s.sourceId === "src-b");
    expect(other?.requirementCount).toBe(1);
  });

  it("resolves confidence and verification helpers", () => {
    const requirements = catalog.designRequirements;
    expect(lowestDesignConfidence(requirements)).toBe("high");
    expect(
      lowestDesignConfidence([
        ...requirements,
        requirement({ requirementKey: "low", scope: "general", scopeId: "general", confidence: "low" }),
      ]),
    ).toBe("low");
    expect(lowestDesignConfidence([])).toBeNull();
    expect(oldestDesignVerification(requirements)).toBe("2026-01-15");
    expect(oldestDesignVerification([])).toBeNull();
  });
});
