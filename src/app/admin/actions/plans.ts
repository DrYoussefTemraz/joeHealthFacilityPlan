"use server";

import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";

import { canAccessAdminPermission } from "@/lib/admin/guard";
import {
  deleteAdminPlan,
  saveAdminPlan,
  updateAdminPlanMeta,
  type AdminSavePlanInput,
} from "@/lib/planner-plan-service";
import type { PlannerPlanSaveResult } from "@/lib/types";

const ADMIN_DELETE_PASSWORD = process.env.ADMIN_DELETE_PASSWORD ?? "Joesam";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/** Autosave from the admin plan editor; sets lastEditedBy = "admin". */
export async function saveAdminPlanAction(
  input: AdminSavePlanInput,
): Promise<PlannerPlanSaveResult> {
  if (!(await canAccessAdminPermission("admin.plans.update"))) {
    return {
      ok: false,
      reason: "error",
      message: "Admin access is required.",
    };
  }

  if (!input || typeof input !== "object" || !input.id) {
    return {
      ok: false,
      reason: "error",
      message: "The plan reference is missing.",
    };
  }

  return saveAdminPlan(input);
}

/** Server-form action for owner, status and notes on the admin edit page. */
export async function updateAdminPlanMetaFormAction(
  formData: FormData,
): Promise<void> {
  const id = text(formData, "__id");
  if (!id) {
    redirect("/admin/plans");
  }

  if (!(await canAccessAdminPermission("admin.plans.update"))) {
    redirect(
      `/admin/plans?error=${encodeURIComponent("You do not have permission to edit saved plans.")}`,
    );
  }

  const rawRevision = text(formData, "__revision");
  const expectedRevision = Number.parseInt(rawRevision, 10);

  const result = await updateAdminPlanMeta({
    id,
    expectedRevision: Number.isFinite(expectedRevision)
      ? expectedRevision
      : undefined,
    ownerName: text(formData, "ownerName"),
    ownerEmail: text(formData, "ownerEmail"),
    status: text(formData, "status"),
    adminNotes: text(formData, "adminNotes"),
  });

  if (!result.ok) {
    redirect(
      `/admin/plans/${encodeURIComponent(id)}/edit?error=${encodeURIComponent(result.message)}`,
    );
  }

  redirect(`/admin/plans/${encodeURIComponent(id)}/edit?saved=meta`);
}

/** Password-gated deletion of a saved plan. */
export async function deleteAdminPlanAction(formData: FormData): Promise<void> {
  const id = text(formData, "__id");
  const entity = text(formData, "__entity") || "plan";

  if (!id) {
    redirect("/admin/plans");
  }

  if (!(await canAccessAdminPermission("admin.plans.delete"))) {
    const returnTo = text(formData, "__return") || "/admin/plans";
    const separator = returnTo.includes("?") ? "&" : "?";
    redirect(
      `${returnTo}${separator}error=${encodeURIComponent("You do not have permission to delete saved plans.")}`,
    );
  }

  if (text(formData, "__password") !== ADMIN_DELETE_PASSWORD) {
    const returnTo = text(formData, "__return") || "/admin/plans";
    const separator = returnTo.includes("?") ? "&" : "?";
    redirect(
      `${returnTo}${separator}error=${encodeURIComponent("Incorrect delete password. Nothing was deleted.")}`,
    );
  }

  let errorMessage = "";

  try {
    await deleteAdminPlan(id);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") {
        errorMessage = "This plan no longer exists.";
      }
    }

    if (!errorMessage) {
      console.error(`Failed to delete planner plan ${id} (${entity}):`, error);
      errorMessage = "Something went wrong while deleting this plan.";
    }
  }

  if (errorMessage) {
    redirect(`/admin/plans?error=${encodeURIComponent(errorMessage)}`);
  }

  redirect("/admin/plans?deleted=1");
}
