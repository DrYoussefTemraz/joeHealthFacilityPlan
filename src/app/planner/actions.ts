"use server";

import {
  saveOwnedPlan,
  type SavePlannerPlanInput,
} from "@/lib/planner-plan-service";
import type { PlannerPlanSaveResult } from "@/lib/types";

function invalid(message: string): PlannerPlanSaveResult {
  return { ok: false, reason: "error", message };
}

/** Debounced draft save called by the planner client for this browser's plan. */
export async function savePlannerPlanAction(
  input: SavePlannerPlanInput,
): Promise<PlannerPlanSaveResult> {
  if (!input || typeof input !== "object") {
    return invalid("The plan data is missing.");
  }

  return saveOwnedPlan(input);
}

/** Save the latest building and mark the plan completed in one request. */
export async function completePlannerPlanAction(
  input: SavePlannerPlanInput,
): Promise<PlannerPlanSaveResult> {
  if (!input || typeof input !== "object") {
    return invalid("The plan data is missing.");
  }

  return saveOwnedPlan(input, { complete: true });
}
