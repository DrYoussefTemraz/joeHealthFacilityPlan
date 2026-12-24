import { describe, expect, it } from "vitest";

import {
  getAllowedRoomCategoriesForFloor,
  isRoomCategoryAllowedOnFloor,
  isRoomTemplateAllowedOnFloor,
} from "@/lib/planner/floor-rules";
import {
  DEFAULT_OXYGEN_TANK_VOLUME_L,
  getOxygenRoomAllowedFloorKinds,
  getOxygenStorageRule,
  getOxygenTankRule,
  isOxygenStorageTemplate,
  OXYGEN_CYLINDER_TEMPLATE_ID,
  OXYGEN_TANK_FIXED_VOLUME_L,
  OXYGEN_TANK_TEMPLATE_ID,
} from "@/lib/planner/oxygen-storage";
import type { RoomTemplate } from "@/lib/types";

function template(
  id: string,
  category: RoomTemplate["category"],
): Pick<RoomTemplate, "id" | "category"> {
  return { id, category };
}

describe("floor room-category rules", () => {
  it("limits basement rooms by vertical and blocks parking entirely", () => {
    expect(getAllowedRoomCategoriesForFloor("parking", "healthcare")).toEqual([]);
    expect(getAllowedRoomCategoriesForFloor("basement", "healthcare")).toEqual([
      "support-logistics",
      "administrative-staff",
      "plant-engineering",
    ]);
    expect(getAllowedRoomCategoriesForFloor("basement", "hospitality")).toEqual([
      "back-of-house",
      "housekeeping-laundry",
      "administrative-staff",
      "engineering-plant",
    ]);
    expect(getAllowedRoomCategoriesForFloor("basement", "universities")).toEqual([
      "support-logistics",
      "administrative-staff",
      "plant-engineering",
    ]);
    expect(getAllowedRoomCategoriesForFloor("ground", "healthcare")).toBeNull();
    expect(getAllowedRoomCategoriesForFloor("upper", "hospitality")).toBeNull();
  });

  it("allows categories by floor kind", () => {
    expect(isRoomCategoryAllowedOnFloor("basement", "healthcare", "laboratory-pathology")).toBe(
      false,
    );
    expect(isRoomCategoryAllowedOnFloor("basement", "healthcare", "plant-engineering")).toBe(
      true,
    );
    expect(isRoomCategoryAllowedOnFloor("ground", "healthcare", "inpatient")).toBe(
      true,
    );
    expect(isRoomCategoryAllowedOnFloor("parking", "hospitality", "guest-rooms")).toBe(
      false,
    );
  });
});

describe("oxygen storage placement rules", () => {
  it("classifies tank volumes at 5,000 L boundaries", () => {
    expect(getOxygenTankRule(undefined).placement).toBe("unset");
    expect(getOxygenTankRule(0).allowedFloorKinds).toEqual(["ground", "basement"]);
    expect(getOxygenTankRule(3000)).toMatchObject({
      placement: "portable",
      allowedFloorKinds: ["ground", "basement"],
    });
    expect(getOxygenTankRule(OXYGEN_TANK_FIXED_VOLUME_L)).toMatchObject({
      placement: "fixed",
      allowedFloorKinds: ["ground"],
    });
    expect(getOxygenTankRule(6000)).toMatchObject({
      placement: "external",
      allowedFloorKinds: [],
    });
  });

  it("returns cylinder and tank storage rules by template id", () => {
    expect(getOxygenStorageRule(OXYGEN_CYLINDER_TEMPLATE_ID)).toMatchObject({
      placement: "cylinder",
      allowedFloorKinds: ["ground", "basement"],
    });
    expect(getOxygenStorageRule(OXYGEN_TANK_TEMPLATE_ID, 3000)?.placement).toBe(
      "portable",
    );
    expect(getOxygenStorageRule("room-er")).toBeNull();
    expect(getOxygenRoomAllowedFloorKinds("room-er")).toBeNull();
    expect(getOxygenRoomAllowedFloorKinds(OXYGEN_TANK_TEMPLATE_ID, 5000)).toEqual([
      "ground",
    ]);
    expect(isOxygenStorageTemplate(OXYGEN_CYLINDER_TEMPLATE_ID)).toBe(true);
    expect(isOxygenStorageTemplate(OXYGEN_TANK_TEMPLATE_ID)).toBe(true);
    expect(isOxygenStorageTemplate("room-er")).toBe(false);
  });

  it("combines category and room-specific floor placement", () => {
    const cylinder = template(
      OXYGEN_CYLINDER_TEMPLATE_ID,
      "support-logistics",
    );
    expect(isRoomTemplateAllowedOnFloor(cylinder, "ground", "healthcare")).toBe(
      true,
    );
    expect(isRoomTemplateAllowedOnFloor(cylinder, "basement", "healthcare")).toBe(
      true,
    );
    expect(isRoomTemplateAllowedOnFloor(cylinder, "upper", "healthcare")).toBe(
      false,
    );

    const tank = template(OXYGEN_TANK_TEMPLATE_ID, "support-logistics");
    expect(
      isRoomTemplateAllowedOnFloor(
        tank,
        "basement",
        "healthcare",
        DEFAULT_OXYGEN_TANK_VOLUME_L,
      ),
    ).toBe(true);
    expect(
      isRoomTemplateAllowedOnFloor(tank, "upper", "healthcare", 3000),
    ).toBe(false);
    expect(isRoomTemplateAllowedOnFloor(tank, "ground", "healthcare", 5000)).toBe(
      true,
    );
    expect(
      isRoomTemplateAllowedOnFloor(tank, "basement", "healthcare", 5000),
    ).toBe(false);
    expect(isRoomTemplateAllowedOnFloor(tank, "ground", "healthcare", 6000)).toBe(
      false,
    );

    const inpatient = template("room-er", "inpatient");
    expect(
      isRoomTemplateAllowedOnFloor(inpatient, "basement", "healthcare"),
    ).toBe(false);
    expect(isRoomTemplateAllowedOnFloor(inpatient, "ground", "healthcare")).toBe(
      true,
    );
  });
});
