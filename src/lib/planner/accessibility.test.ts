import { describe, expect, it } from "vitest";

import {
  assertValidAccessibilityCatalog,
  getRoomBathroomType,
  hasAccessibleBathroom,
  hasEnsuiteBathroom,
  isRoomAccessible,
  summarizeAccessibility,
} from "@/lib/planner/accessibility";

import {
  makeBuildingPlan,
  makeCatalog,
  makeFloor,
  makeRoom,
  makeRoomTemplate,
} from "../../../tests/factories/planner";

function catalogWith(
  templates: ReturnType<typeof makeRoomTemplate>[],
  vertical: "healthcare" | "hospitality" | "universities" = "healthcare",
) {
  return makeCatalog(vertical, { roomTemplates: templates });
}

describe("room bathroom and accessibility resolution", () => {
  it("prefers room overrides and falls back to the template", () => {
    const template = makeRoomTemplate({
      bathroomType: "ensuite",
      accessible: true,
      accessibleBathroom: false,
    });

    expect(getRoomBathroomType({ bathroomType: "accessible-ensuite" }, template)).toBe(
      "accessible-ensuite",
    );
    expect(getRoomBathroomType({ bathroomType: undefined }, template)).toBe(
      "ensuite",
    );
    expect(getRoomBathroomType({}, {})).toBe("none");

    expect(isRoomAccessible({ accessible: false }, template)).toBe(false);
    expect(isRoomAccessible({}, template)).toBe(true);
    expect(isRoomAccessible({}, {})).toBe(false);

    expect(hasAccessibleBathroom({ accessibleBathroom: true }, template)).toBe(
      true,
    );
    expect(hasAccessibleBathroom({}, template)).toBe(false);
    expect(hasAccessibleBathroom({}, {})).toBe(false);
  });

  it("treats ensuite and accessible-ensuite as ensuite bathrooms", () => {
    expect(hasEnsuiteBathroom("ensuite")).toBe(true);
    expect(hasEnsuiteBathroom("accessible-ensuite")).toBe(true);
    expect(hasEnsuiteBathroom("shared-block")).toBe(false);
    expect(hasEnsuiteBathroom("none")).toBe(false);
  });
});

describe("accessibility catalog validation", () => {
  const validTemplate = () =>
    makeRoomTemplate({
      id: "room-1",
      bathroomType: "accessible-ensuite",
      accessibleBathroom: true,
      accessible: true,
      patientBeds: 1,
    });

  it("accepts a valid healthcare catalog", () => {
    expect(() =>
      assertValidAccessibilityCatalog(catalogWith([validTemplate()])),
    ).not.toThrow();
  });

  it("rejects an accessible ensuite that is not marked accessible", () => {
    const template = validTemplate();
    template.accessibleBathroom = false;
    expect(() => assertValidAccessibilityCatalog(catalogWith([template]))).toThrow(
      /accessible ensuite but is not marked as an accessible bathroom/,
    );
  });

  it("rejects catalogs without an accessible bathroom/restroom", () => {
    const template = makeRoomTemplate({
      bathroomType: "ensuite",
      accessibleBathroom: false,
      accessible: true,
    });
    expect(() => assertValidAccessibilityCatalog(catalogWith([template]))).toThrow(
      /needs at least one accessible bathroom or accessible restroom block/,
    );
  });

  it("rejects catalogs without an accessible room", () => {
    const template = makeRoomTemplate({
      bathroomType: "accessible-ensuite",
      accessibleBathroom: true,
      accessible: false,
    });
    expect(() => assertValidAccessibilityCatalog(catalogWith([template]))).toThrow(
      /needs at least one accessible room/,
    );
  });

  it("enforces seat/bed exclusivity per vertical", () => {
    const invalidBathroomType = {
      ...validTemplate(),
      bathroomType: "invalid" as never,
    };
    expect(() =>
      assertValidAccessibilityCatalog(catalogWith([invalidBathroomType])),
    ).toThrow(/invalid bathroom type/);

    const negativeSeats = {
      ...validTemplate(),
      defaultStudentSeats: -1,
    };
    expect(() =>
      assertValidAccessibilityCatalog(catalogWith([negativeSeats])),
    ).toThrow(/invalid student seat count/);

    const hospitalWithSeats = {
      ...validTemplate(),
      defaultStudentSeats: 20,
    };
    expect(() =>
      assertValidAccessibilityCatalog(catalogWith([hospitalWithSeats])),
    ).toThrow(/must have 0 student seats/);

    const universityWithBeds = {
      ...validTemplate(),
      vertical: "universities" as const,
      patientBeds: 1,
    };
    expect(() =>
      assertValidAccessibilityCatalog(
        catalogWith([universityWithBeds], "universities"),
      ),
    ).toThrow(/must have patientBeds 0/);

    const universityRoom = {
      ...validTemplate(),
      patientBeds: 0,
      defaultStudentSeats: 30,
    };
    expect(() =>
      assertValidAccessibilityCatalog(
        catalogWith([universityRoom as never], "universities"),
      ),
    ).not.toThrow();
  });
});

