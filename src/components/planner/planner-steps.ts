import type { PlannerVertical } from "@/lib/types";

export type PlannerStepId =
  | "site"
  | "floors"
  | "rooms"
  | "staffing"
  | "fitout"
  | "review";

export type PlannerStepDefinition = {
  id: PlannerStepId;
  /** Short label used in the step rail. */
  label: string;
  /** Mobile step selector label. */
  shortLabel: string;
  description: string;
};

export type PlannerStepStatus = {
  complete: boolean;
  /** Remaining checks expressed as steps, never as errors or issues. */
  remainingCount: number;
};

export const PLANNER_STEPS: PlannerStepDefinition[] = [
  {
    id: "site",
    label: "Site & limits",
    shortLabel: "Site",
    description:
      "Set the land area, Foot Print and the government-permitted floor count.",
  },
  {
    id: "floors",
    label: "Floors & layout",
    shortLabel: "Floors",
    description:
      "Define the floor stack, layout areas, floor types, non-room areas and parking.",
  },
  {
    id: "rooms",
    label: "Rooms & beds",
    shortLabel: "Rooms",
    description:
      "Add rooms floor by floor, then set each room’s area, bed count and bed class.",
  },
  {
    id: "staffing",
    label: "Staffing & HR",
    shortLabel: "Staffing",
    description:
      "Review the departments selected by your rooms, include departments without rooms and set staffing levels.",
  },
  {
    id: "fitout",
    label: "Fit-out",
    shortLabel: "Fit-out",
    description:
      "Equip the selected room, add services and check its utilities.",
  },
  {
    id: "review",
    label: "Review & outputs",
    shortLabel: "Review",
    description:
      "Check capacity, costs, services and staffing, then review the bill of materials and action plan.",
  },
];

export function getPlannerSteps(
  vertical: PlannerVertical,
): PlannerStepDefinition[] {
  if (vertical !== "universities") {
    return PLANNER_STEPS;
  }

  return PLANNER_STEPS.map((step) => {
    if (step.id === "rooms") {
      return {
        ...step,
        label: "Rooms & seats",
        description:
          "Add rooms floor by floor, then set each room’s area, student seats, bathroom and accessibility.",
      };
    }
    if (step.id === "fitout") {
      return {
        ...step,
        description:
          "Equip the selected room and check its utilities.",
      };
    }
    if (step.id === "review") {
      return {
        ...step,
        description:
          "Check student seats, programme coverage, bathrooms, accessibility, costs and staffing, then review the bill of materials and action plan.",
      };
    }
    return step;
  });
}

export function getPlannerStepIndex(step: PlannerStepId): number {
  return PLANNER_STEPS.findIndex((candidate) => candidate.id === step);
}

export function formatRemainingSteps(count: number): string {
  return `${count} ${count === 1 ? "step" : "steps"} to complete`;
}

export function describeStepStatus(status: PlannerStepStatus): string {
  if (status.remainingCount > 0) {
    return formatRemainingSteps(status.remainingCount);
  }

  return status.complete ? "Complete" : "To do";
}
