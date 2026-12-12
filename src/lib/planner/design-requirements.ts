import type {
  BuildingPlan,
  DesignRequirement,
  DesignRequirementConfidence,
  DesignRequirementPriority,
  DesignRequirementSection,
  DesignRequirementSource,
  DesignRequirementSourceSummary,
  DesignRequirementSummary,
  PlannerCatalog,
  RoomAreaAssessment,
  RoomAreaStatus,
  RoomTemplate,
} from "../types";

/** Presentation order for the five iHFG RDS groups. */
export const DESIGN_SECTION_ORDER: DesignRequirementSection[] = [
  "room-primary-information",
  "fabric-finishes",
  "furniture-fittings",
  "fixtures-equipment",
  "building-services",
];

/** Critical first, then Priority 1, then Priority 2. */
export const DESIGN_PRIORITY_ORDER: DesignRequirementPriority[] = [
  "critical",
  "priority-1",
  "priority-2",
];

export const DESIGN_CONFIDENCE_ORDER: DesignRequirementConfidence[] = [
  "high",
  "medium",
  "low",
];

const CONFIDENCE_RANK: Record<DesignRequirementConfidence, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export interface DesignRequirementSectionGroup {
  section: DesignRequirementSection;
  requirements: DesignRequirement[];
}

function compareRequirements(
  a: DesignRequirement,
  b: DesignRequirement,
): number {
  return (
    DESIGN_PRIORITY_ORDER.indexOf(a.priority) -
      DESIGN_PRIORITY_ORDER.indexOf(b.priority) ||
    a.sortOrder - b.sortOrder ||
    a.title.localeCompare(b.title)
  );
}

/**
 * Resolve the design requirements for one room. General rows apply to every
 * hospital room, category rows broaden the baseline, and room rows replace any
 * broader row with the same `requirementKey`.
 */
export function resolveRoomDesignRequirements(
  catalog: PlannerCatalog,
  room: Pick<RoomTemplate, "id" | "category">,
): DesignRequirement[] {
  const byKey = new Map<string, DesignRequirement>();

  for (const requirement of catalog.designRequirements) {
    if (requirement.vertical !== catalog.vertical) {
      continue;
    }
    if (requirement.scope === "general") {
      byKey.set(requirement.requirementKey, requirement);
    }
  }

  for (const requirement of catalog.designRequirements) {
    if (requirement.vertical !== catalog.vertical) {
      continue;
    }
    if (
      requirement.scope === "category" &&
      requirement.scopeId === room.category
    ) {
      byKey.set(requirement.requirementKey, requirement);
    }
  }

  for (const requirement of catalog.designRequirements) {
    if (requirement.vertical !== catalog.vertical) {
      continue;
    }
    if (requirement.scope === "room" && requirement.scopeId === room.id) {
      byKey.set(requirement.requirementKey, requirement);
    }
  }

  return Array.from(byKey.values()).sort(compareRequirements);
}

export function groupRoomDesignRequirements(
  requirements: DesignRequirement[],
): DesignRequirementSectionGroup[] {
  return DESIGN_SECTION_ORDER.map((section) => ({
    section,
    requirements: requirements.filter(
      (requirement) => requirement.section === section,
    ),
  })).filter((group) => group.requirements.length > 0);
}

/**
 * Compare the placed room area with the matched iHFG minimum and the template's
 * recommended area. Areas above the recommendation are informational only.
 */
export function getRoomAreaAssessment(
  areaSqm: number,
  template: Pick<
    RoomTemplate,
    "defaultAreaSqm" | "minimumAreaSqm" | "ihfgMatchType"
  >,
): RoomAreaAssessment {
  const recommendedAreaSqm = template.defaultAreaSqm;
  const minimumAreaSqm = template.minimumAreaSqm ?? recommendedAreaSqm;
  const source: RoomAreaAssessment["source"] =
    template.minimumAreaSqm !== undefined &&
    template.ihfgMatchType !== undefined &&
    template.ihfgMatchType !== "unmapped"
      ? "ihfg"
      : "template";

  let status: RoomAreaStatus;
  let message: string;

  if (areaSqm < minimumAreaSqm) {
    status = "below-minimum";
    message =
      source === "ihfg"
        ? `Below the ${minimumAreaSqm} m² iHFG minimum. Add ${(
            minimumAreaSqm - areaSqm
          ).toFixed(1)} m² or confirm a local variation.`
        : `Below the ${minimumAreaSqm} m² template target. No verified iHFG room-level minimum is mapped; treat this as a planning prompt.`;
  } else if (areaSqm > recommendedAreaSqm) {
    status = "above-recommended";
    message = `Above the ${recommendedAreaSqm} m² template target by ${(
      areaSqm - recommendedAreaSqm
    ).toFixed(1)} m². This is informational, not a compliance failure.`;
  } else {
    status = "within-range";
    message =
      minimumAreaSqm === recommendedAreaSqm
        ? `Meets the ${minimumAreaSqm} m² target.`
        : `Meets the ${minimumAreaSqm} m² minimum and sits within the ${recommendedAreaSqm} m² template target.`;
  }

  return {
    status,
    areaSqm,
    minimumAreaSqm,
    recommendedAreaSqm,
    source,
    message,
  };
}

type SourceAccumulator = Omit<
  DesignRequirementSource,
  "role" | "sectionOrQuote" | "verificationNote"
> & {
  requirementIds: Set<string>;
};

