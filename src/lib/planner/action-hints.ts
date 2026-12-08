import type { BuildingPlan, PlannerCatalog } from "../types";

import { calculateSiteSummary } from "./site";

/**
 * Suggested starting steps for the plan-of-action flowchart. These are short,
 * plan-derived hints — not costs or promises — and the planner decides which
 * ones to insert and how to word them.
 */
export interface ActionHint {
  id: string;
  title: string;
  detail: string;
}

export function deriveActionHints(
  building: BuildingPlan,
  catalog: PlannerCatalog,
): ActionHint[] {
  const hints: ActionHint[] = [];
  const site = calculateSiteSummary(building);

  if (!site.isConfigured) {
    hints.push({
      id: "hint-site-limits",
      title: "Set site limits",
      detail:
        "Record the land area, footprint and the government-allowed building area.",
    });
  }

  const unsetFloor = building.floors.find(
    (floor) => floor.grossAreaSqm <= 0,
  );
  if (unsetFloor) {
    hints.push({
      id: `hint-layout-${unsetFloor.id}`,
      title: `Set the layout area for ${unsetFloor.name}`,
      detail:
        "Enter the gross floor area so the capacity summary and remaining area are accurate.",
    });
  }

  if (building.rooms.length === 0) {
    hints.push({
      id: "hint-first-rooms",
      title: "Add the first rooms",
      detail:
        "Place rooms on each floor so the plan has a programme to price and review.",
    });
  } else {
    const unequipped = building.rooms.filter(
      (room) => room.assets.length === 0,
    );
    if (unequipped.length > 0) {
      hints.push({
        id: "hint-equip-rooms",
        title: `Equip ${unequipped.length} ${
          unequipped.length === 1 ? "room" : "rooms"
        }`,
        detail:
          "Open each room and add devices, equipment and furniture from its compatible picker.",
      });
    }
  }

  if (
    catalog.vertical === "healthcare" &&
    building.rooms.length > 0 &&
    building.rooms.every((room) => (room.services ?? []).length === 0)
  ) {
    hints.push({
      id: "hint-services",
      title: "Assign room services",
      detail:
        "Add at least one clinical or support service so the service schedule has content.",
    });
  }

  if (site.isOverFootprint) {
    hints.push({
      id: "hint-footprint",
      title: "Review floors over the footprint",
      detail: `${site.floorsOverFootprintCount} ${
        site.floorsOverFootprintCount === 1 ? "floor exceeds" : "floors exceed"
      } the allowed footprint for the site.`,
    });
  }

  if (site.isOverBuildingArea) {
    hints.push({
      id: "hint-building-area",
      title: "Check the building area limit",
      detail:
        "The total floor area is above the allowed building area plus extension allowance.",
    });
  }

  if (building.rooms.length > 0) {
    hints.push({
      id: "hint-review",
      title: "Review the bill of materials",
      detail:
        "Confirm quantities, setup priorities and the preliminary cost estimate before sharing.",
    });
  }

  return hints;
}
