import type { PlannerCatalog } from "@/lib/types";

/**
 * Authored seed input for bed-aware room area rules. The values are copied into
 * `RoomTemplate` columns so the admin can edit them; this map is only the
 * default a fresh seed writes for a room template that has no saved rule.
 *
 * `basis: "bed"` means the mapped `minimumAreaSqm` is per bed (the iHFG
 * neonatal bays are briefed for one baby). `perBedSqm` is a local planning rule
 * that applies when a placed room holds more than one bed and raises the
 * minimum above the room-level base.
 */
export interface BedAreaRule {
  basis: "room" | "bed";
  perBedSqm?: number;
  source: string;
  confidence: "high" | "medium" | "low";
}

export const BED_AREA_RULES: Record<string, BedAreaRule> = {
  "med-surg-double-room": {
    basis: "room",
    perBedSqm: 15,
    source: "Local inpatient planning rule (15 m² per bed above the two-bed brief)",
    confidence: "medium",
  },
  "icu-bay": {
    basis: "room",
    perBedSqm: 12,
    source: "Local critical-care planning rule (12 m² per bed)",
    confidence: "medium",
  },
  "icu-multi-bay": {
    basis: "room",
    perBedSqm: 12,
    source: "Local critical-care planning rule (12 m² per bed)",
    confidence: "medium",
  },
  "ccu-bay": {
    basis: "room",
    perBedSqm: 12,
    source: "Local critical-care planning rule (12 m² per bed)",
    confidence: "medium",
  },
  "trauma-icu-bay": {
    basis: "room",
    perBedSqm: 12,
    source: "Local critical-care planning rule (12 m² per bed)",
    confidence: "medium",
  },
  "burn-unit-room": {
    basis: "room",
    perBedSqm: 12,
    source: "Local critical-care planning rule (12 m² per bed)",
    confidence: "medium",
  },
  "picu-room": {
    basis: "room",
    perBedSqm: 12,
    source: "Local paediatric critical-care planning rule (12 m² per bed)",
    confidence: "medium",
  },
  "high-dependency-unit": {
    basis: "room",
    perBedSqm: 9,
    source: "Local high-dependency planning rule (9 m² per bed)",
    confidence: "medium",
  },
  "step-down-room": {
    basis: "room",
    perBedSqm: 9,
    source: "Local high-dependency planning rule (9 m² per bed)",
    confidence: "medium",
  },
  "nicu-bay": {
    basis: "room",
    perBedSqm: 9,
    source: "Local neonatal critical-care planning rule (9 m² per infant)",
    confidence: "medium",
  },
  "isolation-icu-room": {
    basis: "room",
    source: "Single-patient isolation ICU brief; confirm any multi-bed variation locally",
    confidence: "medium",
  },
  "well-baby-nursery": {
    basis: "bed",
    source: "iHFG NBGC-I — Neonatal Bay, General Care (briefed for one baby)",
    confidence: "medium",
  },
};

/**
 * Fail the seed if an authored rule cannot be applied. Every hospital template
 * with more than one default bed needs a rule so a multi-bed bay never falls
 * back silently to a single-bay minimum.
 */
export function assertValidBedAreaRules(
  catalog: PlannerCatalog,
  rules: Record<string, BedAreaRule>,
): void {
  const roomById = new Map(
    catalog.roomTemplates.map((room) => [room.id, room]),
  );

  if (catalog.vertical !== "healthcare") {
    if (Object.keys(rules).length > 0) {
      throw new Error(
        "Bed area rules are healthcare-only but rules were authored for the hospitality catalog",
      );
    }
    return;
  }

  for (const [roomId, rule] of Object.entries(rules)) {
    const room = roomById.get(roomId);
    if (!room) {
      throw new Error(
        `Bed area rule references unknown room template "${roomId}"`,
      );
    }
    if (room.patientBeds <= 0) {
      throw new Error(
        `Bed area rule on "${roomId}" needs a room template with at least one bed`,
      );
    }
    if (rule.basis !== "room" && rule.basis !== "bed") {
      throw new Error(`Bed area rule on "${roomId}" has invalid basis`);
    }
    if (rule.perBedSqm !== undefined) {
      if (
        !Number.isInteger(rule.perBedSqm) ||
        rule.perBedSqm <= 0 ||
        rule.perBedSqm > 500
      ) {
        throw new Error(
          `Bed area rule on "${roomId}" has an invalid per-bed minimum`,
        );
      }
    }
    if (rule.basis === "bed" && rule.perBedSqm !== undefined) {
      throw new Error(
        `Bed area rule on "${roomId}" cannot set both a per-bed basis and a multi-bed rate`,
      );
    }
    if (!rule.source.trim()) {
      throw new Error(`Bed area rule on "${roomId}" needs a source`);
    }
    if (
      rule.confidence !== "high" &&
      rule.confidence !== "medium" &&
      rule.confidence !== "low"
    ) {
      throw new Error(`Bed area rule on "${roomId}" has invalid confidence`);
    }
  }

  for (const room of catalog.roomTemplates) {
    if (room.patientBeds <= 1) {
      continue;
    }
    const rule = rules[room.id];
    if (!rule) {
      throw new Error(
        `Room "${room.id}" has ${room.patientBeds} beds but no bed area rule`,
      );
    }
    if (rule.basis === "room" && rule.perBedSqm === undefined) {
      throw new Error(
        `Room "${room.id}" has ${room.patientBeds} beds but its bed area rule does not scale`,
      );
    }
  }
}
