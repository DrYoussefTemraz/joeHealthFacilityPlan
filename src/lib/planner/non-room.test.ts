import { describe, expect, it } from "vitest";

import {
  calculateFloorNonRoomSummary,
  getNonRoomAreaSqm,
} from "./non-room";

import { makeFloor } from "../../../tests/factories/planner";

describe("getNonRoomAreaSqm", () => {
  it("prefers the stored absolute area", () => {
    expect(getNonRoomAreaSqm({ areaSqm: 12 }, 0)).toBe(12);
    expect(
      getNonRoomAreaSqm(
        { areaSqm: 12, legacyPercentOfGross: 50 },
        100,
      ),
    ).toBe(12);
  });

  it("resolves legacy percentages only while the stored area is empty", () => {
    expect(
      getNonRoomAreaSqm(
        { areaSqm: 0, legacyPercentOfGross: 25 },
        200,
      ),
    ).toBe(50);
    expect(
      getNonRoomAreaSqm(
        { areaSqm: 0, legacyPercentOfGross: 25 },
        0,
      ),
    ).toBe(0);
    expect(
      getNonRoomAreaSqm(
        { areaSqm: -5, legacyPercentOfGross: 10 },
        100,
      ),
    ).toBe(10);
    expect(
      getNonRoomAreaSqm(
        { areaSqm: Number.NaN, legacyPercentOfGross: 10 },
        100,
      ),
    ).toBe(10);
  });

  it("sanitises non-finite inputs", () => {
    expect(getNonRoomAreaSqm({ areaSqm: -10 }, 100)).toBe(0);
    expect(
      getNonRoomAreaSqm(
        { areaSqm: 0, legacyPercentOfGross: -20 },
        100,
      ),
    ).toBe(0);
    expect(
      getNonRoomAreaSqm(
        { areaSqm: 0, legacyPercentOfGross: 20 },
        Number.NaN,
      ),
    ).toBe(0);
  });
});

describe("calculateFloorNonRoomSummary", () => {
  it("returns unconfigured bounds when the layout area is missing", () => {
    const summary = calculateFloorNonRoomSummary(
      makeFloor({
        grossAreaSqm: 0,
        nonRoomAreas: [
          { id: "line-1", label: "Corridors", areaSqm: 20 },
        ],
      }),
      80,
    );

    expect(summary).toEqual({
      totalPercent: null,
      isLayoutConfigured: false,
      definedAreaSqm: 20,
      actualUnallocatedAreaSqm: null,
      actualNonRoomPercent: null,
      overAllocatedAreaSqm: 0,
      differenceAreaSqm: null,
      suggestedGrossAreaSqm: 100,
    });
  });

  it("derives percentages, differences and the suggested layout area", () => {
    const summary = calculateFloorNonRoomSummary(
      makeFloor({
        grossAreaSqm: 100,
        nonRoomAreas: [
          { id: "line-1", label: "Corridors", areaSqm: 15 },
          {
            id: "line-2",
            label: "Legacy service",
            areaSqm: 0,
            legacyPercentOfGross: 5,
          },
        ],
      }),
      80,
    );

    expect(summary).toEqual({
      totalPercent: 20,
      isLayoutConfigured: true,
      definedAreaSqm: 20,
      actualUnallocatedAreaSqm: 20,
      actualNonRoomPercent: 20,
      overAllocatedAreaSqm: 0,
      differenceAreaSqm: 0,
      suggestedGrossAreaSqm: 100,
    });
  });

  it("reports over-allocated floors and changes suggested area with lines", () => {
    const overAllocated = calculateFloorNonRoomSummary(
      makeFloor({
        grossAreaSqm: 100,
        nonRoomAreas: [
          { id: "line-1", label: "Corridors", areaSqm: 30 },
        ],
      }),
      120,
    );
    expect(overAllocated).toMatchObject({
      totalPercent: 30,
      definedAreaSqm: 30,
      actualUnallocatedAreaSqm: 0,
      actualNonRoomPercent: 0,
      overAllocatedAreaSqm: 20,
      differenceAreaSqm: 30,
      suggestedGrossAreaSqm: 150,
    });

    const fixedArea = calculateFloorNonRoomSummary(
      makeFloor({
        grossAreaSqm: 200,
        nonRoomAreas: [
          { id: "line-1", label: "Corridors", areaSqm: 30 },
        ],
      }),
      80,
    );
    expect(fixedArea.totalPercent).toBe(15);
    expect(fixedArea.suggestedGrossAreaSqm).toBe(110);
    expect(fixedArea.differenceAreaSqm).toBe(-90);
  });

  it("returns an empty suggested area when nothing is planned", () => {
    const summary = calculateFloorNonRoomSummary(
      makeFloor({ grossAreaSqm: 0, nonRoomAreas: [] }),
      0,
    );
    expect(summary.definedAreaSqm).toBe(0);
    expect(summary.suggestedGrossAreaSqm).toBeNull();
    expect(summary.totalPercent).toBeNull();
  });
});
