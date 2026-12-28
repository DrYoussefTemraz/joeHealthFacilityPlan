import type {
  BuildingPlan,
  EgyCodeAreaAssessment,
  EgyCodeRoomSpec,
  EgyCodeRoomSummary,
  EgyCodeSummary,
  PlannerCatalog,
  RoomTemplate,
} from "../types";
import { getRoomBedCount } from "./beds";

/** Citation shown beside every GAHAR-EgyCode room specification. */
export const EGY_CODE_SOURCE = {
  sourceId: "gahar-egycode-general-hospitals-2e",
  sourceTitle:
    "Egyptian design standards for hospitals and health facilities — Part 1: General Hospitals (2nd edition)",
  publisher:
    "GAHAR — General Authority for Healthcare Accreditation and Regulation (Egypt)",
  edition: "2nd edition",
  basis:
    "Scanned code PDF; printed page numbers are used (PDF page = printed page + 10).",
  verifiedOn: "2026-12-28",
} as const;

/**
 * Return the GAHAR-EgyCode specification row mapped to a room template. Only
 * the 135 existing hospital templates have rows; the 96 code-proposed new
 * rooms stay in the reference catalogue until they are modelled as templates.
 */
export function resolveRoomEgyCodeSpec(
  catalog: Pick<PlannerCatalog, "egyCodeRoomSpecs">,
  template: Pick<RoomTemplate, "id">,
): EgyCodeRoomSpec | undefined {
  return catalog.egyCodeRoomSpecs.find(
    (spec) =>
      spec.kind === "app-room" && spec.roomTemplateId === template.id,
  );
}

type AreaSpec = Pick<
  EgyCodeRoomSpec,
  | "matchType"
  | "codeMinAreaSqm"
  | "areaBasis"
  | "areaBasisType"
  | "areaRateSqm"
  | "areaFloorSqm"
  | "singleRoomMinAreaSqm"
  | "doubleRoomMinAreaSqm"
>;

function cleanNumber(value: number | undefined): number | undefined {
  return value !== undefined && Number.isFinite(value) ? value : undefined;
}

/**
 * Resolve the GAHAR-EgyCode minimum for the placed bed count. Fixed-room
 * minima stay fixed; per-bed rates scale with the effective bed count and
 * respect any single-room, two-bed or floor minimum stated by the code.
 * Condition-based bases ("other") are shown as a reference without an
 * automatic compliance verdict. This is intentionally separate from the
 * planner's iHFG area-of-record.
 */
export function getEgyCodeMinimumArea(
  spec: AreaSpec | undefined,
  bedCount: number,
): { minimumAreaSqm?: number; statedMinimumAreaSqm?: number } {
  if (!spec) {
    return {};
  }
  const stated = cleanNumber(spec.codeMinAreaSqm);
  if (spec.areaBasisType === "none" || (stated === undefined && spec.areaBasisType !== "bed")) {
    return {};
  }
  const beds = Number.isFinite(bedCount)
    ? Math.max(0, Math.floor(bedCount))
    : 0;

  if (spec.areaBasisType === "room") {
    let minimum = stated;
    if (beds >= 2 && spec.doubleRoomMinAreaSqm !== undefined) {
      minimum = Math.max(minimum ?? 0, spec.doubleRoomMinAreaSqm);
    }
    return {
      minimumAreaSqm: minimum,
      statedMinimumAreaSqm: stated,
    };
  }

  if (spec.areaBasisType === "bed") {
    const rate = cleanNumber(spec.areaRateSqm) ?? stated;
    if (rate === undefined) {
      return { statedMinimumAreaSqm: stated };
    }
    const units = Math.max(beds, 1);
    let minimum = rate * units;
    const floor = cleanNumber(spec.areaFloorSqm);
    if (floor !== undefined) {
      minimum = Math.max(minimum, floor);
    }
    if (beds <= 1) {
      const single = cleanNumber(spec.singleRoomMinAreaSqm);
      if (single !== undefined) {
        minimum = Math.max(minimum, single);
      }
    } else {
      const double = cleanNumber(spec.doubleRoomMinAreaSqm);
      if (double !== undefined) {
        minimum = Math.max(minimum, double);
      }
    }
    return {
      minimumAreaSqm: minimum,
      statedMinimumAreaSqm: stated,
    };
  }

  return {
    minimumAreaSqm: stated,
    statedMinimumAreaSqm: stated,
  };
}

