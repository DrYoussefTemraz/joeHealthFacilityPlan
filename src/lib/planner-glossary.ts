export const plannerGlossary = {
  landArea: {
    label: "Land area",
    definition:
      "The total site area available to the project, in square metres. Parking and basement floors may use up to this area without reducing the government building allowance.",
  },
  footprintPercent: {
    label: "Foot Print %",
    definition:
      "The maximum building Foot Print allowed by the planning authority, as a percentage of the land area.",
  },
  footprintArea: {
    label: "Foot Print area",
    definition:
      "Land area multiplied by the Foot Print percentage. Ground and upper floor layouts are checked against this area. Parking and basement floors may use the full land area instead and are not deducted from the government allowance.",
  },
  allowedFloorCount: {
    label: "Allowed ground + upper floors",
    definition:
      "The number of ground and upper floors permitted by the planning authority. The government total building area is calculated as the Foot Print area multiplied by this count. Parking and basement floors are not included.",
  },
  governmentTotalBuildingArea: {
    label: "Government total building area",
    definition:
      "The permitted building area, calculated as the Foot Print area multiplied by the allowed number of ground and upper floors. Parking and basement floor areas do not reduce this allowance.",
  },
  futureExtension: {
    label: "Future extension",
    definition:
      "Additional building area allowed by the planning authority, calculated as a percentage of one floor's Foot Print area.",
  },
  totalAllowedBuildingArea: {
    label: "Total allowed building area",
    definition:
      "The government total building area plus the future-extension allowance.",
  },
  floorLayoutArea: {
    label: "Floor layout area",
    definition:
      "The whole floor area, including rooms, corridors, stairs, lifts, walls, shafts and MEP spaces. Ground and upper floors are checked against the Foot Print area; parking and basement floors are checked against the land area.",
  },
  netRoomArea: {
    label: "Net room area",
    definition: "The sum of planned room areas only.",
  },
  unallocatedArea: {
    label: "Unallocated area",
    definition:
      "Floor layout area minus net room area. It includes corridors, stairs, lifts, walls, shafts, MEP and other non-room space.",
  },
  totalBuildingArea: {
    label: "Total building area",
    definition:
      "The sum of every floor's layout area, including parking and basements, plus the external oxygen compound area. Only ground and upper floor area is counted against the allowed building area.",
  },
  deductibleBuildingArea: {
    label: "Counted building area",
    definition:
      "Ground and upper floor layout area. This is the only area deducted from the government building allowance.",
  },
  excludedBuildingArea: {
    label: "Parking and basement area",
    definition:
      "Parking and basement floor layout area. It is not deducted from the government building allowance, and each such floor may use the full land area.",
  },
  remainingBuildingArea: {
    label: "Remaining building area",
    definition:
      "The part of the total allowed building area that is not yet used by ground and upper floor area.",
  },
  nonRoomAllowance: {
    label: "Non-room allowance",
    definition:
      "The share of a floor's layout area used for non-room space such as corridors, stairs, walls, shafts and MEP.",
  },
  nonRoomBreakdown: {
    label: "Non-room area breakdown",
    definition:
      "A per-floor list of non-room space types entered in square metres. Each line's percentage of the floor's layout area is calculated automatically.",
  },
  actualNonRoom: {
    label: "Actual non-room area",
    definition:
      "Floor layout area minus net room area. It is the space not occupied by planned rooms.",
  },
  suggestedFloorLayoutArea: {
    label: "Suggested floor layout area",
    definition:
      "Net room area plus the total non-room area entered for the floor.",
  },
  floorType: {
    label: "Floor type",
    definition:
      "Parking, basement, ground or upper floor. The type is independent of the floor level. Parking floors accept no rooms; basement floors are limited to support, administrative and plant room categories (or the hotel equivalents). Parking and basement floors are excluded from the government building allowance.",
  },
  floorLevel: {
    label: "Floor level",
    definition:
      "The vertical position of the floor. Basements use negative levels, ground is 0, and upper floors use positive levels.",
  },
  parkingSpaces: {
    label: "Parking spaces",
    definition: "The optional number of parking spaces on a parking floor.",
  },
  efficiency: {
    label: "Efficiency",
    definition:
      "Net room area divided by floor layout area. The remainder is non-room space.",
  },
  setupPriority: {
    label: "Setup priority",
    definition:
      "The order in which a room's items should be ready, from P1 Critical to P4 Future. The category priority sets the default; an item priority overrides it.",
  },
  oxygenStoragePlacement: {
    label: "Oxygen storage placement",
    definition:
      "Medical gas cylinders and tanks under 5,000 L are allowed on ground or basement floors. A fixed 5,000 L tank is ground-floor only. A tank above 5,000 L must be in the external oxygen compound on the land area.",
  },
  externalOxygenCompound: {
    label: "External oxygen compound",
    definition:
      "A fenced land-side compound for a bulk liquid oxygen tank above 5,000 L. Its area is included in total building area but is not deducted from the government building allowance. The tank and alarm assets are included in the bill of materials.",
  },
} as const;

