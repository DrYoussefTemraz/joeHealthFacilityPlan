import type { FloorKind, PlannerVertical, RoomCategory, RoomTemplate } from "../types";
import { getOxygenRoomAllowedFloorKinds } from "./oxygen-storage";

/**
 * Basement floors are limited to the back-of-house functions that normally sit
 * below grade. Ground and upper floors accept the full catalog.
 *
 * Keep this in one place so the picker, the floor-type guard and a future
 * admin-managed rule set all read the same source.
 */
const BASEMENT_ROOM_CATEGORIES: Record<
  PlannerVertical,
  RoomCategory[]
> = {
  healthcare: [
    "support-logistics",
    "administrative-staff",
    "plant-engineering",
  ],
  hospitality: [
    "back-of-house",
    "housekeeping-laundry",
    "administrative-staff",
    "engineering-plant",
  ],
  universities: [
    "support-logistics",
    "administrative-staff",
    "plant-engineering",
  ],
};

/**
 * Room categories allowed on a floor type.
 *
 * `null` means every room category in the vertical is allowed. An empty array
 * means the floor does not accept rooms at all, which is the parking case.
 */
export function getAllowedRoomCategoriesForFloor(
  kind: FloorKind,
  vertical: PlannerVertical,
): RoomCategory[] | null {
  if (kind === "parking") {
    return [];
  }
  if (kind === "basement") {
    return BASEMENT_ROOM_CATEGORIES[vertical];
  }
  return null;
}

export function isRoomCategoryAllowedOnFloor(
  kind: FloorKind,
  vertical: PlannerVertical,
  category: RoomCategory,
): boolean {
  const allowed = getAllowedRoomCategoriesForFloor(kind, vertical);
  return allowed === null || allowed.includes(category);
}

/**
 * Room-specific placement rules sit on top of the category rules. Oxygen
 * storage is the first case: cylinders and portable tanks are limited to
 * ground/basement, and larger tanks have volume-dependent rules.
 */
export function isRoomTemplateAllowedOnFloor(
  template: Pick<RoomTemplate, "id" | "category">,
  kind: FloorKind,
  vertical: PlannerVertical,
  oxygenTankVolumeL?: number,
): boolean {
  if (
    !isRoomCategoryAllowedOnFloor(kind, vertical, template.category)
  ) {
    return false;
  }

  const allowedKinds = getOxygenRoomAllowedFloorKinds(
    template.id,
    oxygenTankVolumeL,
  );
  return allowedKinds === null || allowedKinds.includes(kind);
}
