import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import {
  buildPlanSummary,
  createPlanToken,
  getPlanRecordById,
  hashPlanToken,
  isPlannerPlanStatus,
  isPlannerVertical,
  normalizePlanPayload,
  readPlanToken,
  serializeBuilding,
  serializeSummary,
  setPlanCookie,
  toPlanMeta,
  toSavedPlan,
} from "@/lib/planner-plans";
import type {
  PlannerPlanMeta,
  PlannerPlanSaveResult,
  PlannerPlanSummary,
  PlannerVertical,
} from "@/lib/types";

export type SavePlannerPlanInput = {
  planId?: string | null;
  expectedRevision?: number | null;
  vertical: PlannerVertical;
  building: unknown;
  fork?: boolean;
  ownerName?: string | null;
  ownerEmail?: string | null;
};

export type AdminSavePlanInput = {
  id: string;
  expectedRevision?: number | null;
  building: unknown;
};

export type AdminPlanMetaInput = {
  id: string;
  expectedRevision?: number | null;
  ownerName?: string | null;
  ownerEmail?: string | null;
  status?: string | null;
  adminNotes?: string | null;
};

export type AdminPlanResult =
  | { ok: true; plan: PlannerPlanMeta }
  | { ok: false; reason: "error" | "conflict"; message: string };

function cleanOptionalText(value: string | null | undefined, maxLength: number) {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  const trimmed = value.trim().slice(0, maxLength);
  return trimmed.length > 0 ? trimmed : null;
}

function conflictFromRow(
  row: NonNullable<Awaited<ReturnType<typeof getPlanRecordById>>>,
  message = "This plan was updated since it was last loaded. Load the latest version to continue.",
): PlannerPlanSaveResult {
  const latest = toSavedPlan(row);
  if (!latest) {
    return {
      ok: false,
      reason: "error",
      message: "The saved plan could not be read. Please contact the planning office.",
    };
  }

  return {
    ok: false,
    reason: "conflict",
    latest,
    message,
  };
}

