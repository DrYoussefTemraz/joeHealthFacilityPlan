import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { RoomSettings } from "@/components/planner/room/room-settings";
import { RoomStaffingField } from "@/components/planner/room/room-staffing-field";
import type {
  BedClass,
  EgyCodeAreaAssessment,
  EgyCodeRoomSpec,
  PlacedRoom,
  RoomAreaAssessment,
  RoomTemplate,
  StaffingDepartment,
} from "@/lib/types";

import {
  makeRoom,
  makeRoomTemplate,
} from "../../../../tests/factories/planner";

const bedClasses: BedClass[] = [
  {
    id: "inpatient",
    vertical: "healthcare",
    name: "Inpatient bed",
    shortName: "Inpatient",
    group: "inpatient",
    includeInBedCount: true,
    unitLabel: "bed",
    sortOrder: 1,
  },
  {
    id: "bassinet",
    vertical: "healthcare",
    name: "Nursery bassinet",
    shortName: "Bassinet",
    group: "nursery",
    includeInBedCount: false,
    unitLabel: "bassinet",
    sortOrder: 2,
  },
];

const staffingDepartments: StaffingDepartment[] = [
  {
    id: "dept-clinical",
    vertical: "healthcare",
    name: "Emergency clinical",
    departmentType: "clinical",
    sortOrder: 1,
  },
  {
    id: "dept-support",
    vertical: "healthcare",
    name: "Administration",
    departmentType: "administrative",
    sortOrder: 2,
  },
];

function makeHandlers() {
  return {
    onChangeArea: vi.fn(),
    onChangeOxygenTankVolume: vi.fn(),
    onChangeBedCount: vi.fn(),
    onChangeBedClass: vi.fn(),
    onResetBeds: vi.fn(),
    onChangeStudentSeats: vi.fn(),
    onResetStudentSeats: vi.fn(),
    onChangeBathroomType: vi.fn(),
    onChangeAccessibleBathroom: vi.fn(),
    onChangeAccessible: vi.fn(),
    onChangeStaffingDepartment: vi.fn(),
  };
}

function renderSettings({
  room = makeRoom({
    id: "room-1",
    name: "Ward 1",
    templateId: "ward",
    areaSqm: 25,
  }),
  template = makeRoomTemplate({
    id: "ward",
    name: "Ward",
    defaultAreaSqm: 30,
    patientBeds: 2,
    defaultBedClassId: "inpatient",
    defaultStaffingDepartmentId: "dept-clinical",
    bathroomType: "ensuite",
  }),
  vertical = "healthcare" as const,
  floorKind = "ground" as const,
  bedCount = 2,
  studentSeats = 0,
  areaAssessment,
  egyCode,
  handlers = makeHandlers(),
  openSettings = true,
}: {
  room?: PlacedRoom;
  template?: RoomTemplate;
  vertical?: "healthcare" | "hospitality" | "universities";
  floorKind?: "ground" | "upper" | "basement" | "parking";
  bedCount?: number;
  studentSeats?: number;
  areaAssessment?: RoomAreaAssessment;
  egyCode?: { spec?: EgyCodeRoomSpec; area: EgyCodeAreaAssessment };
  handlers?: ReturnType<typeof makeHandlers>;
  openSettings?: boolean;
} = {}) {
  render(
    <RoomSettings
      room={room}
      template={template}
      vertical={vertical}
      floorKind={floorKind}
      onChangeArea={handlers.onChangeArea}
      onChangeOxygenTankVolume={handlers.onChangeOxygenTankVolume}
      bedClasses={bedClasses}
      bedCount={bedCount}
      onChangeBedCount={handlers.onChangeBedCount}
      onChangeBedClass={handlers.onChangeBedClass}
      onResetBeds={handlers.onResetBeds}
      studentSeats={studentSeats}
      onChangeStudentSeats={handlers.onChangeStudentSeats}
      onResetStudentSeats={handlers.onResetStudentSeats}
      onChangeBathroomType={handlers.onChangeBathroomType}
      onChangeAccessibleBathroom={handlers.onChangeAccessibleBathroom}
      onChangeAccessible={handlers.onChangeAccessible}
      staffingDepartments={staffingDepartments}
      onChangeStaffingDepartment={handlers.onChangeStaffingDepartment}
      openSettings={openSettings}
      areaAssessment={areaAssessment}
      egyCode={egyCode}
    />,
  );
  return handlers;
}

