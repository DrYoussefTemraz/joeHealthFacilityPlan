import type {
  BuildingPlan,
  InfectionControlConfidence,
  InfectionControlDomain,
  InfectionControlMeasure,
  InfectionControlRequirement,
  InfectionControlRoomSummary,
  InfectionControlSource,
  InfectionControlSummary,
  PlannerCatalog,
  RoomCategory,
  RoomTemplate,
} from "../types";

/** Presentation order for the thirteen IPC domains. */
export const INFECTION_CONTROL_DOMAIN_ORDER: InfectionControlDomain[] = [
  "hand-hygiene",
  "ppe",
  "isolation-precautions",
  "environmental-cleaning",
  "surfaces-furnishings",
  "ventilation-air",
  "water-safety",
  "waste-sharps",
  "traffic-flow-zoning",
  "sterilization-reprocessing",
  "construction-renovation",
  "outbreak-preparedness",
  "staff-training-signage",
];

export const INFECTION_CONTROL_REQUIREMENT_ORDER: InfectionControlRequirement[] =
  ["mandatory", "recommended", "conditional"];

/** Best confidence first; the lowest confidence is the highest rank. */
export const INFECTION_CONTROL_CONFIDENCE_ORDER: InfectionControlConfidence[] =
  ["high", "medium", "low"];

const CONFIDENCE_RANK: Record<InfectionControlConfidence, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

/**
 * Rooms where a lapse in IPC design or operation can cause rapid, widespread
 * transmission. High-risk categories are always included; outside them, rooms
 * with negative-pressure or HEPA-filtration design features are treated as
 * high risk too.
 */
export const INFECTION_CONTROL_HIGH_RISK_CATEGORIES: RoomCategory[] = [
  "critical-care",
  "surgical-procedural",
  "emergency-trauma",
];

/**
 * Rooms that need room-specific IPC overrides even when their category has a
 * baseline. These are clinical or reprocessing areas where a lapse can cause
 * rapid transmission or exposure: labour and delivery, dialysis, apheresis,
 * hazardous-drug infusion, microbiology, autopsy/mortuary and sterile
 * processing.
 */
export const INFECTION_CONTROL_HIGH_RISK_ROOM_IDS = new Set([
  "ldr-room",
  "dialysis-bay",
  "infusion-chemo-bay",
  "apheresis-room",
  "microbiology-lab",
  "autopsy-suite",
  "cssd-decontamination",
  "cssd-assembly",
  "sterilizer-room",
  "scope-reprocessing",
]);

/**
 * Procedure-support rooms that inherit a high-risk category but do not hold
 * patients long enough to need the high-risk override target. They keep any
 * existing overrides; this only removes the summary flag. Revisit if local
 * policy treats them as high-risk.
 */
export const INFECTION_CONTROL_NOT_HIGH_RISK_ROOM_IDS = new Set([
  "cast-room",
  "anesthesia-workroom",
  "phase-2-recovery",
]);

export const INFECTION_CONTROL_MIN_MEASURES = 6;
export const INFECTION_CONTROL_MIN_DOMAINS = 4;
export const INFECTION_CONTROL_HIGH_RISK_MIN_MEASURES = 8;
export const INFECTION_CONTROL_CATEGORY_MIN_MEASURES = 6;
export const INFECTION_CONTROL_CATEGORY_MAX_MEASURES = 10;
export const INFECTION_CONTROL_HIGH_RISK_MAX_OVERRIDES = 8;
export const INFECTION_CONTROL_OTHER_MAX_OVERRIDES = 3;

export interface InfectionControlDomainGroup {
  domain: InfectionControlDomain;
  measures: InfectionControlMeasure[];
}

export function isHighRiskRoom(
  room: Pick<RoomTemplate, "id" | "category" | "utilities">,
): boolean {
  if (INFECTION_CONTROL_NOT_HIGH_RISK_ROOM_IDS.has(room.id)) {
    return false;
  }

  return (
    INFECTION_CONTROL_HIGH_RISK_ROOM_IDS.has(room.id) ||
    INFECTION_CONTROL_HIGH_RISK_CATEGORIES.includes(room.category) ||
    room.utilities.includes("negative-pressure") ||
    room.utilities.includes("hepa-filtration")
  );
}