/** Compare a placed room area with the GAHAR-EgyCode room minimum. */
export function getRoomEgyCodeAreaAssessment(
  areaSqm: number,
  spec: AreaSpec | undefined,
  bedCount: number,
): EgyCodeAreaAssessment {
  const beds = Number.isFinite(bedCount)
    ? Math.max(0, Math.floor(bedCount))
    : 0;
  const basisType = spec?.areaBasisType ?? "none";
  const basisText = spec?.areaBasis ?? undefined;
  const statedMinimumAreaSqm = cleanNumber(spec?.codeMinAreaSqm);

  if (!spec || spec.matchType === "not-found") {
    return {
      status: "not-specified",
      areaSqm,
      statedMinimumAreaSqm,
      basisType,
      basisText,
      bedCount: beds,
      message: spec
        ? "GAHAR-EgyCode has no room-level clause located for this room; no Egyptian minimum area is stated."
        : "No GAHAR-EgyCode room specification is mapped to this room.",
    };
  }

  if (basisType === "none" || (statedMinimumAreaSqm === undefined && basisType !== "bed")) {
    return {
      status: "not-specified",
      areaSqm,
      basisType,
      basisText,
      bedCount: beds,
      message:
        "The GAHAR-EgyCode row states no minimum room area for this room.",
    };
  }

  const { minimumAreaSqm } = getEgyCodeMinimumArea(spec, beds);
  if (minimumAreaSqm === undefined) {
    return {
      status: "not-specified",
      areaSqm,
      statedMinimumAreaSqm,
      basisType,
      basisText,
      bedCount: beds,
      message:
        "The GAHAR-EgyCode row does not state a numeric minimum that can be compared with this room.",
    };
  }

  if (basisType === "other") {
    return {
      status: "reference",
      areaSqm,
      minimumAreaSqm,
      statedMinimumAreaSqm,
      basisType,
      basisText,
      bedCount: beds,
      message: `GAHAR-EgyCode gives ${minimumAreaSqm} m² as a reference minimum; its basis depends on a unit the planner does not model${
        basisText ? ` (${basisText})` : ""
      }. Review the code clause rather than treating this as an automatic check.`,
    };
  }

  if (areaSqm + 0.001 < minimumAreaSqm) {
    const shortfall = (minimumAreaSqm - areaSqm).toFixed(1);
    return {
      status: "below-minimum",
      areaSqm,
      minimumAreaSqm,
      statedMinimumAreaSqm,
      basisType,
      basisText,
      bedCount: beds,
      message: `Below the ${minimumAreaSqm} m² GAHAR-EgyCode minimum. Add ${shortfall} m² or confirm a documented local variation.`,
    };
  }

  return {
    status: "meets-minimum",
    areaSqm,
    minimumAreaSqm,
    statedMinimumAreaSqm,
    basisType,
    basisText,
    bedCount: beds,
    message: `Meets the ${minimumAreaSqm} m² GAHAR-EgyCode minimum.${
      basisType === "room" && beds >= 2 && spec.doubleRoomMinAreaSqm !== undefined
        ? " The shared-room minimum applies."
        : ""
    }`,
  };
}

/**
 * Aggregate GAHAR-EgyCode coverage for the building, keeping the iHFG area
 * assessment untouched. Unknown templates are skipped like the iHFG summary.
 */
export function summarizeEgyCode(
  building: BuildingPlan,
  catalog: PlannerCatalog,
): EgyCodeSummary {
  const templates = new Map(
    catalog.roomTemplates.map((template) => [template.id, template]),
  );
  const specsByRoom = new Map<string, EgyCodeRoomSpec>();
  for (const spec of catalog.egyCodeRoomSpecs) {
    if (spec.kind === "app-room" && spec.roomTemplateId) {
      specsByRoom.set(spec.roomTemplateId, spec);
    }
  }

  const rooms: EgyCodeRoomSummary[] = [];
  let mappedRoomCount = 0;
  let directCount = 0;
  let partialCount = 0;
  let notFoundCount = 0;
  let missingSpecCount = 0;
  let belowMinimumCount = 0;
  let referenceOnlyCount = 0;

  for (const room of building.rooms) {
    const template = templates.get(room.templateId);
    if (!template) {
      continue;
    }
    const spec = specsByRoom.get(template.id);
    const bedCount = getRoomBedCount(room, template);
    const area = getRoomEgyCodeAreaAssessment(room.areaSqm, spec, bedCount);

    if (!spec) {
      missingSpecCount += 1;
    } else {
      mappedRoomCount += 1;
      if (spec.matchType === "direct") {
        directCount += 1;
      } else if (spec.matchType === "partial") {
        partialCount += 1;
      } else if (spec.matchType === "not-found") {
        notFoundCount += 1;
      }
    }
    if (area.status === "below-minimum") {
      belowMinimumCount += 1;
    }
    if (area.status === "reference") {
      referenceOnlyCount += 1;
    }

    rooms.push({
      roomId: room.id,
      roomName: room.name,
      templateId: template.id,
      category: template.category,
      specId: spec?.id,
      nameEn: spec?.nameEn,
      nameAr: spec?.nameAr,
      matchType: spec?.matchType,
      area,
      codeMinSideM: spec?.codeMinSideM,
      codeClause: spec?.codeClause,
      codePage: spec?.codePage,
      reviewNote: spec?.reviewNote,
    });
  }

  const newRoomSpecs = catalog.egyCodeRoomSpecs
    .filter((spec) => spec.kind === "new-room")
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder || a.nameEn.localeCompare(b.nameEn),
    );

  return {
    roomCount: building.rooms.length,
    mappedRoomCount,
    directCount,
    partialCount,
    notFoundCount,
    missingSpecCount,
    belowMinimumCount,
    referenceOnlyCount,
    newRoomCount: newRoomSpecs.length,
    generalRuleCount: catalog.egyCodeGeneralRules.length,
    finishCount: catalog.egyCodeFinishes.length,
    rooms,
    newRoomSpecs,
    generalRules: catalog.egyCodeGeneralRules,
    finishes: catalog.egyCodeFinishes,
  };
}
