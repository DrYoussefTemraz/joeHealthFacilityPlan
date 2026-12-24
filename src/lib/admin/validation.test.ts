import { describe, expect, it } from "vitest";

import {
  buildFormValues,
  emptyValueForField,
  isFieldVisibleForVertical,
} from "@/lib/admin/form";
import { parseFields } from "@/lib/admin/validation";
import type { AdminField } from "@/lib/admin/types";

function formData(values: Record<string, string | string[]>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        data.append(key, item);
      }
    } else {
      data.set(key, value);
    }
  }
  return data;
}

function field(overrides: Partial<AdminField> & Pick<AdminField, "name" | "type">): AdminField {
  return {
    label: overrides.name,
    ...overrides,
  };
}

describe("admin form helpers", () => {
  it("hides healthcare-only and vertical-scoped fields", () => {
    const healthcareOnly = field({
      name: "patientBeds",
      type: "integer",
      healthcareOnly: true,
    });
    expect(isFieldVisibleForVertical(healthcareOnly, "healthcare")).toBe(true);
    expect(isFieldVisibleForVertical(healthcareOnly, "hospitality")).toBe(false);
    expect(isFieldVisibleForVertical(healthcareOnly, "universities")).toBe(false);

    const hotelOnly = field({
      name: "starRating",
      type: "integer",
      verticals: ["hospitality"],
    });
    expect(isFieldVisibleForVertical(hotelOnly, "hospitality")).toBe(true);
    expect(isFieldVisibleForVertical(hotelOnly, "healthcare")).toBe(false);
    expect(isFieldVisibleForVertical(hotelOnly, "")).toBe(true);

    expect(emptyValueForField("boolean")).toBe(false);
    expect(emptyValueForField("multiselect")).toEqual([]);
    expect(emptyValueForField("list")).toEqual([]);
    expect(emptyValueForField("setup")).toEqual([]);
    expect(emptyValueForField("text")).toBe("");
  });

  it("builds default form values and applies overrides", () => {
    const fields = [
      field({ name: "name", type: "text" }),
      field({ name: "active", type: "boolean" }),
      field({ name: "tags", type: "multiselect" }),
    ];
    expect(buildFormValues(fields)).toEqual({
      name: "",
      active: false,
      tags: [],
    });
    expect(
      buildFormValues(fields, { name: "Ward", active: true }),
    ).toEqual({
      name: "Ward",
      active: true,
      tags: [],
    });
  });
});

