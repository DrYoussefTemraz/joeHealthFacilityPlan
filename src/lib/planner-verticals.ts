import type { PlannerVertical } from "./types";

export const PLANNER_VERTICAL_ORDER: PlannerVertical[] = [
  "healthcare",
  "hospitality",
  "universities",
];

export interface PlannerStep {
  title: string;
  description: string;
}

export interface PlannerActionPlanContent {
  eyebrow: string;
  title: string;
  intro: string;
  hint: string;
  printSubtitle: string;
}

export interface PlannerThemeContent {
  /** Short label shown inside the planner switcher. */
  switcherLabel: string;
  /** Brand accent used in exported PDF reports; mirrors the UI palette. */
  pdfAccent: string;
}

export interface PlannerVerticalContent {
  vertical: PlannerVertical;
  href: string;
  label: string;
  eyebrow: string;
  title: string;
  description: string;
  steps: PlannerStep[];
  defaultBuildingName: string;
  storageKey: string;
  disclaimer: string;
  /** Preliminary-estimate wording shown beside the IPC measures. */
  infectionControlDisclaimer: string;
  /** Wording shown beside the iHFG room design requirements. */
  designRequirementDisclaimer: string;
  /** Wording shown beside the GAHAR-EgyCode room reference. */
  egyCodeDisclaimer: string;
  theme: PlannerThemeContent;
  actionPlan: PlannerActionPlanContent;
}

/**
 * Page copy and client-state keys for each planner vertical. Keeping these in
 * one place stops the hospital and hotel planners from sharing a saved building
 * in localStorage or drifting apart in wording.
 */
export const plannerVerticals: Record<
  PlannerVertical,
  PlannerVerticalContent
