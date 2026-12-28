import { describe, expect, it } from "vitest";

import {
  getEgyCodeMinimumArea,
  getRoomEgyCodeAreaAssessment,
  resolveRoomEgyCodeSpec,
  summarizeEgyCode,
} from "@/lib/planner/egycode";
import type { EgyCodeRoomSpec } from "@/lib/types";

import {
  makeBuildingPlan,
  makeCatalog,
  makeRoom,
  makeRoomTemplate,
} from "../../../tests/factories/planner";

function spec(
  overrides: Partial<EgyCodeRoomSpec> = {},
): EgyCodeRoomSpec {
  return {
    id: "med-surg-patient-room",
    roomTemplateId: "med-surg-patient-room",
    kind: "app-room",
    category: "inpatient",
    nameEn: "Med surg patient room",
    nameAr: "غرفة مريض فردية",
    matchType: "direct",
    codeMinAreaSqm: 10,
    areaBasis: "per room",
    areaBasisType: "room",
    sortOrder: 0,
    ...overrides,
  };
}

describe("GAHAR-EgyCode reference helpers", () => {
  it("resolves only app-room rows by room template id", () => {
    const catalog = makeCatalog("healthcare", {
      egyCodeRoomSpecs: [
        spec(),
        spec({
          id: "NEW-001",
          roomTemplateId: undefined,
          kind: "new-room",
          matchType: "new",
        }),
      ],
    });

    expect(resolveRoomEgyCodeSpec(catalog, { id: "med-surg-patient-room" })?.id)
      .toBe("med-surg-patient-room");
    expect(resolveRoomEgyCodeSpec(catalog, { id: "unknown" })).toBeUndefined();
  });

  it("compares a fixed room minimum", () => {
    const assessment = getRoomEgyCodeAreaAssessment(9, spec(), 1);

    expect(assessment.status).toBe("below-minimum");
    expect(assessment.minimumAreaSqm).toBe(10);
    expect(assessment.message).toContain("Add 1.0 m²");
    expect(getRoomEgyCodeAreaAssessment(12, spec(), 1).status).toBe(
      "meets-minimum",
    );
  });

  it("scales a per-bed basis with the effective bed count", () => {
    const shared = spec({
      id: "med-surg-double-room",
      roomTemplateId: "med-surg-double-room",
      codeMinAreaSqm: 8,
      areaBasisType: "bed",
      areaBasis: "per bed, shared room",
      areaRateSqm: 8,
    });

    expect(getEgyCodeMinimumArea(shared, 2).minimumAreaSqm).toBe(16);
    expect(getEgyCodeMinimumArea(shared, 0).minimumAreaSqm).toBe(8);
    expect(getRoomEgyCodeAreaAssessment(15, shared, 2).status).toBe(
      "below-minimum",
    );
    expect(getRoomEgyCodeAreaAssessment(16, shared, 2).status).toBe(
      "meets-minimum",
    );
  });

  it("applies single-room and floor minimums for per-bed bases", () => {
    const nicu = spec({
      id: "nicu-bay",
      roomTemplateId: "nicu-bay",
      codeMinAreaSqm: 9,
      areaBasisType: "bed",
      areaBasis: "per incubator in shared space; single room ≥10 m²",
      areaRateSqm: 9,
      singleRoomMinAreaSqm: 10,
    });
    expect(getEgyCodeMinimumArea(nicu, 1).minimumAreaSqm).toBe(10);
    expect(getEgyCodeMinimumArea(nicu, 3).minimumAreaSqm).toBe(27);

    const examBay = spec({
      id: "ed-exam-bay",
      roomTemplateId: "ed-exam-bay",
      codeMinAreaSqm: 9,
      areaBasisType: "bed",
      areaBasis: "7.5 m² per examination bed, minimum 9 m²",
      areaRateSqm: 7.5,
      areaFloorSqm: 9,
    });
    expect(getEgyCodeMinimumArea(examBay, 1).minimumAreaSqm).toBe(9);
    expect(getEgyCodeMinimumArea(examBay, 2).minimumAreaSqm).toBe(15);
    expect(examBay.codeMinAreaSqm).toBe(9);
  });

  it("applies a shared-room minimum to fixed room bases", () => {
    const postpartum = spec({
      id: "postpartum-room",
      roomTemplateId: "postpartum-room",
      codeMinAreaSqm: 12,
      areaBasisType: "room",
      areaBasis: "single; double ≥18 m²",
      doubleRoomMinAreaSqm: 18,
    });
    expect(getEgyCodeMinimumArea(postpartum, 1).minimumAreaSqm).toBe(12);
    expect(getEgyCodeMinimumArea(postpartum, 2).minimumAreaSqm).toBe(18);
  });

  it("keeps contextual bases as reference only", () => {
    const lab = spec({
      id: "phlebotomy-room",
      roomTemplateId: "phlebotomy-room",
      codeMinAreaSqm: 4,
      areaBasisType: "other",
      areaBasis: "per sampling point",
    });
    const assessment = getRoomEgyCodeAreaAssessment(2, lab, 0);

    expect(assessment.status).toBe("reference");
    expect(assessment.minimumAreaSqm).toBe(4);
    expect(assessment.message).toContain("per sampling point");
  });

  it("reports not-found and missing rows without inventing a minimum", () => {
    const notFound = spec({
      id: "bariatric-patient-room",
      roomTemplateId: "bariatric-patient-room",
      matchType: "not-found",
      codeMinAreaSqm: undefined,
      areaBasis: undefined,
      areaBasisType: "none",
    });
    expect(getRoomEgyCodeAreaAssessment(20, notFound, 1).status).toBe(
      "not-specified",
    );
    expect(getRoomEgyCodeAreaAssessment(20, undefined, 1).status).toBe(
      "not-specified",
    );
  });

  it("summarizes resolved rooms, new rooms and counts", () => {
    const catalog = makeCatalog("healthcare", {
      roomTemplates: [
        makeRoomTemplate({ id: "med-surg-patient-room", category: "inpatient" }),
        makeRoomTemplate({ id: "bariatric-patient-room", category: "inpatient" }),
      ],
      egyCodeRoomSpecs: [
        spec(),
        spec({
          id: "bariatric-patient-room",
          roomTemplateId: "bariatric-patient-room",
          matchType: "not-found",
          codeMinAreaSqm: undefined,
          areaBasis: undefined,
          areaBasisType: "none",
        }),
        spec({
          id: "NEW-001",
          roomTemplateId: undefined,
          kind: "new-room",
          category: "inpatient",
          nameEn: "Isolation anteroom",
          matchType: "new",
          codeMinAreaSqm: undefined,
          areaBasis: undefined,
          areaBasisType: "none",
          sortOrder: 1,
        }),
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
      rooms: [
        makeRoom({
          id: "room-1",
          templateId: "med-surg-patient-room",
          areaSqm: 9,
        }),
        makeRoom({
          id: "room-2",
          templateId: "bariatric-patient-room",
          areaSqm: 20,
        }),
      ],
    });

    const summary = summarizeEgyCode(building, catalog);

    expect(summary.roomCount).toBe(2);
    expect(summary.mappedRoomCount).toBe(2);
    expect(summary.directCount).toBe(1);
    expect(summary.notFoundCount).toBe(1);
    expect(summary.belowMinimumCount).toBe(1);
    expect(summary.newRoomCount).toBe(1);
    expect(summary.generalRuleCount).toBe(1);
    expect(summary.finishCount).toBe(1);
    expect(summary.rooms[0].area.status).toBe("below-minimum");
    expect(summary.rooms[1].area.status).toBe("not-specified");
  });
});
