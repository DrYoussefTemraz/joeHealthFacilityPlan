import { describe, expect, it } from "vitest";

import { FULL_TIME_WEEK_HOURS, summarizeStaffing } from "@/lib/planner/staffing";

import { makeStaffingCatalog } from "../../../tests/fixtures/catalog";
import { makeBuildingPlan, makeFloor, makeRoom } from "../../../tests/factories/planner";

describe("summarizeStaffing", () => {
  it("returns an empty summary for a building without rooms or manual departments", () => {
    const summary = summarizeStaffing(
      makeBuildingPlan(),
      makeStaffingCatalog(),
    );

    expect(summary.departments).toEqual([]);
    expect(summary.departmentCount).toBe(0);
    expect(summary.totalHeadcount).toBe(0);
    expect(summary.totalFte).toBe(0);
    expect(summary.unassignedRooms).toEqual([]);
    expect(summary.availableDepartments.map((department) => department.id)).toEqual([
      "dept-clinical",
      "dept-support",
    ]);
  });

  it("auto-exposes departments from placed rooms and computes FTE from shift lines", () => {
    const catalog = makeStaffingCatalog();
    const building = makeBuildingPlan({
      floors: [
        makeFloor({ id: "floor-1", name: "Level 1", level: 1, kind: "upper" }),
        makeFloor({ id: "floor-ground", name: "Ground floor", level: 0 }),
      ],
      rooms: [
        makeRoom({
          id: "room-er-ground",
          templateId: "room-er",
          name: "ER ground",
          floorId: "floor-ground",
        }),
        makeRoom({
          id: "room-er-upper",
          templateId: "room-er",
          name: "ER upper",
          floorId: "floor-1",
        }),
        makeRoom({
          id: "room-office",
          templateId: "room-office",
          name: "Office",
          floorId: "floor-ground",
        }),
      ],
    });

    const summary = summarizeStaffing(building, catalog);
    expect(summary.vertical).toBe("healthcare");
    expect(summary.departments.map((department) => department.departmentId)).toEqual([
      "dept-clinical",
      "dept-support",
    ]);

    const clinical = summary.departments[0];
    expect(clinical.roomCount).toBe(2);
    expect(clinical.rooms.map((room) => room.roomName)).toEqual([
      "ER ground",
      "ER upper",
    ]);
    expect(clinical.rooms.every((room) => room.usesTemplateDefault)).toBe(true);
    expect(clinical.rooms[0].floorName).toBe("Ground floor");
    expect(clinical.rooms[0].templateDefaultDepartmentName).toBe(
      "Emergency clinical",
    );
    expect(clinical.headcount).toBe(6);
    expect(clinical.medicalHeadcount).toBe(6);
    expect(clinical.nonMedicalHeadcount).toBe(0);
    // 2 × 12 × 7 + 4 × 12 × 3 = 168 + 144 = 312 hours → 6.5 FTE
    expect(clinical.weeklyHours).toBe(312);
    expect(clinical.fte).toBeCloseTo(312 / FULL_TIME_WEEK_HOURS);
    expect(clinical.roles.map((role) => role.roleName)).toEqual([
      "Emergency physician",
      "Emergency nurse",
    ]);
    expect(clinical.roles[0].lines[0]).toMatchObject({
      lineId: "line-doc-day",
      staffCount: 2,
      baselineStaffCount: 2,
      isOverridden: false,
      weeklyHours: 168,
      fte: 3.5,
    });

    const support = summary.departments[1];
    expect(support.roomCount).toBe(1);
    expect(support.headcount).toBe(1);
    expect(support.medicalHeadcount).toBe(0);
    expect(support.nonMedicalHeadcount).toBe(1);
    expect(support.weeklyHours).toBe(40);
    expect(support.fte).toBeCloseTo(40 / 48);

    expect(summary.departmentCount).toBe(2);
    expect(summary.roomCount).toBe(3);
    expect(summary.unassignedRoomCount).toBe(0);
    expect(summary.totalHeadcount).toBe(7);
    expect(summary.totalWeeklyHours).toBe(352);
    expect(summary.totalFte).toBeCloseTo(352 / 48);
    expect(summary.medicalHeadcount).toBe(6);
    expect(summary.nonMedicalHeadcount).toBe(1);
    expect(summary.availableDepartments).toEqual([]);
  });

  it("reports unassigned rooms and supports manual departments without rooms", () => {
    const catalog = makeStaffingCatalog();
    const building = makeBuildingPlan({
      rooms: [
        makeRoom({
          id: "room-triage",
          templateId: "room-unassigned",
          name: "Triage",
          floorId: "floor-ground",
        }),
      ],
      staffing: {
        includedDepartmentIds: ["dept-support", "dept-unknown", "dept-support"],
        lineStaffCounts: {},
      },
    });

    const summary = summarizeStaffing(building, catalog);
    expect(summary.unassignedRoomCount).toBe(1);
    expect(summary.unassignedRooms.map((room) => room.roomName)).toEqual([
      "Triage",
    ]);
    expect(summary.unassignedRooms[0].usesTemplateDefault).toBe(true);
    expect(summary.departmentCount).toBe(1);
    expect(summary.roomCount).toBe(0);
    expect(summary.departments[0].departmentId).toBe("dept-support");
    expect(summary.departments[0].isManuallyIncluded).toBe(true);
    expect(summary.departments[0].roomCount).toBe(0);
    expect(summary.departments[0].headcount).toBe(1);
    expect(summary.includedDepartmentCount).toBe(1);
    expect(summary.availableDepartments.map((department) => department.id)).toEqual([
      "dept-clinical",
    ]);
  });

  it("moves rooms between departments when a room override is set", () => {
    const catalog = makeStaffingCatalog();
    const building = makeBuildingPlan({
      rooms: [
        makeRoom({
          id: "room-er",
          templateId: "room-er",
          name: "ER",
          staffingDepartmentId: "dept-support",
        }),
      ],
    });

    const summary = summarizeStaffing(building, catalog);
    expect(summary.departments.map((department) => department.departmentId)).toEqual([
      "dept-support",
    ]);
    const support = summary.departments[0];
    expect(support.rooms[0]).toMatchObject({
      roomId: "room-er",
      usesTemplateDefault: false,
      templateDefaultDepartmentName: "Emergency clinical",
    });
    expect(summary.unassignedRoomCount).toBe(0);
  });

  it("keeps unassigned rooms sorted by floor level and then room name", () => {
    const catalog = makeStaffingCatalog();
    const building = makeBuildingPlan({
      floors: [
        makeFloor({ id: "floor-1", name: "Level 1", level: 1, kind: "upper" }),
        makeFloor({ id: "floor-ground", name: "Ground floor", level: 0 }),
      ],
      rooms: [
        makeRoom({
          id: "room-b",
          templateId: "room-unassigned",
          name: "Bravo",
          floorId: "floor-1",
        }),
        makeRoom({
          id: "room-z",
          templateId: "room-unassigned",
          name: "Zulu",
          floorId: "floor-ground",
        }),
        makeRoom({
          id: "room-a",
          templateId: "room-unassigned",
          name: "Alpha",
          floorId: "floor-ground",
        }),
      ],
    });

    const summary = summarizeStaffing(building, catalog);
    expect(summary.unassignedRooms.map((room) => room.roomName)).toEqual([
      "Alpha",
      "Zulu",
      "Bravo",
    ]);
  });

  it("applies line staff overrides, including zero, and reports override state", () => {
    const catalog = makeStaffingCatalog();
    const baseBuilding = makeBuildingPlan({
      rooms: [
        makeRoom({ id: "room-er", templateId: "room-er", floorId: "floor-ground" }),
        makeRoom({
          id: "room-office",
          templateId: "room-office",
          floorId: "floor-ground",
        }),
      ],
    });

    const overridden = summarizeStaffing(
      {
        ...baseBuilding,
        staffing: {
          includedDepartmentIds: [],
          lineStaffCounts: {
            "line-doc-day": 0,
            "line-admin-day": 2,
            "unknown-line": 99,
            "line-nurse-day": Number.NaN,
          },
        },
      },
      catalog,
    );

    const clinical = overridden.departments.find(
      (department) => department.departmentId === "dept-clinical",
    )!;
    expect(clinical.hasOverrides).toBe(true);
    expect(clinical.headcount).toBe(4);
    expect(clinical.weeklyHours).toBe(144);
    const doctorRole = clinical.roles.find(
      (role) => role.roleId === "role-doctor",
    )!;
    expect(doctorRole.headcount).toBe(0);
    expect(doctorRole.lines[0]).toMatchObject({
      staffCount: 0,
      baselineStaffCount: 2,
      isOverridden: true,
      weeklyHours: 0,
      fte: 0,
    });
    const nurseRole = clinical.roles.find(
      (role) => role.roleId === "role-nurse",
    )!;
    expect(nurseRole.lines[0].isOverridden).toBe(false);
    expect(nurseRole.lines[0].staffCount).toBe(4);

    const support = overridden.departments.find(
      (department) => department.departmentId === "dept-support",
    )!;
    expect(support.headcount).toBe(2);
    expect(support.weeklyHours).toBe(80);
    expect(support.hasOverrides).toBe(true);

    expect(overridden.totalHeadcount).toBe(6);
    expect(overridden.totalWeeklyHours).toBe(224);
    expect(overridden.totalFte).toBeCloseTo(224 / 48);

    const reset = summarizeStaffing(
      {
        ...baseBuilding,
        staffing: {
          includedDepartmentIds: [],
          lineStaffCounts: { "line-nurse-day": 4, "unknown-line": 99 },
        },
      },
      catalog,
    );
    const resetClinical = reset.departments.find(
      (department) => department.departmentId === "dept-clinical",
    )!;
    expect(resetClinical.headcount).toBe(6);
    expect(resetClinical.roles.find((role) => role.roleId === "role-nurse")?.lines[0])
      .toMatchObject({ staffCount: 4, baselineStaffCount: 4, isOverridden: true });
  });

  it("clamps negative overrides to zero and ignores non-finite values", () => {
    const catalog = makeStaffingCatalog();
    const building = makeBuildingPlan({
      rooms: [makeRoom({ id: "room-er", templateId: "room-er" })],
      staffing: {
        includedDepartmentIds: [],
        lineStaffCounts: {
          "line-doc-day": -4,
          "line-nurse-day": Number.POSITIVE_INFINITY,
        },
      },
    });

    const summary = summarizeStaffing(building, catalog);
    const clinical = summary.departments[0];
    expect(clinical.headcount).toBe(4);
    expect(clinical.roles[0].lines[0].staffCount).toBe(0);
    expect(clinical.roles[0].lines[0].isOverridden).toBe(true);
    expect(clinical.roles[1].lines[0].staffCount).toBe(4);
    expect(clinical.roles[1].lines[0].isOverridden).toBe(false);
  });
});
