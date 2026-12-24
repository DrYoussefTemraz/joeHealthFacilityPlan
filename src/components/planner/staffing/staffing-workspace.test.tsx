import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { BuildingPlanActions } from "@/components/planner/hooks/use-building-plan";
import { StaffingDepartmentDetail } from "@/components/planner/staffing/staffing-department-detail";
import { StaffingOverviewContent } from "@/components/planner/staffing/staffing-overview-content";
import { StaffingWorkspace } from "@/components/planner/staffing/staffing-workspace";
import { StaffingOverviewCard } from "@/components/planner/summary/staffing-overview-card";
import { summarizeStaffing } from "@/lib/planner";

import {
  makeBuildingPlan,
  makeFloor,
  makeRoom,
} from "../../../../tests/factories/planner";
import { makeStaffingCatalog } from "../../../../tests/fixtures/catalog";

function makeActions() {
  return {
    includeStaffingDepartment: vi.fn(),
    setStaffingDepartment: vi.fn(),
    setStaffingLineCount: vi.fn(),
    resetStaffingLine: vi.fn(),
    resetStaffingDepartment: vi.fn(),
    removeStaffingDepartment: vi.fn(),
    resetStaffing: vi.fn(),
    announce: vi.fn(),
  } as unknown as BuildingPlanActions & Record<string, ReturnType<typeof vi.fn>>;
}

function makeSummary() {
  const catalog = makeStaffingCatalog();
  const building = makeBuildingPlan({
    floors: [
      makeFloor({ id: "floor-ground", name: "Ground floor", level: 0 }),
      makeFloor({ id: "floor-1", name: "Level 1", level: 1, kind: "upper" }),
    ],
    rooms: [
      makeRoom({
        id: "room-er-1",
        templateId: "room-er",
        name: "ER A",
        floorId: "floor-ground",
      }),
      makeRoom({
        id: "room-store",
        templateId: "room-unassigned",
        name: "Store room",
        floorId: "floor-1",
      }),
    ],
    staffing: {
      includedDepartmentIds: ["dept-support"],
      lineStaffCounts: { "line-doc-day": 3 },
    },
  });
  return { catalog, building, summary: summarizeStaffing(building, catalog) };
}

