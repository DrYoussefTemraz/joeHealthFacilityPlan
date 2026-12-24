import type { PlannerVertical } from "../types";

/**
 * Vertical capability flags. Components read these instead of branching on
 * the vertical name so a new vertical only has to declare what it supports.
 */
export interface PlannerVerticalFeatures {
  /** Patient / guest beds with bed classes. */
  beds: boolean;
  /** Bed class catalogue and bed-classification summary. */
  bedClasses: boolean;
  /** Healthcare clinical service catalogue. */
  services: boolean;
  /** iHFG room design requirements. */
  designRequirements: boolean;
  /** Infection prevention and control measures. */
  infectionControl: boolean;
  /** Student seats as the capacity figure. */
  studentSeats: boolean;
  /** University field / programme lab coverage. */
  universityPrograms: boolean;
  /** Bulk and cylinder oxygen storage rooms. */
  oxygenStorage: boolean;
}

export const PLANNER_VERTICAL_FEATURES: Record<
  PlannerVertical,
  PlannerVerticalFeatures
> = {
  healthcare: {
    beds: true,
    bedClasses: true,
    services: true,
    designRequirements: true,
    infectionControl: true,
    studentSeats: false,
    universityPrograms: false,
    oxygenStorage: true,
  },
  hospitality: {
    beds: true,
    bedClasses: true,
    services: false,
    designRequirements: false,
    infectionControl: false,
    studentSeats: false,
    universityPrograms: false,
    oxygenStorage: false,
  },
  universities: {
    beds: false,
    bedClasses: false,
    services: false,
    designRequirements: false,
    infectionControl: false,
    studentSeats: true,
    universityPrograms: true,
    oxygenStorage: false,
  },
};

export function getVerticalFeatures(
  vertical: PlannerVertical,
): PlannerVerticalFeatures {
  return PLANNER_VERTICAL_FEATURES[vertical];
}
