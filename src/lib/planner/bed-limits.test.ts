import { describe, expect, it } from "vitest";

import {
  assertValidRoomBedLimits,
  clampRoomBedCount,
  getRoomMaxBedCount,
} from "@/lib/planner/bed-limits";

import { makeCatalog, makeRoomTemplate } from "../../../tests/factories/planner";

describe("room bed limits", () => {
  it("caps isolation rooms at one bed", () => {
    expect(getRoomMaxBedCount("isolation-negative-pressure")).toBe(1);
    expect(getRoomMaxBedCount("protective-isolation-room")).toBe(1);
    expect(getRoomMaxBedCount("isolation-icu-room")).toBe(1);
    expect(getRoomMaxBedCount("icu-bay")).toBeUndefined();

    expect(clampRoomBedCount("isolation-negative-pressure", 2)).toBe(1);
    expect(clampRoomBedCount("isolation-icu-room", 99)).toBe(1);
    expect(clampRoomBedCount("isolation-negative-pressure", 0)).toBe(0);
    expect(clampRoomBedCount("isolation-negative-pressure", -3)).toBe(0);
  });

  it("floors and clamps non-limited room counts without an upper cap", () => {
    expect(clampRoomBedCount("icu-bay", 3.9)).toBe(3);
    expect(clampRoomBedCount("icu-bay", 12)).toBe(12);
    expect(clampRoomBedCount("icu-bay", -1)).toBe(0);
  });

  it("fails validation when a limited room defaults above its cap", () => {
    const catalog = makeCatalog("healthcare", {
      roomTemplates: [
        makeRoomTemplate({
          id: "isolation-negative-pressure",
          patientBeds: 2,
        }),
      ],
    });

    expect(() => assertValidRoomBedLimits(catalog)).toThrow(
      /limited to 1 bed/,
    );
  });

  it("fails validation when a limit references a missing room template", () => {
    expect(() => assertValidRoomBedLimits(makeCatalog("healthcare"))).toThrow(
      /unknown room template/,
    );
  });

  it("passes validation for valid healthcare catalogs and skips other verticals", () => {
    const valid = makeCatalog("healthcare", {
      roomTemplates: [
        makeRoomTemplate({ id: "isolation-negative-pressure", patientBeds: 1 }),
        makeRoomTemplate({ id: "protective-isolation-room", patientBeds: 1 }),
        makeRoomTemplate({ id: "isolation-icu-room", patientBeds: 1 }),
      ],
    });

    expect(() => assertValidRoomBedLimits(valid)).not.toThrow();
    expect(() => assertValidRoomBedLimits(makeCatalog("hospitality"))).not.toThrow();
  });
});