export const infectionControlGlossary = {
  infectionControl: {
    label: "Infection prevention and control (IPC)",
    definition:
      "The planning controls that reduce the risk of infection transmission in a room or building. The planner lists design, operational and verification prompts; it is not a clinical policy.",
  },
  infectionControlMeasure: {
    label: "IPC measure",
    definition:
      "One infection-control requirement assigned to a room type, such as a hand-hygiene station or a negative-pressure room. Each measure carries a requirement level, confidence and cited sources.",
  },
  infectionControlRequirement: {
    label: "Mandatory, recommended and conditional",
    definition:
      "Mandatory means expected for the room type. Recommended means good practice. Conditional means it applies only when the stated condition is present. Local policy can make a measure mandatory even when the planner labels it differently.",
  },
  infectionControlConfidence: {
    label: "IPC confidence",
    definition:
      "How directly the cited guidance supports the measure. High means a specific recommendation; medium means indirect or partial support; low means an expert planning prompt that needs local review.",
  },
  infectionControlLifecycleStage: {
    label: "IPC lifecycle stage",
    definition:
      "When the measure should be addressed: design, construction, commissioning, operations or all stages.",
  },
  infectionControlPrecautionType: {
    label: "Precaution type",
    definition:
      "The transmission-based precaution the measure supports: standard, contact, droplet, airborne, protective or as indicated. It is a planning label, not a patient-specific order.",
  },
  infectionControlAppliesTo: {
    label: "IPC applies to",
    definition:
      "Who or what the measure is intended to protect or control: patients, staff, visitors, the environment or equipment.",
  },
  infectionControlQuantityBasis: {
    label: "IPC quantity basis",
    definition:
      "The unit used for a planning quantity, such as per room, per bed, per staff station or per 10 m². It is not a procurement quantity.",
  },
  infectionControlSourceRole: {
    label: "Primary and supporting sources",
    definition:
      "Primary sources directly support the measure. Supporting sources add context or corroboration. Both are shown with their publisher, year, guidance type, region and check date.",
  },
  infectionControlHighRiskRoom: {
    label: "High-risk room",
    definition:
      "A room category flagged for additional infection-control controls, such as critical care, emergency, operating or isolation rooms. The flag comes from the room type, not a patient diagnosis.",
  },
  infectionControlDomain: {
    label: "IPC domain",
    definition:
      "A grouping of related infection-control measures, such as hand hygiene, ventilation or environmental cleaning. Domains help scan a long measure list.",
  },
} as const;

export const designRequirementGlossary = {
  ihfgDesignRequirement: {
    label: "iHFG room design requirement",
    definition:
      "A planning provision taken from the International Health Facility Guidelines for a room type. It is not a project Room Data Sheet until it is confirmed against the Schedule of Accommodation and local requirements.",
  },
  designRequirementLevel: {
    label: "Mandatory, recommended and optional",
    definition:
      "The level printed by the source. Mandatory provisions are expected, Recommended provisions are good practice, and Optional provisions are discretionary. The planner keeps the source wording visible on every row.",
  },
  designRequirementPriority: {
    label: "Critical, Priority 1 and Priority 2",
    definition:
      "The planner's mapping of the source level: Mandatory becomes Critical, Recommended becomes Priority 1, and Optional becomes Priority 2. The mapping does not change the underlying source.",
  },
  designRequirementSection: {
    label: "Room data sheet sections",
    definition:
      "The five groups used by the planner: room primary information, fabric and finishes, fittings and furniture, fixtures and equipment, and building services.",
  },
  designRequirementConfidence: {
    label: "iHFG confidence",
    definition:
      "How directly the linked Room Data Sheet or general iHFG rule supports the row. It is not a structural, clinical or code-compliance rating.",
  },
  designRequirementSource: {
    label: "iHFG source",
    definition:
      "The published Room Data Sheet or Part B page used for the requirement, shown with publisher, year, section, citation-check date and a direct link where available.",
  },
  ihfgRoomMapping: {
    label: "iHFG room mapping",
    definition:
      "The published Room Data Sheet matched to this planner room type. Exact and nearest mappings use the RDS minimum area; unmapped rooms use general requirements and the template area target.",
  },
  netRoomAreaBriefed: {
    label: "Net room area briefed",
    definition:
      "The minimum net internal room area printed on the iHFG Room Data Sheet, in square metres. It excludes walls and circulation outside the room.",
  },
  designAreaStatus: {
    label: "Area status",
    definition:
      "Below minimum is a warning against the mapped iHFG minimum or, for an unmapped room, the template target. Within range meets the minimum and does not exceed the template target. Above typical is informational only, not a compliance failure.",
  },
} as const;

export const plannerGlossaryGroups = [
  { id: "planning", label: "Planning terms", entries: plannerGlossary },
  {
    id: "infection-control",
    label: "Infection control terms",
    entries: infectionControlGlossary,
  },
  {
    id: "design-requirements",
    label: "Design requirement terms",
    entries: designRequirementGlossary,
  },
] as const;

export type PlannerGlossaryKey = keyof typeof plannerGlossary;
export type InfectionControlGlossaryKey = keyof typeof infectionControlGlossary;
export type DesignRequirementGlossaryKey =
  keyof typeof designRequirementGlossary;