function compareMeasures(
  a: InfectionControlMeasure,
  b: InfectionControlMeasure,
): number {
  return (
    INFECTION_CONTROL_DOMAIN_ORDER.indexOf(a.domain) -
      INFECTION_CONTROL_DOMAIN_ORDER.indexOf(b.domain) ||
    INFECTION_CONTROL_REQUIREMENT_ORDER.indexOf(a.requirement) -
      INFECTION_CONTROL_REQUIREMENT_ORDER.indexOf(b.requirement) ||
    a.title.localeCompare(b.title)
  );
}

/**
 * Resolve the IPC measures for one room. Category rows form the baseline;
 * room rows replace the baseline row with the same `measureKey` so a room can
 * tighten a generic requirement without duplicating it.
 */
export function resolveRoomInfectionControl(
  catalog: PlannerCatalog,
  room: Pick<RoomTemplate, "id" | "category" | "utilities">,
): InfectionControlMeasure[] {
  const byKey = new Map<string, InfectionControlMeasure>();

  for (const measure of catalog.infectionControlMeasures) {
    if (measure.vertical !== catalog.vertical) {
      continue;
    }
    if (measure.scope === "category" && measure.scopeId === room.category) {
      byKey.set(measure.measureKey, measure);
    }
  }

  for (const measure of catalog.infectionControlMeasures) {
    if (measure.vertical !== catalog.vertical) {
      continue;
    }
    if (measure.scope === "room" && measure.scopeId === room.id) {
      byKey.set(measure.measureKey, measure);
    }
  }

  return Array.from(byKey.values()).sort(compareMeasures);
}

export function groupRoomInfectionControl(
  measures: InfectionControlMeasure[],
): InfectionControlDomainGroup[] {
  return INFECTION_CONTROL_DOMAIN_ORDER.map((domain) => ({
    domain,
    measures: measures.filter((measure) => measure.domain === domain),
  })).filter((group) => group.measures.length > 0);
}

type SourceAccumulator = Omit<
  InfectionControlSource,
  "role" | "sectionOrQuote" | "verificationNote"
> & {
  measureIds: Set<string>;
};

function accumulateSource(
  sources: Map<string, SourceAccumulator>,
  source: InfectionControlSource,
  measureId: string,
) {
  const existing = sources.get(source.sourceId);
  if (existing) {
    existing.measureIds.add(measureId);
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
    measureIds: new Set([measureId]),
  });
}

function roomLacks(
  measures: InfectionControlMeasure[],
  field: "designRequirement" | "operationalRequirement" | "verification",
): boolean {
  return !measures.some((measure) => Boolean(measure[field]?.trim()));
}

/**
 * Aggregate the resolved IPC measures for every placed room. Missing rooms are
 * reported rather than hidden so an empty or stale catalogue is visible in the
 * summary tab.
 */