describe("StaffingWorkspace", () => {
  it("shows stats, groups departments, handles an unassigned room and edits lines", async () => {
    const { catalog, summary } = makeSummary();
    const actions = makeActions();
    const onOpenRoom = vi.fn();
    const onGoToRooms = vi.fn();

    render(
      <StaffingWorkspace
        summary={summary}
        catalog={catalog}
        actions={actions}
        onOpenRoom={onOpenRoom}
        onGoToRooms={onGoToRooms}
      />,
    );

    expect(screen.getByText("Departments").nextElementSibling).toHaveTextContent(
      "2",
    );
    expect(
      screen.getByText("Rooms included").nextElementSibling,
    ).toHaveTextContent("1");
    expect(screen.getByText("Medical staff")).toBeInTheDocument();
    expect(screen.getByText("Non-medical staff")).toBeInTheDocument();
    expect(
      screen.getByText("1 room has no staffing department"),
    ).toBeInTheDocument();
    expect(screen.getByText("Store room")).toBeInTheDocument();

    const addSelect = screen.getByLabelText(
      "Department to add to the staffing plan",
    );
    expect(addSelect).toBeDisabled();
    expect(
      screen.getByText("All departments are already included"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add department" })).toBeDisabled();

    const fromRooms = screen
      .getByRole("heading", { name: "From your rooms" })
      .closest("section") as HTMLElement;
    expect(
      within(fromRooms).getByRole("button", { name: /Emergency clinical/ }),
    ).toHaveAttribute("aria-current", "true");
    const manual = screen
      .getByRole("heading", { name: "Included without rooms" })
      .closest("section") as HTMLElement;
    const adminButton = within(manual).getByRole("button", {
      name: /Administration/,
    });
    expect(within(adminButton).getByText("Manual")).toBeInTheDocument();

    const unassignedSelect = screen.getByLabelText(
      "Staffing department for Store room",
    );

    expect(
      screen.getByRole("heading", { level: 3, name: "Emergency clinical" }),
    ).toBeInTheDocument();
    const staffInput = screen.getByLabelText(
      "Staff count for Emergency physician, Day",
    );
    expect(staffInput).toHaveValue(3);
    expect(screen.getByText("Admin baseline: 2 staff")).toBeInTheDocument();

    fireEvent.change(staffInput, { target: { value: "5" } });
    expect(actions.setStaffingLineCount).toHaveBeenLastCalledWith(
      "line-doc-day",
      5,
    );

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(actions.resetStaffingLine).toHaveBeenCalledWith("line-doc-day");

    fireEvent.click(
      screen.getByRole("button", { name: "Reset to baseline" }),
    );
    expect(actions.resetStaffingDepartment).toHaveBeenCalledWith(
      "dept-clinical",
      ["line-doc-day", "line-nurse-day"],
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Reset staffing overrides" }),
    );
    expect(actions.resetStaffing).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Open room" }));
    expect(onOpenRoom).toHaveBeenCalledWith("room-er-1");

    fireEvent.change(unassignedSelect, { target: { value: "dept-support" } });
    expect(actions.setStaffingDepartment).toHaveBeenCalledWith(
      "room-store",
      "dept-support",
    );

    fireEvent.click(adminButton);
    expect(
      screen.getByRole("heading", { level: 3, name: "Administration" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No rooms are assigned/),
    ).toBeInTheDocument();
    expect(screen.getByText("Included manually")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Remove department" }),
    );
    expect(actions.removeStaffingDepartment).toHaveBeenCalledWith(
      "dept-support",
      ["line-admin-day"],
    );
    expect(onGoToRooms).not.toHaveBeenCalled();
  });

  it("adds a manually included department and switches to its detail", async () => {
    const user = userEvent.setup();
    const catalog = makeStaffingCatalog();
    const building = makeBuildingPlan({
      rooms: [
        makeRoom({
          id: "room-er-1",
          templateId: "room-er",
          name: "ER A",
        }),
      ],
    });
    const summary = summarizeStaffing(building, catalog);
    const actions = makeActions();

    render(
      <StaffingWorkspace
        summary={summary}
        catalog={catalog}
        actions={actions}
        onOpenRoom={vi.fn()}
        onGoToRooms={vi.fn()}
      />,
    );

    const addSelect = screen.getByLabelText(
      "Department to add to the staffing plan",
    );
    expect(addSelect).toBeEnabled();
    const addButton = screen.getByRole("button", { name: "Add department" });
    expect(addButton).toBeDisabled();

    await user.selectOptions(addSelect, "dept-support");
    expect(addButton).toBeEnabled();
    await user.click(addButton);

    expect(actions.includeStaffingDepartment).toHaveBeenCalledWith(
      "dept-support",
    );
    expect(addSelect).toHaveValue("");
  });

  it("shows an empty state and sends the user back to rooms", async () => {
    const user = userEvent.setup();
    const catalog = makeStaffingCatalog();
    const building = makeBuildingPlan({
      rooms: [
        makeRoom({
          id: "room-store",
          templateId: "room-unassigned",
          name: "Store room",
        }),
      ],
    });
    const summary = summarizeStaffing(building, catalog);
    const onGoToRooms = vi.fn();

    render(
      <StaffingWorkspace
        summary={summary}
        catalog={catalog}
        actions={makeActions()}
        onOpenRoom={vi.fn()}
        onGoToRooms={onGoToRooms}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "No staffing departments yet" }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /Go to Rooms & beds/ }),
    );
    expect(onGoToRooms).toHaveBeenCalledTimes(1);
  });

  it("omits medical and non-medical splits for hospitality", () => {
    const catalog = makeStaffingCatalog({ vertical: "hospitality" });
    const building = makeBuildingPlan({
      rooms: [
        makeRoom({
          id: "room-er-1",
          templateId: "room-er",
          name: "Guest room",
        }),
      ],
    });
    render(
      <StaffingWorkspace
        summary={summarizeStaffing(building, catalog)}
        catalog={catalog}
        actions={makeActions()}
        onOpenRoom={vi.fn()}
        onGoToRooms={vi.fn()}
      />,
    );
    expect(screen.queryByText("Medical staff")).not.toBeInTheDocument();
    expect(screen.queryByText("Non-medical staff")).not.toBeInTheDocument();
  });
});