describe("RoomSettings area and bed controls", () => {
  it("edits area, resets to template target and uses the assessed minimum", async () => {
    const user = userEvent.setup();
    const handlers = renderSettings({
      areaAssessment: {
        status: "below-minimum",
        areaSqm: 25,
        minimumAreaSqm: 30,
        recommendedAreaSqm: 35,
        basis: "room",
        bedCount: 2,
        bedUnit: "bed",
        source: "ihfg",
        message: "The room is 5 m² below the iHFG minimum.",
      },
    });

    const areaInput = screen.getByLabelText("Room area for Ward 1");
    expect(areaInput).toHaveValue(25);
    fireEvent.change(areaInput, { target: { value: "42" } });
    expect(handlers.onChangeArea).toHaveBeenLastCalledWith(42);
    fireEvent.change(areaInput, { target: { value: "-5" } });
    expect(handlers.onChangeArea).toHaveBeenLastCalledWith(0);

    const areaReset = screen
      .getAllByRole("button", { name: "Reset to template" })
      .find((button) =>
        button.closest("div")?.textContent?.includes("Room area (m²)"),
      );
    expect(areaReset).toBeDefined();
    if (areaReset) await user.click(areaReset);
    expect(handlers.onChangeArea).toHaveBeenLastCalledWith(35);

    await user.click(screen.getByRole("button", { name: "Use minimum" }));
    expect(handlers.onChangeArea).toHaveBeenLastCalledWith(30);

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Below minimum");
    expect(status).toHaveTextContent("The room is 5 m² below the iHFG minimum.");
    expect(
      screen.getByText(
        /iHFG minimum: 30 m² · template target: 35 m²/,
      ),
    ).toBeInTheDocument();
  });

  it("shows the GAHAR-EgyCode area check in the rooms step and applies the higher minimum", async () => {
    const user = userEvent.setup();
    const handlers = renderSettings({
      areaAssessment: {
        status: "below-minimum",
        areaSqm: 25,
        minimumAreaSqm: 30,
        recommendedAreaSqm: 35,
        basis: "room",
        bedCount: 2,
        bedUnit: "bed",
        source: "ihfg",
        message: "The room is 5 m² below the iHFG minimum.",
      },
      egyCode: {
        spec: {
          id: "ward",
          roomTemplateId: "ward",
          kind: "app-room",
          category: "inpatient",
          nameEn: "Ward",
          nameAr: "قسم مرضى",
          matchType: "direct",
          codeMinAreaSqm: 17,
          areaBasis: "per bed",
          areaBasisType: "bed",
          areaRateSqm: 17,
          codeClause: "1.1.2.1",
          codePage: "2-4",
          sortOrder: 0,
        },
        area: {
          status: "below-minimum",
          areaSqm: 25,
          minimumAreaSqm: 34,
          statedMinimumAreaSqm: 17,
          basisType: "bed",
          basisText: "per bed",
          bedCount: 2,
          message: "Below the 34 m² GAHAR-EgyCode minimum.",
        },
      },
    });

    expect(
      screen.getByText(/iHFG minimum: 30 m² · template target: 35 m²/),
    ).toHaveTextContent(/GAHAR-EgyCode minimum: 34 m²/);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("iHFG / template area check");
    expect(status).toHaveTextContent("GAHAR-EgyCode area check");
    expect(status).toHaveTextContent("Direct match");
    expect(status).toHaveTextContent("Below the 34 m² GAHAR-EgyCode minimum.");
    expect(status).toHaveTextContent("Planner calculation: 17 m² per bed unit");
    expect(
      screen.getByText(/applies the higher of the iHFG\/template minimum/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Use minimum" }));
    expect(handlers.onChangeArea).toHaveBeenLastCalledWith(34);
  });

  it("keeps a reference-only GAHAR-EgyCode basis out of the minimum action", async () => {
    const user = userEvent.setup();
    const handlers = renderSettings({
      room: makeRoom({ id: "room-1", name: "Ward 1", areaSqm: 25 }),
      areaAssessment: {
        status: "below-minimum",
        areaSqm: 25,
        minimumAreaSqm: 30,
        recommendedAreaSqm: 35,
        basis: "room",
        bedCount: 0,
        bedUnit: "bed",
        source: "ihfg",
        message: "The room is 5 m² below the iHFG minimum.",
      },
      egyCode: {
        spec: {
          id: "ward",
          roomTemplateId: "ward",
          kind: "app-room",
          category: "inpatient",
          nameEn: "Ward",
          nameAr: "",
          matchType: "partial",
          codeMinAreaSqm: 40,
          areaBasis: "per sampling point",
          areaBasisType: "other",
          codeClause: "1.1.2.1",
          codePage: "2-4",
          sortOrder: 0,
        },
        area: {
          status: "reference",
          areaSqm: 25,
          minimumAreaSqm: 40,
          statedMinimumAreaSqm: 40,
          basisType: "other",
          basisText: "per sampling point",
          bedCount: 0,
          message: "GAHAR-EgyCode gives 40 m² as a reference minimum.",
        },
      },
    });

    expect(screen.getByRole("status")).toHaveTextContent("Reference only");
    expect(
      screen.getByText(/GAHAR-EgyCode reference minimum: 40 m²/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Use minimum" }));
    expect(handlers.onChangeArea).toHaveBeenLastCalledWith(30);
  });

  it("hides the minimum action when the room already matches the minimum", () => {
    renderSettings({
      room: makeRoom({ id: "room-1", name: "Ward 1", areaSqm: 30 }),
      areaAssessment: {
        status: "within-range",
        areaSqm: 30,
        minimumAreaSqm: 30,
        recommendedAreaSqm: 30,
        basis: "bed",
        bedCount: 2,
        bedUnit: "bed",
        perBedAreaSqm: 15,
        source: "local-rule",
        message: "Matches the bed-based minimum.",
      },
    });
    expect(
      screen.queryByRole("button", { name: "Use minimum" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/Minimum for 2 beds: 30 m² · 15 m² per bed/),
    ).toBeInTheDocument();
  });

  it("edits bed count, bed class and resets bed overrides", async () => {
    const user = userEvent.setup();
    const handlers = renderSettings({
      room: makeRoom({
        id: "room-1",
        name: "Ward 1",
        templateId: "ward",
        areaSqm: 25,
        bedCount: 3,
        bedClassId: "bassinet",
      }),
      bedCount: 3,
    });

    const bedInput = screen.getByLabelText("Patient beds for Ward 1");
    expect(bedInput).toHaveValue(3);
    fireEvent.change(bedInput, { target: { value: "4.9" } });
    expect(handlers.onChangeBedCount).toHaveBeenLastCalledWith(4);

    const classSelect = screen.getByLabelText("Bed class for Ward 1");
    expect(classSelect).toHaveValue("bassinet");
    await user.selectOptions(classSelect, "inpatient");
    expect(handlers.onChangeBedClass).toHaveBeenLastCalledWith("inpatient");
    await user.selectOptions(classSelect, "");
    expect(handlers.onChangeBedClass).toHaveBeenLastCalledWith(undefined);

    expect(
      screen.getByText(/shown separately and is not included in the headline/),
    ).toBeInTheDocument();

    const resetButtons = screen.getAllByRole("button", {
      name: "Reset to template",
    });
    const bedReset = resetButtons.find((button) =>
      button.closest("div")?.textContent?.includes("Bed class"),
    );
    expect(bedReset).toBeEnabled();
    if (bedReset) await user.click(bedReset);
    expect(handlers.onResetBeds).toHaveBeenCalledTimes(1);
  });

  it("limits isolation rooms to one bed and warns about saved defaults and zero counts", () => {
    renderSettings({
      template: makeRoomTemplate({
        id: "isolation-negative-pressure",
        name: "Isolation room",
        patientBeds: 1,
        defaultBedClassId: "inpatient",
      }),
      room: makeRoom({
        id: "room-2",
        name: "Isolation 1",
        templateId: "isolation-negative-pressure",
        bedCount: 2,
        bedClassId: "missing-class",
      }),
      bedCount: 10,
    });

    const input = screen.getByLabelText("Patient beds for Isolation 1");
    expect(input).toHaveValue(1);
    expect(input).toHaveAttribute("max", "1");
    expect(
      screen.getByText(/This room is single-patient. The saved count was limited/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/bed class no longer exists in the catalogue/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/A count of 0 is valid/),
    ).toBeInTheDocument();
  });

  it("shows the zero-bed explanation and disables bed reset without overrides", () => {
    renderSettings({
      room: makeRoom({ id: "r", name: "Empty ward", templateId: "ward" }),
      bedCount: 0,
    });
    expect(
      screen.getByText(
        "This room currently contributes no patient beds to the plan.",
      ),
    ).toBeInTheDocument();
    const resets = screen.getAllByRole("button", { name: "Reset to template" });
    const bedReset = resets.find((button) =>
      button.closest("div")?.textContent?.includes("Bed class"),
    );
    expect(bedReset).toBeDisabled();
  });
});

describe("RoomSettings bathroom, staffing, oxygen and vertical variants", () => {
  it("edits bathroom and accessibility overrides and resets them", async () => {
    const user = userEvent.setup();
    const handlers = renderSettings({
      room: makeRoom({
        id: "room-1",
        name: "Ward 1",
        templateId: "ward",
        areaSqm: 25,
        bathroomType: "accessible-ensuite",
        accessibleBathroom: true,
        accessible: false,
      }),
    });

    const bathroomSelect = screen.getByLabelText("Bathroom type for Ward 1");
    expect(bathroomSelect).toHaveValue("accessible-ensuite");
    await user.selectOptions(bathroomSelect, "shared-block");
    expect(handlers.onChangeBathroomType).toHaveBeenLastCalledWith(
      "shared-block",
    );

    const bathroomCheckbox = screen.getByRole("checkbox", {
      name: "Accessible bathroom",
    });
    expect(bathroomCheckbox).toBeChecked();
    await user.click(bathroomCheckbox);
    expect(handlers.onChangeAccessibleBathroom).toHaveBeenLastCalledWith(false);

    const accessibleCheckbox = screen.getByRole("checkbox", {
      name: "Step-free / wheelchair accessible room",
    });
    expect(accessibleCheckbox).not.toBeChecked();
    await user.click(accessibleCheckbox);
    expect(handlers.onChangeAccessible).toHaveBeenLastCalledWith(true);

    expect(
      screen.getByText(
        /Current: Accessible ensuite · accessible bathroom\. Shared restroom blocks/,
      ),
    ).toBeInTheDocument();

    const bathroomReset = screen
      .getAllByRole("button", { name: "Reset to template" })
      .find((button) =>
        button.closest("div")?.textContent?.includes("Bathroom & accessibility"),
      );
    expect(bathroomReset).toBeDefined();
    if (bathroomReset) await user.click(bathroomReset);
    expect(handlers.onChangeBathroomType).toHaveBeenLastCalledWith(undefined);
    expect(handlers.onChangeAccessibleBathroom).toHaveBeenLastCalledWith(
      undefined,
    );
    expect(handlers.onChangeAccessible).toHaveBeenLastCalledWith(undefined);
  });

  it("edits and resets the room staffing department", async () => {
    const user = userEvent.setup();
    const handlers = renderSettings({
      room: makeRoom({
        id: "room-1",
        name: "Ward 1",
        templateId: "ward",
        areaSqm: 25,
        staffingDepartmentId: "dept-support",
      }),
    });

    const select = screen.getByLabelText("Staffing department for Ward 1");
    expect(select).toHaveValue("dept-support");
    await user.selectOptions(select, "dept-clinical");
    expect(handlers.onChangeStaffingDepartment).toHaveBeenLastCalledWith(
      "dept-clinical",
    );
    await user.selectOptions(select, "");
    expect(handlers.onChangeStaffingDepartment).toHaveBeenLastCalledWith(
      undefined,
    );

    await user.click(screen.getByRole("button", { name: "Use template default" }));
    expect(handlers.onChangeStaffingDepartment).toHaveBeenLastCalledWith(
      undefined,
    );
  });

  it("renders the staffing field template default hint without an override", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <RoomStaffingField
        room={makeRoom({ id: "r1", name: "Ward 1", templateId: "ward" })}
        template={makeRoomTemplate({
          id: "ward",
          defaultStaffingDepartmentId: "dept-clinical",
        })}
        staffingDepartments={staffingDepartments}
        onChangeStaffingDepartment={onChange}
      />,
    );

    expect(
      screen.getByText(/Template default: Emergency clinical/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Use template default" }),
    ).not.toBeInTheDocument();
    await user.selectOptions(
      screen.getByLabelText("Staffing department for Ward 1"),
      "dept-support",
    );
    expect(onChange).toHaveBeenCalledWith("dept-support");
  });

  it("shows the template-without-default staffing hint", () => {
    render(
      <RoomStaffingField
        room={makeRoom({ id: "r1", name: "Ward 1", templateId: "ward" })}
        template={makeRoomTemplate({ id: "ward" })}
        staffingDepartments={staffingDepartments}
        onChangeStaffingDepartment={vi.fn()}
      />,
    );
    expect(
      screen.getByText("This room template has no default staffing department."),
    ).toBeInTheDocument();
  });

  it("edits oxygen tank volume and warns when the floor or volume is invalid", async () => {
    const handlers = renderSettings({
      template: makeRoomTemplate({
        id: "oxygen-bulk-storage",
        name: "Oxygen tank",
        patientBeds: 0,
      }),
      room: makeRoom({
        id: "tank-1",
        name: "Tank room",
        templateId: "oxygen-bulk-storage",
        oxygenTankVolumeL: 3000,
      }),
      floorKind: "upper",
    });

    expect(
      screen.getByText("Portable tank · under 5,000 L"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/This tank volume is not allowed on the current floor/),
    ).toBeInTheDocument();
    const volumeInput = screen.getByLabelText(
      "Oxygen tank volume for Tank room",
    );
    expect(volumeInput).toHaveValue(3000);
    fireEvent.change(volumeInput, { target: { value: "6000" } });
    expect(handlers.onChangeOxygenTankVolume).toHaveBeenLastCalledWith(6000);
  });

  it("explains when an oxygen volume requires the external compound on the ground floor", () => {
    renderSettings({
      template: makeRoomTemplate({
        id: "oxygen-bulk-storage",
        name: "Oxygen tank",
        patientBeds: 0,
      }),
      room: makeRoom({
        id: "tank-1",
        name: "Tank room",
        templateId: "oxygen-bulk-storage",
        oxygenTankVolumeL: 6000,
      }),
      floorKind: "ground",
    });
    expect(screen.getByText("Bulk tank · over 5,000 L")).toBeInTheDocument();
    expect(
      screen.getByText(/must be placed in the external oxygen compound/),
    ).toBeInTheDocument();
  });

  it("allows a fixed 5,000 L tank on the ground floor without a warning", () => {
    renderSettings({
      template: makeRoomTemplate({
        id: "oxygen-bulk-storage",
        name: "Oxygen tank",
        patientBeds: 0,
      }),
      room: makeRoom({
        id: "tank-1",
        name: "Tank room",
        templateId: "oxygen-bulk-storage",
        oxygenTankVolumeL: 5000,
      }),
      floorKind: "ground",
    });
    expect(screen.getByText("Fixed tank · 5,000 L")).toBeInTheDocument();
    expect(
      screen.queryByText(/must be placed in the external oxygen compound/),
    ).not.toBeInTheDocument();
  });

  it("uses guest-bed wording for hospitality rooms", () => {
    renderSettings({
      vertical: "hospitality",
      template: makeRoomTemplate({
        id: "hotel-room",
        name: "Guest room",
        patientBeds: 2,
        defaultBedClassId: "inpatient",
      }),
      room: makeRoom({
        id: "guest-1",
        name: "Suite 101",
        templateId: "hotel-room",
        bedCount: 0,
      }),
      bedCount: 0,
    });
    expect(screen.getByLabelText("Guest beds for Suite 101")).toHaveValue(0);
    expect(
      screen.getByText(
        "This room currently contributes no guest beds to the plan.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Patient beds for Suite 101")).toBeNull();
  });

  it("edits and resets student seats for university rooms without bed controls", async () => {
    const user = userEvent.setup();
    const handlers = renderSettings({
      vertical: "universities",
      template: makeRoomTemplate({
        id: "teaching-room",
        name: "Teaching room",
        patientBeds: 0,
        defaultStudentSeats: 30,
      }),
      room: makeRoom({
        id: "class-1",
        name: "Classroom 1",
        templateId: "teaching-room",
        studentSeats: 45,
      }),
      studentSeats: 45,
    });

    expect(screen.queryByLabelText(/Patient beds/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Bed class for Classroom 1")).toBeNull();

    const seatsInput = screen.getByLabelText("Student seats for Classroom 1");
    expect(seatsInput).toHaveValue(45);
    fireEvent.change(seatsInput, { target: { value: "50" } });
    expect(handlers.onChangeStudentSeats).toHaveBeenLastCalledWith(50);

    const seatReset = screen
      .getAllByRole("button", { name: "Reset to template" })
      .find((button) =>
        button.closest("div")?.textContent?.includes("Student seats"),
      );
    expect(seatReset).toBeEnabled();
    if (seatReset) await user.click(seatReset);
    expect(handlers.onResetStudentSeats).toHaveBeenCalledTimes(1);
  });

  it("shows the university zero-seat explanation and disables reset without an override", () => {
    renderSettings({
      vertical: "universities",
      template: makeRoomTemplate({
        id: "teaching-room",
        name: "Teaching room",
        patientBeds: 0,
      }),
      room: makeRoom({
        id: "class-1",
        name: "Classroom 1",
        templateId: "teaching-room",
      }),
      studentSeats: 0,
    });
    expect(
      screen.getByText(
        "This room currently contributes no student seats to the plan.",
      ),
    ).toBeInTheDocument();
    const seatReset = screen
      .getAllByRole("button", { name: "Reset to template" })
      .find((button) =>
        button.closest("div")?.textContent?.includes("Student seats"),
      );
    expect(seatReset).toBeDisabled();
  });
});