export function summarizeInfectionControl(
  building: BuildingPlan,
  catalog: PlannerCatalog,
): InfectionControlSummary {
  const templates = new Map(
    catalog.roomTemplates.map((room) => [room.id, room]),
  );
  const requirements = new Map(
    INFECTION_CONTROL_REQUIREMENT_ORDER.map((requirement) => [
      requirement,
      { requirement, measureCount: 0 },
    ]),
  );
  const confidences = new Map(
    INFECTION_CONTROL_CONFIDENCE_ORDER.map((confidence) => [
      confidence,
      { confidence, measureCount: 0 },
    ]),
  );
  const domains = new Map(
    INFECTION_CONTROL_DOMAIN_ORDER.map((domain) => [
      domain,
      {
        domain,
        measureCount: 0,
        roomIds: new Set<string>(),
      },
    ]),
  );
  const sources = new Map<string, SourceAccumulator>();
  const distinctMeasures = new Set<string>();
  const rooms: InfectionControlRoomSummary[] = [];
  const missingIpcRooms: InfectionControlSummary["missingIpcRooms"] = [];
  let coveredRoomCount = 0;
  let highRiskRoomCount = 0;
  let highRiskRoomsBelowTarget = 0;
  let resolvedMeasureCount = 0;

  for (const room of building.rooms) {
    const template = templates.get(room.templateId);
    if (!template) {
      // A saved plan can outlive a deleted template. Surface it instead of
      // silently counting it as covered.
      missingIpcRooms.push({
        roomId: room.id,
        roomName: room.name,
        templateId: room.templateId,
      });
      continue;
    }

    const measures = resolveRoomInfectionControl(catalog, template);
    const highRisk = isHighRiskRoom(template);
    const domainSet = new Set(measures.map((measure) => measure.domain));
    const lacksDesign = roomLacks(measures, "designRequirement");
    const lacksOperations = roomLacks(measures, "operationalRequirement");
    const lacksVerification = roomLacks(measures, "verification");
    const lowestConfidence = measures.reduce<InfectionControlConfidence | null>(
      (lowest, measure) =>
        lowest === null ||
        CONFIDENCE_RANK[measure.confidence] > CONFIDENCE_RANK[lowest]
          ? measure.confidence
          : lowest,
      null,
    );
    const oldestVerification = measures.reduce<string | null>(
      (oldest, measure) =>
        oldest === null || measure.lastVerifiedAt < oldest
          ? measure.lastVerifiedAt
          : oldest,
      null,
    );

    rooms.push({
      roomId: room.id,
      roomName: room.name,
      templateId: template.id,
      category: template.category,
      isHighRisk: highRisk,
      measureCount: measures.length,
      domainCount: domainSet.size,
      mandatoryCount: measures.filter(
        (measure) => measure.requirement === "mandatory",
      ).length,
      lacksDesign,
      lacksOperations,
      lacksVerification,
      lowestConfidence,
      oldestVerification,
    });

    if (measures.length === 0) {
      missingIpcRooms.push({
        roomId: room.id,
        roomName: room.name,
        templateId: template.id,
      });
    } else {
      coveredRoomCount += 1;
    }

    if (highRisk) {
      highRiskRoomCount += 1;
      if (
        measures.length < INFECTION_CONTROL_HIGH_RISK_MIN_MEASURES ||
        lacksDesign ||
        lacksOperations ||
        lacksVerification
      ) {
        highRiskRoomsBelowTarget += 1;
      }
    }

    for (const measure of measures) {
      resolvedMeasureCount += 1;
      distinctMeasures.add(measure.measureId);

      const requirement = requirements.get(measure.requirement);
      if (requirement) {
        requirement.measureCount += 1;
      }

      const confidence = confidences.get(measure.confidence);
      if (confidence) {
        confidence.measureCount += 1;
      }

      const domain = domains.get(measure.domain);
      if (domain) {
        domain.measureCount += 1;
        domain.roomIds.add(room.id);
      }

      for (const source of measure.sources) {
        accumulateSource(sources, source, measure.measureId);
      }
    }
  }

  return {
    roomCount: building.rooms.length,
    coveredRoomCount,
    missingIpcRoomCount: missingIpcRooms.length,
    highRiskRoomCount,
    highRiskRoomsBelowTarget,
    resolvedMeasureCount,
    distinctMeasureCount: distinctMeasures.size,
    domainCount: Array.from(domains.values()).filter(
      (domain) => domain.measureCount > 0,
    ).length,
    requirements: INFECTION_CONTROL_REQUIREMENT_ORDER.map(
      (requirement) => requirements.get(requirement)!,
    ),
    confidences: INFECTION_CONTROL_CONFIDENCE_ORDER.map(
      (confidence) => confidences.get(confidence)!,
    ),
    domains: INFECTION_CONTROL_DOMAIN_ORDER.map((domain) => {
      const value = domains.get(domain)!;
      return {
        domain: value.domain,
        measureCount: value.measureCount,
        roomCount: value.roomIds.size,
      };
    }),
    rooms,
    missingIpcRooms,
    sources: Array.from(sources.values())
      .map((source) => ({
        sourceId: source.sourceId,
        sourceTitle: source.sourceTitle,
        publisher: source.publisher,
        year: source.year,
        url: source.url,
        region: source.region,
        guidanceType: source.guidanceType,
        verifiedOn: source.verifiedOn,
        measureCount: source.measureIds.size,
      }))
      .sort(
        (a, b) =>
          b.measureCount - a.measureCount ||
          a.publisher.localeCompare(b.publisher) ||
          a.sourceTitle.localeCompare(b.sourceTitle),
      ),
  };
}