> = {
  healthcare: {
    vertical: "healthcare",
    href: "/planner/hospitals",
    label: "Hospital planner",
    eyebrow: "Hospital planning",
    title: "Build a virtual hospital",
    description:
      "Add rooms floor by floor, equip each one with the devices, equipment and furniture it needs, and assign the clinical and support services delivered there. The building, totals, service schedule and bill of materials update as you go.",
    steps: [
      {
        title: "Add rooms",
        description:
          "Pick a hospital room type from the dropdown on any floor, from ICU bays and operating rooms to labs, pharmacies and plant rooms.",
      },
      {
        title: "Equip and staff every room",
        description:
          "Choose from five equipment groups, then set a service department profile and add compatible services with their unit, duration and EGP charge.",
      },
      {
        title: "Review the plan",
        description:
          "See patient beds, floor area, utility requirements, estimated asset cost, priced service charges and an aggregated service schedule.",
      },
    ],
    defaultBuildingName: "New virtual hospital",
    storageKey: "joehealthplan.virtual-building.v1",
    disclaimer:
      "Illustrative catalog with preliminary cost estimates — not for procurement or clinical guidance.",
    infectionControlDisclaimer:
      "Preliminary planning prompts only, not clinical, commissioning or regulatory approval. Each measure shows its confidence and last-verified date; confirm it against current national guidance and the facility's local infection-control policy before design or procurement.",
    designRequirementDisclaimer:
      "iHFG-derived planning prompts, not a room data sheet, design approval or procurement specification. Critical means the source provision is Mandatory; Priority 1 and 2 map to Recommended and Optional. Confirm every line against the project Schedule of Accommodation, the current iHFG edition and local authority requirements.",
    egyCodeDisclaimer:
      "GAHAR-EgyCode reference extracted from the Egyptian design standards for hospitals and health facilities, Part 1: General Hospitals (2nd edition). It sits beside the iHFG requirements as a second planning reference; the iHFG area status stays the planner's area of record. Confirm every clause against the current code, the project Schedule of Accommodation and local authority requirements.",
    theme: {
      switcherLabel: "Hospitals",
      pdfAccent: "#0f6b65",
    },
    actionPlan: {
      eyebrow: "Customer deliverable",
      title: "Plan of action",
      intro:
        "Draft the sequence you want to hand over. Add shapes, write each step, and draw arrows between them. Suggested steps come from the current plan, but the wording and order are yours.",
      hint: "This flowchart is your own summary of the plan. It is not procurement, cost, sequencing or clinical guidance.",
      printSubtitle: "JoeHealthPlan · hospital planning tool · preliminary plan of action",
    },
  },
  hospitality: {
    vertical: "hospitality",
    href: "/planner/hotels",
    label: "Hotel planner",
    eyebrow: "Hospitality planning",
    title: "Build a virtual hotel",
    description:
      "Add guest rooms and back-of-house spaces floor by floor, then equip each one with the devices, equipment, guest furniture, public furniture and machines it needs. The property, totals and bill of materials update as you go.",
    steps: [
      {
        title: "Add rooms",
        description:
          "Pick a hotel space from the dropdown on any floor, from guest rooms and suites to kitchens, meeting rooms, laundry and plant rooms.",
      },
      {
        title: "Equip every room",
        description:
          "Choose from five item groups — devices, equipment, guest furniture, public furniture and machines — filtered to what fits that space.",
      },
      {
        title: "Review the plan",
        description:
          "See guest beds, floor area, utility requirements, estimated FF&E cost and an aggregated bill of materials as the property grows.",
      },
    ],
    defaultBuildingName: "New virtual hotel",
    storageKey: "joehealthplan.virtual-hotel.v1",
    disclaimer:
      "Illustrative catalog with preliminary cost estimates — not for procurement or design guidance.",
    infectionControlDisclaimer:
      "Infection prevention and control measures are not modelled for the hotel planner.",
    designRequirementDisclaimer:
      "iHFG room design requirements are not modelled for the hotel planner.",
    egyCodeDisclaimer:
      "GAHAR-EgyCode room specifications are not modelled for the hotel planner.",
    theme: {
      switcherLabel: "Hotels",
      pdfAccent: "#8a4a2b",
    },
    actionPlan: {
      eyebrow: "Customer deliverable",
      title: "Plan of action",
      intro:
        "Draft the sequence you want to hand over. Add shapes, write each step, and draw arrows between them. Suggested steps come from the current plan, but the wording and order are yours.",
      hint: "This flowchart is your own summary of the plan. It is not procurement, cost, sequencing or design guidance.",
      printSubtitle: "JoeHealthPlan · hotel planning tool · preliminary plan of action",
    },
  },
  universities: {
    vertical: "universities",
    href: "/planner/universities",
    label: "University planner",
    eyebrow: "Campus planning",
    title: "Build a virtual university",
    description:
      "Add teaching halls, classrooms, libraries, student services and medical, computing and business labs floor by floor. Equip each space, tick the programmes you offer to check lab coverage, and track student seats, bathrooms, accessibility and estimated asset cost as the campus grows.",
    steps: [
      {
        title: "Add rooms",
        description:
          "Pick a university space from the dropdown on any floor, from lecture theatres and classrooms to skills labs, computing labs, business labs, libraries, offices and plant rooms.",
      },
      {
        title: "Equip and staff every room",
        description:
          "Choose from five item groups — devices, equipment, teaching furniture, campus furniture and machines — filtered to what fits that space, then confirm its staffing department.",
      },
      {
        title: "Review the plan",
        description:
          "Tick your fields and programmes to see lab coverage and missing spaces, then review student seats, bathrooms, accessibility, floor area, utility requirements and estimated asset cost.",
      },
    ],
    defaultBuildingName: "New virtual university",
    storageKey: "joehealthplan.virtual-university.v1",
    disclaimer:
      "Illustrative catalog with preliminary cost estimates — not for procurement, accreditation or design guidance.",
    infectionControlDisclaimer:
      "Infection prevention and control measures are not modelled for the university planner.",
    designRequirementDisclaimer:
      "iHFG room design requirements are not modelled for the university planner.",
    egyCodeDisclaimer:
      "GAHAR-EgyCode room specifications are not modelled for the university planner.",
    theme: {
      switcherLabel: "Universities",
      pdfAccent: "#4338ca",
    },
    actionPlan: {
      eyebrow: "Customer deliverable",
      title: "Plan of action",
      intro:
        "Draft the sequence you want to hand over. Add shapes, write each step, and draw arrows between them. Suggested steps come from the current plan, but the wording and order are yours.",
      hint: "This flowchart is your own summary of the plan. It is not procurement, cost, sequencing or design guidance.",
      printSubtitle: "JoeHealthPlan · university planning tool · preliminary plan of action",
    },
  },
};
