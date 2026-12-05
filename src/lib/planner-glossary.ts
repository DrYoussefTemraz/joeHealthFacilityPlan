export const plannerGlossary = {
  landArea: {
    label: "Land area",
    definition:
      "The total site area available to the project, in square metres.",
  },
  allowedBuildingArea: {
    label: "Allowed building area",
    definition:
      "The building area permitted by the planning authority before any future-extension allowance.",
  },
  futureExtension: {
    label: "Future extension",
    definition:
      "Additional building area allowed by the planning authority, calculated as a percentage of the allowed building area.",
  },
  totalAllowedArea: {
    label: "Total allowed area",
    definition:
      "The allowed building area plus the future-extension allowance.",
  },
  grossFloorArea: {
    label: "Gross floor area",
    definition:
      "The whole floor area, including rooms, corridors, stairs, lifts, walls, shafts and MEP spaces.",
  },
  netRoomArea: {
    label: "Net room area",
    definition: "The sum of planned room areas only.",
  },
  unallocatedArea: {
    label: "Unallocated area",
    definition:
      "Gross floor area minus net room area. It includes corridors, stairs, lifts, walls, shafts, MEP and other non-room space.",
  },
  plannedGfa: {
    label: "Planned GFA",
    definition:
      "The sum of gross floor areas on floors that count toward the government allowance.",
  },
  totalBuiltArea: {
    label: "Total built area",
    definition:
      "The sum of gross floor areas on every floor, including parking and basements.",
  },
  gfa: {
    label: "GFA",
    definition:
      "Gross floor area. Only floors marked as counting toward GFA are included in the allowance check.",
  },
  remainingGfa: {
    label: "Remaining GFA",
    definition:
      "The part of the total allowed area that is not yet used by planned GFA.",
  },
  nonRoomAllowance: {
    label: "Non-room allowance",
    definition:
      "The share of a floor's gross area used for non-room space such as corridors, stairs, walls, shafts and MEP.",
  },
  nonRoomBreakdown: {
    label: "Non-room area breakdown",
    definition:
      "A per-floor list of non-room space types and their percentage of the floor's gross area.",
  },
  actualNonRoom: {
    label: "Actual non-room area",
    definition:
      "Gross floor area minus net room area. It is the space not occupied by planned rooms.",
  },
  suggestedGross: {
    label: "Suggested gross area",
    definition:
      "Gross floor area estimated from net room area and the non-room breakdown: net ÷ (1 − non-room %).",
  },
  floorType: {
    label: "Floor type",
    definition:
      "Parking, basement, ground or upper floor. The type is independent of the floor level.",
  },
  floorLevel: {
    label: "Floor level",
    definition:
      "The vertical position of the floor. Basements use negative levels, ground is 0, and upper floors use positive levels.",
  },
  countsTowardGfa: {
    label: "Counts toward GFA",
    definition:
      "When enabled, this floor's gross area counts against the government-allowed building area.",
  },
  parkingSpaces: {
    label: "Parking spaces",
    definition: "The optional number of parking spaces on a parking floor.",
  },
  efficiency: {
    label: "Efficiency",
    definition:
      "Net room area divided by gross floor area. The remainder is non-room space.",
  },
} as const;

export type PlannerGlossaryKey = keyof typeof plannerGlossary;
