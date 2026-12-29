import type {
  AdminField,
  AdminValues,
  SetupRow,
} from "./types";

const INTEGER_PATTERN = /^-?\d+$/;
const DECIMAL_PATTERN = /^-?\d+(?:\.\d{1,2})?$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function readString(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function parseInteger(
  field: AdminField,
  raw: string,
): { value: number | null; error?: string } {
  if (!raw) {
    return field.required
      ? { value: null, error: `${field.label} is required.` }
      : { value: null };
  }

  if (!INTEGER_PATTERN.test(raw)) {
    return { value: null, error: `${field.label} must be a whole number.` };
  }

  const value = Number(raw);

  if (!Number.isSafeInteger(value)) {
    return { value: null, error: `${field.label} is out of range.` };
  }

  if (field.min !== undefined && value < field.min) {
    return {
      value: null,
      error: `${field.label} must be at least ${field.min}.`,
    };
  }

  if (field.max !== undefined && value > field.max) {
    return {
      value: null,
      error: `${field.label} must be at most ${field.max}.`,
    };
  }

  return { value };
}

/** Money fields are shown in USD but stored as integer cents. */
function parseMoney(
  field: AdminField,
  raw: string,
): { value: number | null; error?: string } {
  const cleaned = raw.replace(/,/g, "").replace(/^\$/, "").trim();

  if (!cleaned) {
    return field.required
      ? { value: null, error: `${field.label} is required.` }
      : { value: null };
  }

  if (!DECIMAL_PATTERN.test(cleaned)) {
    return {
      value: null,
      error: `${field.label} must be an amount in USD, for example 1250.50.`,
    };
  }

  const cents = Math.round(Number(cleaned) * 100);

  if (!Number.isSafeInteger(cents) || cents < 0) {
    return { value: null, error: `${field.label} is out of range.` };
  }

  return { value: cents };
}

function parseDecimal(
  field: AdminField,
  raw: string,
): { value: number | null; error?: string } {
  if (!raw) {
    return field.required
      ? { value: null, error: `${field.label} is required.` }
      : { value: null };
  }

  if (!DECIMAL_PATTERN.test(raw)) {
    return {
      value: null,
      error: `${field.label} must be a number with up to two decimals.`,
    };
  }

  const value = Number(raw);

  if (!Number.isFinite(value)) {
    return { value: null, error: `${field.label} is out of range.` };
  }

  if (field.min !== undefined && value < field.min) {
    return {
      value: null,
      error: `${field.label} must be at least ${field.min}.`,
    };
  }

  if (field.max !== undefined && value > field.max) {
    return {
      value: null,
      error: `${field.label} must be at most ${field.max}.`,
    };
  }

  return { value };
}

function parseDate(
  field: AdminField,
  raw: string,
): { value: string | null; error?: string } {
  if (!raw) {
    return field.required
      ? { value: null, error: `${field.label} is required.` }
      : { value: null };
  }

  if (!DATE_PATTERN.test(raw) || Number.isNaN(Date.parse(`${raw}T00:00:00Z`))) {
    return { value: null, error: `${field.label} must be a valid date.` };
  }

  return { value: raw };
}

function validateOption(
  field: AdminField,
  value: string,
): string | undefined {
  if (!field.options?.length) {
    return undefined;
  }

  if (!field.options.some((option) => option.value === value)) {
    return `Choose a valid ${field.label.toLowerCase()}.`;
  }

  return undefined;
}

function parseSetup(raw: string): {
  value: SetupRow[];
  error?: string;
} {
  if (!raw || raw === "[]") {
    return { value: [] };
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return { value: [], error: "The recommended setup could not be read." };
  }

  if (!Array.isArray(parsed)) {
    return { value: [], error: "The recommended setup could not be read." };
  }

  const rows: SetupRow[] = [];
  const seen = new Set<string>();

  for (const item of parsed) {
    if (
      typeof item !== "object" ||
      item === null ||
      typeof (item as { assetId?: unknown }).assetId !== "string" ||
      typeof (item as { quantity?: unknown }).quantity !== "number"
    ) {
      return { value: [], error: "Every setup row needs an item and quantity." };
    }

    const assetId = (item as { assetId: string }).assetId.trim();
    const quantity = (item as { quantity: number }).quantity;

    if (!assetId) {
      return { value: [], error: "Every setup row needs an item." };
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100_000) {
      return {
        value: [],
        error: "Setup quantities must be whole numbers of at least 1.",
      };
    }

    if (seen.has(assetId)) {
      return {
        value: [],
        error: "The same item appears twice in the recommended setup.",
      };
    }

    seen.add(assetId);
    rows.push({ assetId, quantity });
  }

  return { value: rows };
}

/**
 * Parse and validate a form submission against the entity field descriptors.
 * Read-only fields are skipped; validation of fixed ids happens in the action.
 */
export function parseFields(
  fields: AdminField[],
  formData: FormData,
): { values: AdminValues; errors: Record<string, string> } {
  const values: AdminValues = {};
  const errors: Record<string, string> = {};

  for (const field of fields) {
    if (field.readOnly) {
      continue;
    }

    const raw = readString(formData, field.name);

    switch (field.type) {
      case "text":
      case "textarea": {
        const maxLength = field.maxLength ?? (field.type === "textarea" ? 8_000 : 500);

        if (!raw) {
          if (field.required) {
            errors[field.name] = `${field.label} is required.`;
          } else {
            values[field.name] = "";
          }
          break;
        }

        if (raw.length > maxLength) {
          errors[field.name] = `${field.label} must be ${maxLength} characters or fewer.`;
          break;
        }

        values[field.name] = raw;
        break;
      }

      case "integer": {
        const result = parseInteger(field, raw);
        if (result.error) {
          errors[field.name] = result.error;
        } else {
          values[field.name] = result.value;
        }
        break;
      }

      case "decimal": {
        const result = parseDecimal(field, raw);
        if (result.error) {
          errors[field.name] = result.error;
        } else {
          values[field.name] = result.value;
        }
        break;
      }

      case "money": {
        const result = parseMoney(field, raw);
        if (result.error) {
          errors[field.name] = result.error;
        } else {
          values[field.name] = result.value;
        }
        break;
      }

      case "boolean": {
        values[field.name] =
          formData.get(field.name) === "on" ||
          formData.get(field.name) === "true";
        break;
      }

      case "select": {
        if (!raw) {
          if (field.required) {
            errors[field.name] = `${field.label} is required.`;
          } else {
            values[field.name] = "";
          }
          break;
        }

        const error = validateOption(field, raw);
        if (error) {
          errors[field.name] = error;
          break;
        }

        values[field.name] = raw;
        break;
      }

      case "multiselect": {
        const submitted = formData
          .getAll(field.name)
          .filter((value): value is string => typeof value === "string")
          .map((value) => value.trim())
          .filter(Boolean);

        const error = submitted
          .map((value) => validateOption(field, value))
          .find(Boolean);

        if (error) {
          errors[field.name] = error;
          break;
        }

        if (field.required && submitted.length === 0) {
          errors[field.name] = `${field.label} needs at least one selection.`;
          break;
        }

        const allowed = field.options?.map((option) => option.value);
        const unique = Array.from(new Set(submitted));

        values[field.name] = allowed
          ? allowed.filter((value) => unique.includes(value))
          : unique;
        break;
      }

      case "list": {
        const lines = raw
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean);

        if (field.required && lines.length === 0) {
          errors[field.name] = `${field.label} needs at least one entry.`;
          break;
        }

        values[field.name] = Array.from(new Set(lines));
        break;
      }

      case "date": {
        const result = parseDate(field, raw);
        if (result.error) {
          errors[field.name] = result.error;
        } else {
          values[field.name] = result.value;
        }
        break;
      }

      case "setup": {
        const result = parseSetup(raw);
        if (result.error) {
          errors[field.name] = result.error;
        } else {
          values[field.name] = result.value;
        }
        break;
      }

      case "attachments": {
        // Attachments are rendered as read-only metadata fields.
        values[field.name] = [];
        break;
      }
    }
  }

  return { values, errors };
}
