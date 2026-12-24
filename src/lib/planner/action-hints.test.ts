import { describe, expect, it } from "vitest";

import { deriveActionHints } from "./action-hints";

import {
  makeBuildingPlan,
  makeFloor,
  makeRoom,
  makeSite,
} from "../../../tests/factories/planner";
import { makeStaffingCatalog } from "../../../tests/fixtures/catalog";

describe("deriveActionHints", () => {
  it("lists setup gaps for an empty plan", () => {
    const hints = deriveActionHints(makeBuildingPlan(), makeStaffingCatalog());
    expect(hints.map((hint) => hint.id)).toEqual([
      "hint-site-limits",
      "hint-layout-floor-ground",
      "hint-first-rooms",
    ]);
    expect(hints[1]?.title).toBe("Set the layout area for Ground floor");
  });

  it("reports unequipped rooms, missing services and site overruns", () => {
    const building = makeBuildingPlan({
      site: makeSite({
        landAreaSqm: 1000,
        footprintPercent: 10,
        allowedFloorCount: 1,
        futureExtensionPercent: 10,
      }),
      floors: [
        makeFloor({ id: "floor-ground", grossAreaSqm: 150 }),
        makeFloor({
          id: "floor-parking",
          name: "Parking",
          kind: "parking",
          grossAreaSqm: 1200,
        }),
      ],
      rooms: [
        makeRoom({ id: "room-1", name: "Room one" }),
        makeRoom({ id: "room-2", name: "Room two" }),
      ],
    });

    const hints = deriveActionHints(building, makeStaffingCatalog());
    expect(hints.map((hint) => hint.id)).toEqual([
      "hint-equip-rooms",
      "hint-services",
      "hint-footprint",
      "hint-land-area",
      "hint-building-area",
      "hint-review",
    ]);
    expect(hints[0]?.title).toBe("Equip 2 rooms");
    expect(hints[2]?.detail).toContain("1 ground or upper floor exceeds");
    expect(hints[3]?.detail).toContain("1 parking or basement floor exceeds");
  });

  it("uses singular wording and clears resolved hints", () => {
    const building = makeBuildingPlan({
      site: makeSite({
        landAreaSqm: 1000,
        footprintPercent: 20,
        allowedFloorCount: 2,
        futureExtensionPercent: 10,
      }),
      floors: [
        makeFloor({
          id: "floor-ground",
          grossAreaSqm: 120,
          nonRoomAreas: [{ id: "n1", label: "Corridors", areaSqm: 20 }],
        }),
        makeFloor({
          id: "floor-upper",
          name: "Upper floor",
          level: 1,
          kind: "upper",
          grossAreaSqm: 100,
        }),
      ],
      rooms: [
        makeRoom({
          id: "room-1",
          name: "Room one",
          assets: [{ id: "a1", assetId: "monitor", quantity: 1 }],
          services: [{ id: "s1", serviceId: "ct-scan" }],
        }),
      ],
    });

    expect(deriveActionHints(building, makeStaffingCatalog())).toEqual([
      {
        id: "hint-review",
        title: "Review the bill of materials",
        detail:
          "Confirm quantities, setup priorities and the preliminary cost estimate before sharing.",
      },
    ]);

    const oneOver = deriveActionHints(
      makeBuildingPlan({
        site: makeSite({
          landAreaSqm: 100,
          footprintPercent: 20,
          allowedFloorCount: 1,
        }),
        floors: [
          makeFloor({
            grossAreaSqm: 140,
            kind: "parking",
          }),
        ],
      }),
      makeStaffingCatalog(),
    );
    expect(oneOver.map((hint) => hint.title)).toContain(
      "Review parking or basement floors over the land area",
    );
    expect(
      oneOver.find((hint) => hint.id === "hint-land-area")?.detail,
    ).toContain("1 parking or basement floor exceeds");
  });

  it("skips service hints outside healthcare", () => {
    const building = makeBuildingPlan({
      site: makeSite({
        landAreaSqm: 1000,
        footprintPercent: 20,
        allowedFloorCount: 2,
      }),
      floors: [makeFloor({ grossAreaSqm: 100 })],
      rooms: [
        makeRoom({
          assets: [{ id: "a1", assetId: "monitor", quantity: 1 }],
        }),
      ],
    });

    const hospital = deriveActionHints(building, makeStaffingCatalog());
    expect(hospital.map((hint) => hint.id)).toContain("hint-services");

    const hotel = deriveActionHints(
      building,
      makeStaffingCatalog({ vertical: "hospitality" }),
    );
    expect(hotel.map((hint) => hint.id)).toEqual(["hint-review"]);
  });
});