function accumulateSource(
  sources: Map<string, SourceAccumulator>,
  source: DesignRequirementSource,
  requirementId: string,
) {
  const existing = sources.get(source.sourceId);
  if (existing) {
    existing.requirementIds.add(requirementId);
    if (source.verifiedOn < existing.verifiedOn) {
      existing.verifiedOn = source.verifiedOn;
    }
    return;
  }

  sources.set(source.sourceId, {
    sourceId: source.sourceId,
    sourceTitle: source.sourceTitle,
    publisher: source.publisher,
    year: source.year,
    url: source.url,
    region: source.region,
    guidanceType: source.guidanceType,
    verifiedOn: source.verifiedOn,
    requirementIds: new Set([requirementId]),
  });
}

/**
 * Aggregate the resolved design requirements for every placed room. Missing
 * templates are skipped rather than hidden from the room count.
 */
export function summarizeDesignRequirements(
  building: BuildingPlan,
  catalog: PlannerCatalog,
): DesignRequirementSummary {
  const templates = new Map(
    catalog.roomTemplates.map((room) => [room.id, room]),
  );
  const sections = new Map(
    DESIGN_SECTION_ORDER.map((section) => [
      section,
      {
        section,
        requirementCount: 0,
        roomIds: new Set<string>(),
      },
    ]),
  );
  const sources = new Map<string, SourceAccumulator>();
  const distinctRequirements = new Set<string>();
  const rooms: DesignRequirementSummary["rooms"] = [];
  let coveredRoomCount = 0;
  let unmappedRoomCount = 0;
  let areaBelowMinimumCount = 0;
  let areaAboveRecommendedCount = 0;
  let resolvedRequirementCount = 0;
  let criticalCount = 0;
  let priority1Count = 0;
  let priority2Count = 0;

  for (const room of building.rooms) {
    const template = templates.get(room.templateId);
    if (!template) {
      continue;
    }

    const requirements = resolveRoomDesignRequirements(catalog, template);
    const area = getRoomAreaAssessment(room.areaSqm, template);
    const isMapped =
      template.ihfgMatchType !== undefined &&
      template.ihfgMatchType !== "unmapped" &&
      Boolean(template.ihfgCode);

    rooms.push({
      roomId: room.id,
      roomName: room.name,
      templateId: template.id,
      category: template.category,
      requirementCount: requirements.length,
      criticalCount: requirements.filter(
        (requirement) => requirement.priority === "critical",
      ).length,
      priority1Count: requirements.filter(
        (requirement) => requirement.priority === "priority-1",
      ).length,
      priority2Count: requirements.filter(
        (requirement) => requirement.priority === "priority-2",
      ).length,
      areaSqm: area.areaSqm,
      minimumAreaSqm: area.minimumAreaSqm,
      recommendedAreaSqm: area.recommendedAreaSqm,
      areaStatus: area.status,
      areaSource: area.source,
      ihfgCode: template.ihfgCode,
      isMapped,
    });

    if (requirements.length > 0) {
      coveredRoomCount += 1;
    }
    if (!isMapped) {
      unmappedRoomCount += 1;
    }
    if (area.status === "below-minimum") {
      areaBelowMinimumCount += 1;
    }
    if (area.status === "above-recommended") {
      areaAboveRecommendedCount += 1;
    }

    for (const requirement of requirements) {
      resolvedRequirementCount += 1;
      distinctRequirements.add(requirement.requirementId);

      if (requirement.priority === "critical") {
        criticalCount += 1;
      } else if (requirement.priority === "priority-1") {
        priority1Count += 1;
      } else {
        priority2Count += 1;
      }

      const section = sections.get(requirement.section);
      if (section) {
        section.requirementCount += 1;
        section.roomIds.add(room.id);
      }

      for (const source of requirement.sources) {
        accumulateSource(sources, source, requirement.requirementId);
      }
    }
  }

  return {
    roomCount: building.rooms.length,
    coveredRoomCount,
    unmappedRoomCount,
    areaBelowMinimumCount,
    areaAboveRecommendedCount,
    resolvedRequirementCount,
    distinctRequirementCount: distinctRequirements.size,
    criticalCount,
    priority1Count,
    priority2Count,
    sections: DESIGN_SECTION_ORDER.map((section) => {
      const value = sections.get(section)!;
      return {
        section: value.section,
        requirementCount: value.requirementCount,
        roomCount: value.roomIds.size,
      };
    }),
    rooms,
    sources: Array.from(sources.values())
      .map(
        (source): DesignRequirementSourceSummary => ({
          sourceId: source.sourceId,
          sourceTitle: source.sourceTitle,
          publisher: source.publisher,
          year: source.year,
          url: source.url,
          region: source.region,
          guidanceType: source.guidanceType,
          verifiedOn: source.verifiedOn,
          requirementCount: source.requirementIds.size,
        }),
      )
      .sort(
        (a, b) =>
          b.requirementCount - a.requirementCount ||
          a.publisher.localeCompare(b.publisher) ||
          a.sourceTitle.localeCompare(b.sourceTitle),
      ),
  };
}

export function lowestDesignConfidence(
  requirements: DesignRequirement[],
): DesignRequirementConfidence | null {
  return requirements.reduce<DesignRequirementConfidence | null>(
    (lowest, requirement) =>
      lowest === null ||
      CONFIDENCE_RANK[requirement.confidence] > CONFIDENCE_RANK[lowest]
        ? requirement.confidence
        : lowest,
    null,
  );
}

export function oldestDesignVerification(
  requirements: DesignRequirement[],
): string | null {
  return requirements.reduce<string | null>(
    (oldest, requirement) =>
      oldest === null || requirement.lastVerifiedAt < oldest
        ? requirement.lastVerifiedAt
        : oldest,
    null,
  );
}
