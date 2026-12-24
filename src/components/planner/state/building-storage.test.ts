import { describe, expect, it, vi } from "vitest";

import {
  clearStoredBuilding,
  readStoredBuilding,
  writeStoredBuilding,
} from "@/components/planner/state/building-storage";
import { STORAGE_VERSION } from "@/components/planner/state/building-migrations";

import { makeBuildingPlan, makeRoom } from "../../../../tests/factories/planner";

const KEY = "joehealthplan.test.storage";

function storedRaw(value: unknown): string {
  return JSON.stringify(value);
}

describe("building storage", () => {
  it("returns null when nothing is stored or storage throws", () => {
    window.localStorage.removeItem(KEY);
    expect(readStoredBuilding(KEY)).toBeNull();

    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readStoredBuilding(KEY)).toBeNull();
  });

  it("writes the current version and reads it back through migrations", () => {
    const plan = makeBuildingPlan({
      name: "Saved plan",
      rooms: [makeRoom({ id: "room-1" })],
    });
    writeStoredBuilding(KEY, plan);

    const raw = window.localStorage.getItem(KEY);
    expect(JSON.parse(raw ?? "{}")).toMatchObject({
      version: STORAGE_VERSION,
      building: { name: "Saved plan" },
    });
    expect(readStoredBuilding(KEY)).toEqual(plan);
  });

  it("migrates supported older stored versions", () => {
    window.localStorage.setItem(
      KEY,
      storedRaw({
        version: 2,
        building: {
          name: "Older plan",
          floors: [
            {
              id: "g",
              name: "Ground",
              level: 0,
              kind: "ground",
              nonRoomAreas: [],
            },
          ],
          rooms: [
            {
              id: "r1",
              templateId: "burn-unit-room",
              name: "Burn",
              floorId: "g",
              areaSqm: 20,
              serviceDepartmentCode: "ICU",
              assets: [],
              services: [],
            },
          ],
        },
      }),
    );

    const plan = readStoredBuilding(KEY);
    expect(plan?.name).toBe("Older plan");
    expect(plan?.staffing).toEqual({
      includedDepartmentIds: [],
      lineStaffCounts: {},
    });
    expect(plan?.rooms[0]?.serviceDepartmentCode).toBeUndefined();
  });

  it("rejects unsupported versions, malformed JSON and invalid plans", () => {
    window.localStorage.setItem(
      KEY,
      storedRaw({ version: 0, building: makeBuildingPlan() }),
    );
    expect(readStoredBuilding(KEY)).toBeNull();

    window.localStorage.setItem(KEY, "{not json");
    expect(readStoredBuilding(KEY)).toBeNull();

    window.localStorage.setItem(KEY, storedRaw({ version: STORAGE_VERSION }));
    expect(readStoredBuilding(KEY)).toBeNull();

    window.localStorage.setItem(
      KEY,
      storedRaw({ version: STORAGE_VERSION, building: { name: "Broken" } }),
    );
    expect(readStoredBuilding(KEY)).toBeNull();
  });

  it("clears storage and swallows write/remove failures", () => {
    writeStoredBuilding(KEY, makeBuildingPlan());
    clearStoredBuilding(KEY);
    expect(window.localStorage.getItem(KEY)).toBeNull();

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(() => writeStoredBuilding(KEY, makeBuildingPlan())).not.toThrow();

    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => clearStoredBuilding(KEY)).not.toThrow();
  });
});
