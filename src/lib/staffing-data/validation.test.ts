import { describe, expect, it } from "vitest";

import {
  assertValidStaffingCatalog,
  staffingLineFte,
  validateStaffingCatalog,
} from "@/lib/staffing-data/validation";
import type { StaffingCatalogData } from "@/lib/staffing-data/types";
import type { RoomTemplate } from "@/lib/types";

import {
  makeRoomTemplate,
  makeStaffingDepartment,
  makeStaffingLine,
  makeStaffRole,
} from "../../../tests/factories/planner";

function catalog(overrides: Partial<StaffingCatalogData> = {}): StaffingCatalogData {
  return {
    vertical: "healthcare",
    departments: [
      makeStaffingDepartment({ id: "dept-er", name: "Emergency", departmentType: "clinical" }),
    ],
    roles: [
      makeStaffRole({
        id: "role-doctor",
        name: "Doctor",
        discipline: "physician",
        staffType: "medical",
        departmentIds: ["dept-er"],
      }),
    ],
    lines: [
      makeStaffingLine({
        id: "line-1",
        departmentId: "dept-er",
        roleId: "role-doctor",
        staffCount: 2,
        hoursPerShift: 12,
        shiftsPerWeek: 7,
      }),
    ],
    ...overrides,
  };
}

const rooms: RoomTemplate[] = [makeRoomTemplate({ id: "room-er" })];

describe("staffingLineFte", () => {
  it("calculates weekly hours and FTE from 48-hour full time week", () => {
    expect(
      staffingLineFte({ staffCount: 2, hoursPerShift: 12, shiftsPerWeek: 7 }),
    ).toEqual({ weeklyHours: 168, fte: 3.5 });
    expect(
      staffingLineFte({ staffCount: 1, hoursPerShift: 8, shiftsPerWeek: 5 }).fte,
    ).toBeCloseTo(40 / 48);
    expect(
      staffingLineFte({ staffCount: 0, hoursPerShift: 12, shiftsPerWeek: 7 }),
    ).toEqual({ weeklyHours: 0, fte: 0 });
  });
});