describe("parseFields", () => {
  it("parses text, textarea and skips read-only fields", () => {
    const fields: AdminField[] = [
      field({ name: "id", type: "text", label: "ID", readOnly: true }),
      field({ name: "name", type: "text", label: "Name", required: true }),
      field({
        name: "code",
        type: "text",
        label: "Code",
        maxLength: 3,
      }),
      field({ name: "notes", type: "textarea", label: "Notes" }),
      field({ name: "requiredNotes", type: "textarea", label: "Required notes", required: true }),
    ];
    const { values, errors } = parseFields(
      fields,
      formData({
        id: "should-ignore",
        name: "  Ward  ",
        code: "TOOLONG",
        notes: "  Keep dry  ",
      }),
    );

    expect(values).toEqual({
      name: "Ward",
      notes: "Keep dry",
    });
    expect(errors).toEqual({
      code: "Code must be 3 characters or fewer.",
      requiredNotes: "Required notes is required.",
    });

    const defaultMax = parseFields(
      [field({ name: "extra", type: "text", label: "Extra" })],
      formData({ extra: "x".repeat(501) }),
    );
    expect(defaultMax.errors.extra).toBe(
      "Extra must be 500 characters or fewer.",
    );
    const textareaDefault = parseFields(
      [field({ name: "extra", type: "textarea", label: "Extra" })],
      formData({ extra: "x".repeat(8001) }),
    );
    expect(textareaDefault.errors.extra).toBe(
      "Extra must be 8000 characters or fewer.",
    );
  });

  it("validates integers, decimals and money in cents", () => {
    const fields: AdminField[] = [
      field({ name: "beds", type: "integer", label: "Beds", required: true, min: 0, max: 10 }),
      field({ name: "rooms", type: "integer", label: "Rooms" }),
      field({ name: "ratio", type: "decimal", label: "Ratio", max: 100 }),
      field({ name: "cost", type: "money", label: "Cost", required: true }),
      field({ name: "optionalCost", type: "money", label: "Optional cost" }),
    ];

    const parsed = parseFields(
      fields,
      formData({
        beds: "4",
        rooms: "",
        ratio: "12.5",
        cost: "$1,250.50",
        optionalCost: " 0.5 ",
      }),
    );
    expect(parsed.errors).toEqual({});
    expect(parsed.values).toEqual({
      beds: 4,
      rooms: null,
      ratio: 12.5,
      cost: 125050,
      optionalCost: 50,
    });

    const invalid = parseFields(
      fields,
      formData({
        beds: "11",
        rooms: "1.5",
        ratio: "100.001",
        cost: "-5",
        optionalCost: "1.234",
      }),
    );
    expect(invalid.errors).toEqual({
      beds: "Beds must be at most 10.",
      rooms: "Rooms must be a whole number.",
      ratio: "Ratio must be a number with up to two decimals.",
      cost: "Cost is out of range.",
      optionalCost: "Optional cost must be an amount in USD, for example 1250.50.",
    });

    const bounds = parseFields(fields, formData({ beds: "-1", cost: "1" }));
    expect(bounds.errors).toEqual({
      beds: "Beds must be at least 0.",
    });

    const missing = parseFields(fields, formData({}));
    expect(missing.errors).toEqual({
      beds: "Beds is required.",
      cost: "Cost is required.",
    });

    const unsafe = parseFields(
      [
        field({ name: "big", type: "integer", label: "Big" }),
        field({ name: "hugeMoney", type: "money", label: "Huge money" }),
        field({ name: "oddDecimal", type: "decimal", label: "Odd decimal" }),
      ],
      formData({
        big: "999999999999999999999",
        hugeMoney: "999999999999999999",
        oddDecimal: "1e5",
      }),
    );
    expect(unsafe.errors).toEqual({
      big: "Big is out of range.",
      hugeMoney: "Huge money is out of range.",
      oddDecimal: "Odd decimal must be a number with up to two decimals.",
    });
  });

  it("parses booleans, selects and multiselects", () => {
    const options = [
      { value: "a", label: "A" },
      { value: "b", label: "B" },
      { value: "c", label: "C" },
    ];
    const fields: AdminField[] = [
      field({ name: "onChecked", type: "boolean", label: "Checked" }),
      field({ name: "onTrue", type: "boolean", label: "True" }),
      field({ name: "off", type: "boolean", label: "Off" }),
      field({ name: "status", type: "select", label: "Status", required: true, options }),
      field({ name: "kind", type: "select", label: "Kind", options }),
      field({
        name: "tags",
        type: "multiselect",
        label: "Tags",
        required: true,
        options,
      }),
    ];

    const parsed = parseFields(
      fields,
      formData({
        onChecked: "on",
        onTrue: "true",
        status: "b",
        kind: "",
        tags: ["c", "a", "c", " "],
      }),
    );
    expect(parsed.errors).toEqual({});
    expect(parsed.values).toEqual({
      onChecked: true,
      onTrue: true,
      off: false,
      status: "b",
      kind: "",
      tags: ["a", "c"],
    });

    const invalid = parseFields(
      fields,
      formData({
        status: "z",
        kind: "nope",
        tags: ["a", "bad"],
      }),
    );
    expect(invalid.errors).toEqual({
      status: "Choose a valid status.",
      kind: "Choose a valid kind.",
      tags: "Choose a valid tags.",
    });

    const requiredEmpty = parseFields(
      [
        field({ name: "status", type: "select", label: "Status", required: true }),
        field({ name: "tags", type: "multiselect", label: "Tags", required: true }),
      ],
      formData({}),
    );
    expect(requiredEmpty.errors).toEqual({
      status: "Status is required.",
      tags: "Tags needs at least one selection.",
    });

    const freeform = parseFields(
      [field({ name: "free", type: "multiselect", label: "Free" })],
      formData({ free: [" alpha ", "alpha", "beta"] }),
    );
    expect(freeform.values.free).toEqual(["alpha", "beta"]);
  });

  it("parses lists and dates", () => {
    const fields: AdminField[] = [
      field({ name: "lines", type: "list", label: "Lines", required: true }),
      field({ name: "optionalLines", type: "list", label: "Optional lines" }),
      field({ name: "day", type: "date", label: "Day" }),
      field({ name: "invalidDay", type: "date", label: "Invalid day" }),
      field({ name: "impossible", type: "date", label: "Impossible" }),
    ];
    const parsed = parseFields(
      fields,
      formData({
        lines: " one \n\n two\r\ntwo ",
        day: "2026-12-24",
        invalidDay: "24/12/2026",
        impossible: "2026-13-45",
      }),
    );
    expect(parsed.values).toEqual({
      lines: ["one", "two"],
      optionalLines: [],
      day: "2026-12-24",
    });
    expect(parsed.errors).toEqual({
      invalidDay: "Invalid day must be a valid date.",
      impossible: "Impossible must be a valid date.",
    });

    const emptyRequired = parseFields(
      [field({ name: "lines", type: "list", label: "Lines", required: true })],
      formData({ lines: "  " }),
    );
    expect(emptyRequired.errors).toEqual({
      lines: "Lines needs at least one entry.",
    });
  });

  it("parses setup rows and rejects malformed setups", () => {
    const setupField = field({ name: "setup", type: "setup", label: "Setup" });
    const parsed = parseFields(
      [setupField],
      formData({ setup: JSON.stringify([{ assetId: " monitor ", quantity: 2 }]) }),
    );
    expect(parsed.values.setup).toEqual([{ assetId: "monitor", quantity: 2 }]);
    expect(parsed.errors).toEqual({});

    const empty = parseFields([setupField], formData({ setup: "[]" }));
    expect(empty.values.setup).toEqual([]);
    expect(empty.errors).toEqual({});

    const cases: Array<[string, string]> = [
      ["not-json", "The recommended setup could not be read."],
      [JSON.stringify({}), "The recommended setup could not be read."],
      [JSON.stringify(["x"]), "Every setup row needs an item and quantity."],
      [JSON.stringify([{ assetId: "a", quantity: "2" }]), "Every setup row needs an item and quantity."],
      [JSON.stringify([{ assetId: " ", quantity: 2 }]), "Every setup row needs an item."],
      [JSON.stringify([{ assetId: "a", quantity: 1.5 }]), "Setup quantities must be whole numbers of at least 1."],
      [JSON.stringify([{ assetId: "a", quantity: 0 }]), "Setup quantities must be whole numbers of at least 1."],
      [
        JSON.stringify([
          { assetId: "a", quantity: 1 },
          { assetId: "a", quantity: 2 },
        ]),
        "The same item appears twice in the recommended setup.",
      ],
    ];
    for (const [raw, message] of cases) {
      const result = parseFields([setupField], formData({ setup: raw }));
      expect(result.errors.setup).toBe(message);
      expect(result.values.setup).toBeUndefined();
    }
  });
});
