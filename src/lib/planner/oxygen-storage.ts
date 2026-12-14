import type { FloorKind } from "../types";

export const OXYGEN_CYLINDER_TEMPLATE_ID = "medical-gas-storage";
export const OXYGEN_TANK_TEMPLATE_ID = "oxygen-bulk-storage";
export const OXYGEN_TANK_FIXED_VOLUME_L = 5_000;
export const DEFAULT_OXYGEN_TANK_VOLUME_L = 3_000;
export const DEFAULT_EXTERNAL_OXYGEN_VOLUME_L = 6_000;
export const DEFAULT_EXTERNAL_OXYGEN_AREA_SQM = 30;
export const EXTERNAL_OXYGEN_TANK_LOCATION_ID = "external-oxygen-tank";

/**
 * Fixed equipment recommended for the external oxygen compound. Assets are
 * resolved from the planner catalog so costs stay in the priced asset tables.
 */
export const EXTERNAL_OXYGEN_TANK_SETUP: ReadonlyArray<{
  assetId: string;
  quantity: number;
}> = [
  { assetId: "oxygen-bulk-tank", quantity: 1 },
  { assetId: "medical-gas-alarm-panel", quantity: 1 },
];

export type OxygenStoragePlacement =
  | "cylinder"
  | "unset"
  | "portable"
  | "fixed"
  | "external";

export interface OxygenStorageRule {
  placement: OxygenStoragePlacement;
  label: string;
  detail: string;
  allowedFloorKinds: FloorKind[];
}

const GROUND_OR_BASEMENT: FloorKind[] = ["ground", "basement"];
const GROUND_ONLY: FloorKind[] = ["ground"];
const NO_INDOOR_FLOOR: FloorKind[] = [];

/**
 * The specialist rule:
 * - tanks under 5,000 L are portable and allowed on ground or basement,
 * - exactly 5,000 L is a fixed ground-floor-only tank,
 * - above 5,000 L must be outside in the site oxygen compound.
 */
export function getOxygenTankRule(
  volumeL: number | undefined | null,
): OxygenStorageRule {
  const volume =
    typeof volumeL === "number" && Number.isFinite(volumeL)
      ? Math.max(0, volumeL)
      : 0;

  if (volume <= 0) {
    return {
      placement: "unset",
      label: "Tank volume not set",
      detail:
        "Enter the tank volume to apply the oxygen storage placement rule.",
      allowedFloorKinds: GROUND_OR_BASEMENT,
    };
  }

  if (volume < OXYGEN_TANK_FIXED_VOLUME_L) {
    return {
      placement: "portable",
      label: "Portable tank · under 5,000 L",
      detail:
        "Portable oxygen tanks are allowed on ground and basement floors.",
      allowedFloorKinds: GROUND_OR_BASEMENT,
    };
  }

  if (volume === OXYGEN_TANK_FIXED_VOLUME_L) {
    return {
      placement: "fixed",
      label: "Fixed tank · 5,000 L",
      detail:
        "Fixed 5,000 L oxygen tanks are allowed on the ground floor only.",
      allowedFloorKinds: GROUND_ONLY,
    };
  }

  return {
    placement: "external",
    label: "Bulk tank · over 5,000 L",
    detail:
      "Tanks above 5,000 L must be located in the external oxygen compound on the land area.",
    allowedFloorKinds: NO_INDOOR_FLOOR,
  };
}

export function getOxygenStorageRule(
  templateId: string,
  volumeL?: number,
): OxygenStorageRule | null {
  if (templateId === OXYGEN_CYLINDER_TEMPLATE_ID) {
    return {
      placement: "cylinder",
      label: "Cylinder storage · ground or basement",
      detail:
        "Medical gas cylinder storage is allowed on ground and basement floors.",
      allowedFloorKinds: GROUND_OR_BASEMENT,
    };
  }

  if (templateId === OXYGEN_TANK_TEMPLATE_ID) {
    return getOxygenTankRule(volumeL);
  }

  return null;
}

export function getOxygenRoomAllowedFloorKinds(
  templateId: string,
  volumeL?: number,
): FloorKind[] | null {
  return getOxygenStorageRule(templateId, volumeL)?.allowedFloorKinds ?? null;
}

export function isOxygenStorageTemplate(templateId: string): boolean {
  return (
    templateId === OXYGEN_CYLINDER_TEMPLATE_ID ||
    templateId === OXYGEN_TANK_TEMPLATE_ID
  );
}
