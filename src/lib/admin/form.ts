import type {
  AdminField,
  AdminFieldType,
  AdminFormValue,
  AdminFormValues,
} from "./types";

export function emptyValueForField(type: AdminFieldType): AdminFormValue {
  if (type === "boolean") {
    return false;
  }

  if (type === "multiselect" || type === "list" || type === "setup") {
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
