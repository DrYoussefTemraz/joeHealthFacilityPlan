"use server";

import { getViewer } from "@/lib/auth/viewer";
import { canUsePlannerCapability } from "@/lib/auth/roles";
import { isPlannerVertical } from "@/lib/planner-plans";
import {
  saveOwnedPlan,
  type SavePlannerPlanInput,
} from "@/lib/planner-plan-service";
import type { PlannerPlanSaveResult } from "@/lib/types";

function invalid(message: string): PlannerPlanSaveResult {
  return { ok: false, reason: "error", message };
}

type PlannerGuardResult =
  | { ok: true; ownerUserId: string }
  | { ok: false; result: PlannerPlanSaveResult };

type PlannerWriteAction = "save" | "complete";

/**
 * Server-side guard for planner writes. Saving or completing requires an
 * active account with the matching planner action permission inside the plan's
 * granted vertical (super admins hold `*`).
 */
async function guardPlannerAction(
  input: SavePlannerPlanInput | null | undefined,
  action: PlannerWriteAction,
): Promise<PlannerGuardResult> {
  if (!input || typeof input !== "object") {
    return { ok: false, result: invalid("The plan data is missing.") };
  }

  if (!isPlannerVertical(input.vertical)) {
    return { ok: false, result: invalid("Unknown planner type.") };
  }

  const viewer = await getViewer();
  if (!viewer) {
    return {
      ok: false,
      result: invalid(
        "Sign in with an approved planner account to save plans to your account.",
      ),
    };
  }

  if (viewer.status === "pending") {
    return {
      ok: false,
      result: invalid(
        "Your planner account is awaiting approval. You can keep exploring in local-only mode meanwhile.",
      ),
    };
  }

  if (viewer.status !== "active") {
    return {
      ok: false,
      result: invalid("This account is suspended and cannot save plans."),
    };
  }

  if (!canUsePlannerCapability(viewer, input.vertical, `action.${action}`)) {
    return {
      ok: false,
      result: invalid(
        action === "complete"
          ? "Your account does not have permission to complete plans in this planner."
          : "Your account is not approved to save plans in this planner.",
      ),
    };
  }

  return { ok: true, ownerUserId: viewer.id };
}

/** Debounced draft save called by the planner client for this account's plan. */
export async function savePlannerPlanAction(
  input: SavePlannerPlanInput,
): Promise<PlannerPlanSaveResult> {
  const guard = await guardPlannerAction(input, "save");
  if (!guard.ok) {
    return guard.result;
  }

  return saveOwnedPlan(input, { ownerUserId: guard.ownerUserId });
}

/** Save the latest building and mark the plan completed in one request. */
export async function completePlannerPlanAction(
  input: SavePlannerPlanInput,
): Promise<PlannerPlanSaveResult> {
  const guard = await guardPlannerAction(input, "complete");
  if (!guard.ok) {
    return guard.result;
  }

  return saveOwnedPlan(input, {
    complete: true,
    ownerUserId: guard.ownerUserId,
  });
}
