"use server";

import { isPlannerVertical } from "@/lib/planner-plans";
import {
  saveOwnedPlan,
  type SavePlannerPlanInput,
} from "@/lib/planner-plan-service";
import { requireRouteAccess } from "@/lib/routes/access";
import { getPlannerActionRouteId } from "@/lib/routes/registry";
import type { PlannerPlanSaveResult } from "@/lib/types";

function invalid(message: string): PlannerPlanSaveResult {
  return { ok: false, reason: "error", message };
}

/**
 * Guards the save/complete Server Action with the same vertical-scoped action
 * route the UI uses. No access context is supplied yet, so the guard is a
 * pass-through today; role policy wires in here without changing route ids.
 */
function guardPlannerAction(
  input: SavePlannerPlanInput | null | undefined,
  action: "save" | "complete",
): void {
  if (input && typeof input === "object" && isPlannerVertical(input.vertical)) {
    requireRouteAccess(getPlannerActionRouteId(input.vertical, action));
  }
}

/** Debounced draft save called by the planner client for this browser's plan. */
export async function savePlannerPlanAction(
  input: SavePlannerPlanInput,
): Promise<PlannerPlanSaveResult> {
  if (!input || typeof input !== "object") {
    return invalid("The plan data is missing.");
  }

  guardPlannerAction(input, "save");
  return saveOwnedPlan(input);
}

/** Save the latest building and mark the plan completed in one request. */
export async function completePlannerPlanAction(
  input: SavePlannerPlanInput,
): Promise<PlannerPlanSaveResult> {
  if (!input || typeof input !== "object") {
    return invalid("The plan data is missing.");
  }

  guardPlannerAction(input, "complete");
  return saveOwnedPlan(input, { complete: true });
}