describe("validateStaffingCatalog", () => {
  it("accepts a valid catalog and complete room mapping", () => {
    expect(
      validateStaffingCatalog(catalog(), rooms, { "room-er": "dept-er" }),
    ).toEqual([]);
    expect(() =>
      assertValidStaffingCatalog(catalog(), rooms, { "room-er": "dept-er" }),
    ).not.toThrow();
  });

  it("reports duplicate ids and names", () => {
    const errors = validateStaffingCatalog(
      catalog({
        departments: [
          makeStaffingDepartment({ id: "dept-er", name: "Emergency" }),
          makeStaffingDepartment({ id: "dept-er", name: "Emergency" }),
        ],
      }),
      rooms,
      { "room-er": "dept-er" },
    );

    expect(errors).toEqual(
      expect.arrayContaining([
        'Department id "dept-er" is duplicated',
        'Department name "Emergency" is duplicated',
      ]),
    );
  });

  it("reports vertical, department type and staff type mismatches", () => {
    const errors = validateStaffingCatalog(
      catalog({
        departments: [
          makeStaffingDepartment({
            id: "dept-er",
            vertical: "hospitality",
            departmentType: "rooms-division",
          }),
        ],
        roles: [
          makeStaffingRole({
            id: "role-doctor",
            departmentIds: ["dept-er"],
          }),
          makeStaffingRole({
            id: "role-admin-as-medical",
            name: "Admin",
            discipline: "administration",
            staffType: "medical",
            departmentIds: [],
          }),
        ],
        lines: [],
      }),
      rooms,
      { "room-er": "dept-er" },
    );

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Department "dept-er" uses vertical "hospitality"'),
        expect.stringContaining('department type "rooms-division"'),
        expect.stringContaining('Role "role-admin-as-medical" discipline "administration" should use staff type "non-medical"'),
        expect.stringContaining('has no applicable departments'),
      ]),
    );
  });

  it("requires hotel roles to be non-medical and university academic roles to match", () => {
    const hospitality = catalog({
      vertical: "hospitality",
      departments: [
        makeStaffingDepartment({
          id: "dept-hotel",
          name: "Front office",
          vertical: "hospitality",
          departmentType: "front-office" as never,
        }),
      ],
      roles: [
        makeStaffingRole({
          id: "role-hotel",
          name: "Receptionist",
          vertical: "hospitality",
          staffType: "medical",
          discipline: "front-office",
          departmentIds: ["dept-hotel"],
        }),
      ],
      lines: [],
    });
    const hotelRooms = [makeRoomTemplate({ id: "hotel-room" })];
    const hotelErrors = validateStaffingCatalog(hospitality, hotelRooms, {
      "hotel-room": "dept-hotel",
    });
    expect(hotelErrors).toEqual(
      expect.arrayContaining([
        expect.stringContaining("uses department type"),
        'Hotel role "role-hotel" must be non-medical',
      ]),
    );

    const university = catalog({
      vertical: "universities",
      departments: [
        makeStaffingDepartment({
          id: "dept-faculty",
          name: "Faculty",
          vertical: "universities",
          departmentType: "academic",
        }),
      ],
      roles: [
        makeStaffingRole({
          id: "role-academic",
          name: "Lecturer",
          vertical: "universities",
          staffType: "non-medical",
          discipline: "academic",
          departmentIds: ["dept-faculty"],
        }),
        makeStaffingRole({
          id: "role-lab-tech",
          name: "Lab technician",
          vertical: "universities",
          staffType: "academic",
          discipline: "lab-technician",
          departmentIds: ["dept-faculty"],
        }),
      ],
      lines: [],
    });
    const universityRooms = [makeRoomTemplate({ id: "u-room" })];
    const universityErrors = validateStaffingCatalog(university, universityRooms, {
      "u-room": "dept-faculty",
    });
    expect(universityErrors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Role "role-academic" discipline "academic" should use staff type "academic"'),
        expect.stringContaining('Role "role-lab-tech" discipline "lab-technician" should use staff type "non-medical"'),
      ]),
    );
  });

  it("validates role/department references and staffing-line bounds", () => {
    const errors = validateStaffingCatalog(
      catalog({
        roles: [
          makeStaffingRole({
            id: "role-doctor",
            departmentIds: ["dept-missing"],
          }),
        ],
        lines: [
          makeStaffingLine({
            id: "line-bad",
            departmentId: "dept-missing",
            roleId: "role-missing",
            shiftLabel: "",
            staffCount: -1,
            hoursPerShift: 30,
            shiftsPerWeek: 8,
          }),
        ],
      }),
      rooms,
      { "room-er": "dept-missing" },
    );

    expect(errors).toEqual(
      expect.arrayContaining([
        'Role "role-doctor" references unknown department "dept-missing"',
        'Staffing line "line-bad" references unknown department "dept-missing"',
        'Staffing line "line-bad" references unknown role "role-missing"',
        'Staffing line "line-bad" has no shift label',
        'Staffing line "line-bad" has an invalid staff count "-1"',
        'Staffing line "line-bad" has invalid hours per shift "30"',
        'Staffing line "line-bad" has invalid shifts per week "8"',
        'Room "room-er" maps to staffing department "dept-missing" which does not exist in the healthcare catalog',
      ]),
    );
  });

  it("reports rooms without any staffing department mapping", () => {
    expect(validateStaffingCatalog(catalog(), rooms, {})).toEqual([
      'Room "room-er" has no staffing department mapping',
    ]);
  });
});

function makeStaffingRole(
  overrides: Parameters<typeof makeStaffRole>[0] = {},
) {
  return makeStaffRole({
    id: "role-other",
    name: "Other",
    ...overrides,
  });
}
