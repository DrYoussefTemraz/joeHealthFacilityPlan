"use server";

import { Prisma } from "@prisma/client";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { isFieldVisibleForVertical } from "@/lib/admin/form";
import { AdminInputError } from "@/lib/admin/errors";
import { canAccessAdminPermission } from "@/lib/admin/guard";
import { getAdminEntity } from "@/lib/admin/registry";
import type { AdminFormState, AdminValues } from "@/lib/admin/types";
import { parseFields } from "@/lib/admin/validation";

const ADMIN_DELETE_PASSWORD = process.env.ADMIN_DELETE_PASSWORD ?? "Joesam";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function messageForPrismaError(
  error: unknown,
  idField: string,
  singular: string,
): AdminFormState | null {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return null;
  }

  switch (error.code) {
    case "P2002":
      return {
        status: "error",
        message: "A record with that identifier already exists.",
        fieldErrors: { [idField]: "Choose a different identifier." },
      };
    case "P2003":
      return {
        status: "error",
        message:
          "A linked record does not exist. Check the selected relation and try again.",
      };
    case "P2025":
      return {
        status: "error",
        message: `This ${singular} no longer exists. It may have been deleted.`,
      };
    case "P2000":
      return {
        status: "error",
        message: "One of the values is too long for the database.",
      };
    default:
      return null;
  }
}

function applyTags(tags: Iterable<string>, fallbackTag: string) {
  let applied = false;

  for (const tag of tags) {
    if (tag) {
      updateTag(tag);
      applied = true;
    }
  }

  // `updateTag` also clears the client router cache, including prefetched
  // and back/forward pages. Uncached entities such as support and review
  // requests return no server tags, so still call it once to prevent an
  // Activity-preserved edit form from reopening with stale values.
  if (!applied) {
    updateTag(fallbackTag);
  }
}

/** Create or update any registered entity. */
export async function saveRecordAction(
  _previousState: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const entityKey = text(formData, "__entity");
  const id = text(formData, "__id");
  const entity = getAdminEntity(entityKey);

  if (!entity) {
    return { status: "error", message: "Unknown record type." };
  }

  const isEdit = Boolean(id);

  if (
    !(await canAccessAdminPermission(
      `admin.entity.${entity.key}.${isEdit ? "update" : "create"}`,
    ))
  ) {
    return {
      status: "error",
      message: "Admin access is required.",
    };
  }

  if (isEdit && !entity.allowEdit) {
    return { status: "error", message: "This record cannot be edited." };
  }

  if (!isEdit && !entity.allowCreate) {
    return { status: "error", message: "This record cannot be created here." };
  }

  const allFields = await entity.loadFields();
  const submittedVertical = text(formData, "vertical");
  const fields = submittedVertical
    ? allFields.filter((field) =>
        isFieldVisibleForVertical(field, submittedVertical),
      )
    : allFields;
  const { values, errors } = parseFields(fields, formData);

  if (entity.validate) {
    Object.assign(errors, entity.validate(values));
  }

  if (Object.keys(errors).length > 0) {
    return {
      status: "error",
      message: "Please check the highlighted fields and try again.",
      fieldErrors: errors,
    };
  }

  const tags = new Set<string>();

  if (isEdit) {
    const current = await entity.get(id);
    if (current) {
      for (const tag of entity.cacheTags(current as unknown as AdminValues)) {
        tags.add(tag);
      }
    }
  }

  for (const tag of entity.cacheTags(values)) {
    tags.add(tag);
  }

  try {
    if (isEdit) {
      await entity.update!(id, values);
    } else {
      await entity.create!(values);
    }
  } catch (error) {
    if (error instanceof AdminInputError) {
      return {
        status: "error",
        message: error.message,
        fieldErrors: error.field ? { [error.field]: error.message } : undefined,
      };
    }

    const mapped = messageForPrismaError(
      error,
      entity.idField,
      entity.singular,
    );
    if (mapped) {
      return mapped;
    }

    console.error(`Failed to save ${entity.key}:`, error);
    return {
      status: "error",
      message: "Something went wrong while saving. Please try again.",
    };
  }

  applyTags(tags, `admin-${entity.key}`);

  redirect(`/admin/${entity.key}?saved=${isEdit ? "updated" : "created"}`);
}

/** Delete any registered entity. */
export async function deleteRecordAction(formData: FormData): Promise<void> {
  const entityKey = text(formData, "__entity");
  const id = text(formData, "__id");
  const entity = getAdminEntity(entityKey);

  if (!entity) {
    redirect("/admin");
  }

  if (
    !(await canAccessAdminPermission(`admin.entity.${entity.key}.delete`)) ||
    !entity.allowRemove ||
    !entity.remove
  ) {
    redirect(`/admin/${entity.key}?error=${encodeURIComponent("This record cannot be deleted here.")}`);
  }

  if (
    entity.removeRequiresPassword &&
    text(formData, "__password") !== ADMIN_DELETE_PASSWORD
  ) {
    redirect(
      `/admin/${entity.key}?error=${encodeURIComponent("Incorrect delete password. Nothing was deleted.")}`,
    );
  }

  let tags: string[] = [];
  let errorMessage = "";

  try {
    tags = await entity.remove(id);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        errorMessage =
          "This record is still referenced by other data and cannot be deleted.";
      } else if (error.code === "P2025") {
        errorMessage = "This record no longer exists.";
      }
    }

    if (!errorMessage) {
      console.error(`Failed to delete ${entity.key}:`, error);
      errorMessage = "Something went wrong while deleting this record.";
    }
  }

  if (errorMessage) {
    redirect(`/admin/${entity.key}?error=${encodeURIComponent(errorMessage)}`);
  }

  applyTags(tags, `admin-${entity.key}`);

  redirect(`/admin/${entity.key}?deleted=1`);
}