describe("summarizeAccessibility", () => {
  function buildingWithTwoRooms() {
    const catalog = catalogWith([
      makeRoomTemplate({
        id: "room-beds",
        name: "Ward",
        category: "inpatient",
        patientBeds: 2,
        bathroomType: "shared-block",
        accessibleBathroom: true,
        accessible: false,
      }),
      makeRoomTemplate({
        id: "room-office",
        name: "Office",
        category: "administrative-staff",
        patientBeds: 0,
        bathroomType: "none",
        accessible: true,
        accessibleBathroom: false,
      }),
    ]);

    const building = makeBuildingPlan({
      rooms: [
        makeRoom({ id: "r1", templateId: "room-beds", name: "Ward 1" }),
        makeRoom({
          id: "r2",
          templateId: "room-office",
          name: "Office 1",
          floorId: "floor-ground",
        }),
        // Missing template is skipped rather than counted
        makeRoom({ id: "r3", templateId: "missing-template" }),
      ],
      floors: [
        makeFloor({ id: "floor-ground", kind: "ground" }),
        makeFloor({
          id: "floor-parking",
          name: "Parking",
          level: -1,
          kind: "parking",
          parkingSpaces: 120,
        }),
      ],
      site: {
        landAreaSqm: 1000,
        footprintPercent: 20,
        allowedFloorCount: 2,
        futureExtensionPercent: 10,
        accessibleParkingSpaces: 3,
      },
    });

    return { building, catalog };
  }

  it("counts bathrooms, accessibility and parking coverage", () => {
    const { building, catalog } = buildingWithTwoRooms();
    const summary = summarizeAccessibility(building, catalog);

    expect(summary.roomCount).toBe(3);
    expect(summary.roomsWithBathroomCount).toBe(1);
    expect(summary.roomsWithoutBathroomCount).toBe(1);
    expect(summary.ensuiteRoomCount).toBe(0);
    expect(summary.accessibleRoomCount).toBe(1);
    expect(summary.accessibleBathroomCount).toBe(1);
    expect(summary.accessibleRestroomBlockCount).toBe(1);
    expect(summary.parkingSpaces).toBe(120);
    expect(summary.recommendedAccessibleParkingSpaces).toBe(3);
    expect(summary.accessibleParkingSpaces).toBe(3);

    const byId = Object.fromEntries(
      summary.checks.map((check) => [check.id, check]),
    );
    expect(byId["accessible-restroom"].status).toBe("ok");
    expect(byId["room-bathrooms"].status).toBe("ok");
    expect(byId["accessible-room"].status).toBe("ok");
    expect(byId["accessible-parking"].status).toBe("ok");
  });

  it("flags missing bathroom provision for occupied rooms and parking shortfall", () => {
    const catalog = catalogWith([
      makeRoomTemplate({
        id: "ward-no-bath",
        category: "inpatient",
        patientBeds: 2,
        bathroomType: "none",
        accessible: false,
        accessibleBathroom: false,
      }),
    ]);
    const building = makeBuildingPlan({
      rooms: [makeRoom({ templateId: "ward-no-bath" })],
      floors: [
        makeFloor({
          id: "parking",
          name: "Parking",
          level: -1,
          kind: "parking",
          parkingSpaces: 100,
        }),
      ],
      site: {
        landAreaSqm: 0,
        footprintPercent: 0,
        allowedFloorCount: 0,
        futureExtensionPercent: 0,
        accessibleParkingSpaces: 1,
      },
    });

    const summary = summarizeAccessibility(building, catalog);
    const byId = Object.fromEntries(
      summary.checks.map((check) => [check.id, check]),
    );
    expect(summary.recommendedAccessibleParkingSpaces).toBe(2);
    expect(byId["accessible-restroom"].status).toBe("attention");
    expect(byId["room-bathrooms"].status).toBe("attention");
    expect(byId["accessible-room"].status).toBe("recommend");
    expect(byId["accessible-parking"].status).toBe("attention");
  });

  it("gives recommendation states for an empty plan with no parking", () => {
    const summary = summarizeAccessibility(
      makeBuildingPlan(),
      catalogWith([]),
    );
    expect(summary.roomCount).toBe(0);
    expect(summary.checks.find((c) => c.id === "accessible-restroom")?.status).toBe(
      "recommend",
    );
    expect(summary.checks.find((c) => c.id === "room-bathrooms")?.status).toBe(
      "recommend",
    );
    expect(summary.checks.find((c) => c.id === "accessible-parking")?.status).toBe(
      "recommend",
    );
  });
});
