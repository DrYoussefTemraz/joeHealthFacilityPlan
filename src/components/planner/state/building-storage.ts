import type { BuildingPlan } from "@/lib/types";

import {
  migrateBuildingPlan,
  STORAGE_VERSION,
  SUPPORTED_STORAGE_VERSIONS,
} from "./building-migrations";

export function readStoredBuilding(storageKey: string): BuildingPlan | null {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as {
      version?: number;
      building?: unknown;
    };

    if (
      typeof parsed.version !== "number" ||
      !SUPPORTED_STORAGE_VERSIONS.has(parsed.version)
    ) {
      return null;
    }

    return migrateBuildingPlan(parsed.building, parsed.version);
  } catch {
    // A corrupt saved plan should never block the planner from opening.
    return null;
  }
}

export function clearStoredBuilding(storageKey: string): void {
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Storage can be unavailable in private browsing; there is nothing to clear.
  }
}

export function writeStoredBuilding(
  storageKey: string,
  building: BuildingPlan,
): void {
  try {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({ version: STORAGE_VERSION, building }),
    );
  } catch {
    // Storage can be unavailable in private browsing; the tool still works.
  }
}