export async function saveOwnedPlan(
  input: SavePlannerPlanInput,
  options: { complete?: boolean; ownerUserId?: string | null } = {},
): Promise<PlannerPlanSaveResult> {
  if (!isPlannerVertical(input.vertical)) {
    return { ok: false, reason: "error", message: "Unknown planner type." };
  }

  const normalized = normalizePlanPayload(input.building);
  if (!normalized.ok) {
    return { ok: false, reason: "error", message: normalized.message };
  }

  const building = normalized.building;
  let summary: PlannerPlanSummary;
  try {
    summary = await buildPlanSummary(input.vertical, building);
  } catch (error) {
    console.error("Failed to compute plan summary:", error);
    return {
      ok: false,
      reason: "error",
      message: "The plan could not be calculated. Please try again.",
    };
  }

  const ownerUserId = options.ownerUserId ?? null;
  const token = ownerUserId ? null : await readPlanToken();
  const tokenHash = token ? hashPlanToken(token) : null;
  const shouldFork = Boolean(input.fork && input.planId);
  const planId = input.planId ?? null;
  if (planId && !ownerUserId && !tokenHash) {
    return {
      ok: false,
      reason: "error",
      message: "Save this plan from the browser that created it.",
    };
  }
  const ownerName = cleanOptionalText(input.ownerName, 160);
  const ownerEmail = cleanOptionalText(input.ownerEmail, 254);

  try {
    if (planId && !shouldFork) {
      const existing = await getPlanRecordById(planId);
      const ownerMatches = ownerUserId
        ? existing?.ownerUserId === ownerUserId
        : Boolean(tokenHash && existing?.editTokenHash === tokenHash);

      if (!existing || !ownerMatches || existing.vertical !== input.vertical) {
        return {
          ok: false,
          reason: "error",
          message: ownerUserId
            ? "This plan is not available in your account."
            : "This plan is no longer available in this browser.",
        };
      }

      if (
        input.expectedRevision == null ||
        existing.revision !== input.expectedRevision
      ) {
        return conflictFromRow(
          existing,
          "This plan was updated by an administrator or another tab. Load the latest version or save your work as a copy.",
        );
      }

      const data: Prisma.PlannerPlanUpdateManyMutationInput = {
        name: building.name,
        data: serializeBuilding(building),
        summary: serializeSummary(summary),
        revision: { increment: 1 },
        lastEditedBy: "planner",
        ...(options.complete
          ? { status: "completed", completedAt: new Date() }
          : {}),
        ...(ownerName !== undefined ? { ownerName } : {}),
        ...(ownerEmail !== undefined ? { ownerEmail } : {}),
      };

      const updated = await prisma.plannerPlan.updateMany({
        where: ownerUserId
          ? {
              id: existing.id,
              ownerUserId,
              revision: existing.revision,
            }
          : {
              id: existing.id,
              editTokenHash: tokenHash,
              revision: existing.revision,
            },
        data,
      });

      if (updated.count === 0) {
        const latest = await getPlanRecordById(planId);
        if (!latest) {
          return {
            ok: false,
            reason: "error",
            message: "This plan no longer exists.",
          };
        }
        return conflictFromRow(latest);
      }

      const row = await getPlanRecordById(planId);
      if (!row) {
        return {
          ok: false,
          reason: "error",
          message: "This plan could not be reloaded after saving.",
        };
      }

      return { ok: true, plan: toPlanMeta(row) };
    }

    let sourceOwnerName: string | null = null;
    let sourceOwnerEmail: string | null = null;

    if (shouldFork && planId) {
      const source = await getPlanRecordById(planId);
      const sourceMatches = ownerUserId
        ? source?.ownerUserId === ownerUserId
        : Boolean(tokenHash && source?.editTokenHash === tokenHash);

      if (!source || !sourceMatches || source.vertical !== input.vertical) {
        return {
          ok: false,
          reason: "error",
          message: ownerUserId
            ? "The original plan is not available in your account."
            : "The original plan is no longer available in this browser.",
        };
      }
      sourceOwnerName = source.ownerName;
      sourceOwnerEmail = source.ownerEmail;
    }

    let planToken: string | null = null;
    if (!ownerUserId) {
      if (shouldFork) {
        planToken = createPlanToken();
        await setPlanCookie(planToken);
      } else if (token) {
        planToken = token;
      } else {
        planToken = createPlanToken();
        await setPlanCookie(planToken);
      }
    }

    const completed = Boolean(options.complete);
    const row = await prisma.plannerPlan.create({
      data: {
        vertical: input.vertical,
        name: building.name,
        status: completed ? "completed" : "draft",
        ownerName:
          ownerName !== undefined
            ? ownerName
            : shouldFork
              ? sourceOwnerName
              : null,
        ownerEmail:
          ownerEmail !== undefined
            ? ownerEmail
            : shouldFork
              ? sourceOwnerEmail
              : null,
        ownerUserId,
        data: serializeBuilding(building),
        summary: serializeSummary(summary),
        revision: 1,
        lastEditedBy: "planner",
        editTokenHash: planToken ? hashPlanToken(planToken) : null,
        completedAt: completed ? new Date() : null,
      },
    });

    return { ok: true, plan: toPlanMeta(row) };
  } catch (error) {
    console.error("Failed to save planner plan:", error);
    return {
      ok: false,
      reason: "error",
      message: "The plan could not be saved. Please try again.",
    };
  }
}