describe("StaffingDepartmentDetail", () => {
  it("renders room and role details and fires all callbacks", async () => {
    const user = userEvent.setup();
    const { catalog, summary } = makeSummary();
    const clinical = summary.departments.find(
      (department) => department.departmentId === "dept-clinical",
    );
    expect(clinical).toBeDefined();
    if (!clinical) return;

    const onChangeRoomDepartment = vi.fn();
    const onOpenRoom = vi.fn();
    const onSetLineCount = vi.fn();
    const onResetLine = vi.fn();
    const onResetDepartment = vi.fn();
    const onRemoveDepartment = vi.fn();

    render(
      <StaffingDepartmentDetail
        department={clinical}
        catalog={catalog}
        onChangeRoomDepartment={onChangeRoomDepartment}
        onOpenRoom={onOpenRoom}
        onSetLineCount={onSetLineCount}
        onResetLine={onResetLine}
        onResetDepartment={onResetDepartment}
        onRemoveDepartment={onRemoveDepartment}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Included rooms" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/1 room · 7 staff/)).toHaveTextContent(/8\.\d FTE/);
    expect(screen.getByText("ER A")).toBeInTheDocument();
    expect(screen.getByText("Ground floor")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Included staff" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Emergency physician")).toBeInTheDocument();
    expect(screen.getByText("Emergency nurse")).toBeInTheDocument();
    expect(screen.getByText("2 roles")).toBeInTheDocument();
    expect(screen.queryByText("Remove department")).not.toBeInTheDocument();

    const roomSelect = screen.getByLabelText("Staffing department for ER A");
    expect(roomSelect).toHaveValue("");
    await user.selectOptions(roomSelect, "dept-support");
    expect(onChangeRoomDepartment).toHaveBeenCalledWith(
      "room-er-1",
      "dept-support",
    );

    await user.click(screen.getByRole("button", { name: "Open room" }));
    expect(onOpenRoom).toHaveBeenCalledWith("room-er-1");

    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(onResetLine).toHaveBeenCalledWith("line-doc-day");

    await user.click(
      screen.getByRole("button", { name: "Reset to baseline" }),
    );
    expect(onResetDepartment).toHaveBeenCalledWith("dept-clinical", [
      "line-doc-day",
      "line-nurse-day",
    ]);

    const doctorInput = screen.getByLabelText(
      "Staff count for Emergency physician, Day",
    );
    fireEvent.change(doctorInput, { target: { value: "1" } });
    expect(onSetLineCount).toHaveBeenLastCalledWith("line-doc-day", 1);
    expect(onRemoveDepartment).not.toHaveBeenCalled();
  });

  it("handles departments with no rooms or no baseline roles", () => {
    const { catalog, summary } = makeSummary();
    const manual = summary.departments.find(
      (department) => department.departmentId === "dept-support",
    );
    expect(manual).toBeDefined();
    if (!manual) return;

    const catalogWithoutRoles = { ...catalog, staffingLines: [] };
    const emptyDept = {
      ...manual,
      roles: [],
      hasOverrides: false,
    };
    render(
      <StaffingDepartmentDetail
        department={emptyDept}
        catalog={catalogWithoutRoles}
        onChangeRoomDepartment={vi.fn()}
        onOpenRoom={vi.fn()}
        onSetLineCount={vi.fn()}
        onResetLine={vi.fn()}
        onResetDepartment={vi.fn()}
        onRemoveDepartment={vi.fn()}
      />,
    );
    expect(screen.getByText("Included manually")).toBeInTheDocument();
    expect(screen.getByText(/No rooms are assigned/)).toBeInTheDocument();
    expect(screen.getByText(/no baseline shift lines/)).toBeInTheDocument();
    expect(screen.getByText("0 roles")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove department" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Reset to baseline" }),
    ).not.toBeInTheDocument();
  });
});

describe("Staffing overview", () => {
  it("renders read-only department and room summaries with optional actions", () => {
    const { summary } = makeSummary();
    render(
      <StaffingOverviewContent
        summary={summary}
        unassignedAction={<button type="button">Fix unassigned</button>}
        emptyAction={<button type="button">Open HR</button>}
      />,
    );

    expect(screen.getByText("Headcount")).toBeInTheDocument();
    expect(screen.getByText("Departments")).toBeInTheDocument();
    expect(screen.getByText("Rooms included")).toBeInTheDocument();
    expect(screen.getByText(/3 roles/)).toHaveTextContent(
      /medical \/ .* non-medical/,
    );

    const warning = screen.getByRole("status");
    expect(warning).toHaveTextContent(
      "1 room is not linked to a staffing department",
    );
    expect(warning).toHaveTextContent("Store room (Level 1)");
    expect(
      within(warning).getByRole("button", { name: "Fix unassigned" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Emergency clinical" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Edited")).toBeInTheDocument();
    expect(screen.getByText("ER A")).toBeInTheDocument();
    expect(screen.getByText("Emergency physician")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Administration" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Included manually — no rooms assigned."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Open HR")).not.toBeInTheDocument();
    expect(screen.getByText("How FTE is calculated")).toBeInTheDocument();
  });

  it("renders the empty state, unassigned action and omits medical splits for hospitality", () => {
    const catalog = makeStaffingCatalog({ vertical: "hospitality" });
    const building = makeBuildingPlan({
      rooms: [
        makeRoom({
          id: "room-store",
          templateId: "room-unassigned",
          name: "Store room",
        }),
      ],
    });
    const summary = summarizeStaffing(building, catalog);
    const onEmpty = vi.fn();
    const onUnassigned = vi.fn();
    render(
      <StaffingOverviewContent
        summary={summary}
        unassignedAction={
          <button type="button" onClick={onUnassigned}>
            Assign
          </button>
        }
        emptyAction={
          <button type="button" onClick={onEmpty}>
            Open HR
          </button>
        }
      />,
    );

    expect(screen.queryByText(/medical \/ /)).not.toBeInTheDocument();
    expect(
      screen.getByText("No staffing departments yet."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open HR" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Assign" })).toBeInTheDocument();
  });

  it("wires the StaffingOverviewCard edit actions", async () => {
    const user = userEvent.setup();
    const { summary } = makeSummary();
    const onEditStaffing = vi.fn();
    render(
      <StaffingOverviewCard
        summary={summary}
        onEditStaffing={onEditStaffing}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Staffing (HR)" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Edit staffing" }));
    await user.click(
      screen.getByRole("button", { name: "Open Staffing & HR" }),
    );
    expect(onEditStaffing).toHaveBeenCalledTimes(2);
  });
});
