import type { PlannerVertical } from "@/lib/types";

import type {
  AdminField,
  AdminFieldType,
  AdminFormValue,
  AdminFormValues,
} from "./types";

export function isFieldVisibleForVertical(
  field: AdminField,
  vertical: string,
): boolean {
  if (field.healthcareOnly && vertical !== "healthcare") {
    return false;
  }

  if (
    field.verticals &&
    vertical &&
    !field.verticals.includes(vertical as PlannerVertical)
  ) {
    return false;
  }

  return true;
}

export function emptyValueForField(type: AdminFieldType): AdminFormValue {
  if (type === "boolean") {
    return false;
  }

  if (
    type === "multiselect" ||
    type === "list" ||
    type === "setup" ||
    type === "attachments"
  ) {
    return [];
  }

  return "";
}

/** Fill every field with a default so the controlled form never sees undefined. */
export function buildFormValues(
  fields: AdminField[],
  overrides?: AdminFormValues,
): AdminFormValues {
  const values: AdminFormValues = {};

  for (const field of fields) {
    values[field.name] =
      overrides?.[field.name] ?? emptyValueForField(field.type);
  }

  return values;
}