export async function saveAdminPlan(
  input: AdminSavePlanInput,
): Promise<PlannerPlanSaveResult> {
  const normalized = normalizePlanPayload(input.building);
  if (!normalized.ok) {
    return { ok: false, reason: "error", message: normalized.message };
  }

  const building = normalized.building;

  try {
    const existing = await getPlanRecordById(input.id);
    if (!existing) {
      return {
        ok: false,
        reason: "error",
        message: "This plan no longer exists. It may have been deleted.",
      };
    }

    if (!isPlannerVertical(existing.vertical)) {
      return {
        ok: false,
        reason: "error",
        message: "This plan has an unknown planner type.",
      };
    }

    if (
      input.expectedRevision != null &&
      existing.revision !== input.expectedRevision
    ) {
      return conflictFromRow(
        existing,
        "This plan was updated since the admin editor loaded it. Reload the plan before saving.",
      );
    }

    const summary = await buildPlanSummary(existing.vertical, building);
    const updated = await prisma.plannerPlan.updateMany({
      where: {
        id: existing.id,
        revision: existing.revision,
      },
      data: {
        name: building.name,
        data: serializeBuilding(building),
        summary: serializeSummary(summary),
        revision: { increment: 1 },
        lastEditedBy: "admin",
      },
    });

    if (updated.count === 0) {
      const latest = await getPlanRecordById(input.id);
      if (!latest) {
        return {
          ok: false,
          reason: "error",
          message: "This plan no longer exists.",
        };
      }
      return conflictFromRow(latest);
    }

    const row = await getPlanRecordById(input.id);
    if (!row) {
      return {
        ok: false,
        reason: "error",
        message: "This plan could not be reloaded after saving.",
      };
    }

    return { ok: true, plan: toPlanMeta(row) };
  } catch (error) {
    console.error("Failed to save planner plan as admin:", error);
    return {
      ok: false,
      reason: "error",
      message: "The plan could not be saved. Please try again.",
    };
  }
}

export async function updateAdminPlanMeta(
  input: AdminPlanMetaInput,
): Promise<AdminPlanResult> {
  try {
    const existing = await getPlanRecordById(input.id);
    if (!existing) {
      return {
        ok: false,
        reason: "error",
        message: "This plan no longer exists. It may have been deleted.",
      };
    }

    if (
      input.expectedRevision != null &&
      existing.revision !== input.expectedRevision
    ) {
      return {
        ok: false,
        reason: "conflict",
        message:
          "This plan changed since the page loaded. Reload it and try again.",
      };
    }

    const ownerName = cleanOptionalText(input.ownerName, 160);
    const ownerEmail = cleanOptionalText(input.ownerEmail, 254);
    const adminNotes = cleanOptionalText(input.adminNotes, 4_000);

    let status = existing.status;
    let completedAt = existing.completedAt;

    if (isPlannerPlanStatus(input.status)) {
      status = input.status;
      if (status === "completed") {
        completedAt = completedAt ?? new Date();
      } else {
        completedAt = null;
      }
    }

    const updated = await prisma.plannerPlan.updateMany({
      where: { id: existing.id, revision: existing.revision },
      data: {
        ...(ownerName !== undefined ? { ownerName } : {}),
        ...(ownerEmail !== undefined ? { ownerEmail } : {}),
        ...(adminNotes !== undefined ? { adminNotes } : {}),
        status,
        completedAt,
        revision: { increment: 1 },
        lastEditedBy: "admin",
      },
    });

    if (updated.count === 0) {
      return {
        ok: false,
        reason: "conflict",
        message:
          "This plan changed while saving. Reload it and try again.",
      };
    }

    const row = await getPlanRecordById(existing.id);
    if (!row) {
      return {
        ok: false,
        reason: "error",
        message: "This plan could not be reloaded after saving.",
      };
    }

    return { ok: true, plan: toPlanMeta(row) };
  } catch (error) {
    console.error("Failed to update planner plan metadata:", error);
    return {
      ok: false,
      reason: "error",
      message: "The plan details could not be saved. Please try again.",
    };
  }
}

export async function deleteAdminPlan(id: string): Promise<void> {
  await prisma.plannerPlan.delete({ where: { id } });
}
