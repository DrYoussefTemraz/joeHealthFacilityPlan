import { describe, expect, it } from "vitest";

import {
  FAQ_CATEGORIES,
  STARTER_FAQ_ITEMS,
  groupedFaqItems,
} from "@/lib/planning-faq";

describe("groupedFaqItems", () => {
  it("groups items in planning-process category order and sorts within a group", () => {
    const groups = groupedFaqItems([
      {
        id: "custom",
        category: "Custom topic",
        sortOrder: 1,
        question: "Custom question",
        answer: "Custom answer",
      },
      {
        id: "b",
        category: "Accounts & access",
        sortOrder: 5,
        question: "Second",
        answer: "Answer B",
      },
      {
        id: "a",
        category: "Accounts & access",
        sortOrder: 1,
        question: "First",
        answer: "Answer A",
      },
      {
        id: "site",
        category: "Site & limits",
        sortOrder: 1,
        question: "Site?",
        answer: "Answer site",
      },
      {
        id: "tie-b",
        category: "Site & limits",
        sortOrder: 2,
        question: "Beta",
        answer: "Answer beta",
      },
      {
        id: "tie-a",
        category: "Site & limits",
        sortOrder: 2,
        question: "Alpha",
        answer: "Answer alpha",
      },
    ]);

    expect(groups.map((group) => group.category)).toEqual([
      "Site & limits",
      "Accounts & access",
      "Custom topic",
    ]);
    expect(groups[0].items.map((item) => item.id)).toEqual([
      "site",
      "tie-a",
      "tie-b",
    ]);
    expect(groups[1].items.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("omits empty categories", () => {
    expect(groupedFaqItems([])).toEqual([]);
  });
});

describe("starter FAQ defaults", () => {
  it("uses known categories, unique ids and non-empty copy", () => {
    const ids = new Set<string>();
    const known = new Set<string>(FAQ_CATEGORIES);

    for (const item of STARTER_FAQ_ITEMS) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(known.has(item.category)).toBe(true);
      expect(item.question.trim().length).toBeGreaterThan(0);
      expect(item.answer.trim().length).toBeGreaterThan(0);
      expect(item.sortOrder).toBeGreaterThanOrEqual(0);
    }
  });
});
