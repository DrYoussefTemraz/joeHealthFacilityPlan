import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FloorRoomPicker } from "@/components/planner/floor/floor-room-picker";
import { OxygenTankAddPrompt } from "@/components/planner/floor/oxygen-tank-add-prompt";
import type { BuildingPlanActions } from "@/components/planner/hooks/use-building-plan";
import type { PlannerLocation } from "@/components/planner/hooks/use-active-planner-location";
import { PlannerLocationCard } from "@/components/planner/planner-location-card";
import { RoomWorkspace } from "@/components/planner/room/room-workspace";
import { FloorStep } from "@/components/planner/steps/floor-step";
import {
  createPlannerLookups,
  OXYGEN_TANK_TEMPLATE_ID,
} from "@/lib/planner";
import type { BedClass, FloorKind, PlannerCatalog } from "@/lib/types";

import {
  makeCatalog,
  makeFloor,
  makeRoom,
  makeRoomTemplate,
} from "../../../../tests/factories/planner";

const bedClass: BedClass = {
  id: "inpatient",
  vertical: "healthcare",
  name: "Inpatient bed",
  shortName: "Inpatient",
  group: "inpatient",
  includeInBedCount: true,
  unitLabel: "bed",
  sortOrder: 1,
};

function makeFloorCatalog(): PlannerCatalog {
  return makeCatalog("healthcare", {
    bedClasses: [bedClass],
    roomTemplates: [
      makeRoomTemplate({
        id: "room-er",
        name: "Emergency room",
        category: "emergency-trauma",
        defaultAreaSqm: 40,
        patientBeds: 2,
        defaultBedClassId: "inpatient",
      }),
      makeRoomTemplate({
        id: "room-office",
        name: "Office",
        category: "administrative-staff",
        defaultAreaSqm: 15,
        patientBeds: 0,
      }),
      makeRoomTemplate({
        id: OXYGEN_TANK_TEMPLATE_ID,
        name: "Oxygen tank",
        category: "plant-engineering",
        patientBeds: 0,
      }),
    ],
  });
}

function makeHandlers() {
  return {
    announce: vi.fn(),
    addAsset: vi.fn(),
    changeAssetQuantity: vi.fn(),
    removeAsset: vi.fn(),
    setAssetPriority: vi.fn(),
    resetAssetPriority: vi.fn(),
    setCategoryPriority: vi.fn(),
    applyCategoryPriorityToAll: vi.fn(),
    addRecommended: vi.fn(),
    addRecommendedItem: vi.fn(),
    setServiceDepartment: vi.fn(),
    addService: vi.fn(),
    removeService: vi.fn(),
    renameRoom: vi.fn(),
    updateRoomArea: vi.fn(),
    setOxygenTankVolume: vi.fn(),
    setRoomBedCount: vi.fn(),
    setRoomBedClass: vi.fn(),
    resetRoomBeds: vi.fn(),
    setRoomStudentSeats: vi.fn(),
    resetRoomStudentSeats: vi.fn(),
    setRoomBathroomType: vi.fn(),
    setRoomAccessibleBathroom: vi.fn(),
    setRoomAccessible: vi.fn(),
    setStaffingDepartment: vi.fn(),
  } as unknown as BuildingPlanActions & Record<string, ReturnType<typeof vi.fn>>;
}

describe("FloorRoomPicker", () => {
  it("groups allowed room templates by category and adds a selected room", async () => {
    const user = userEvent.setup();
    const onAddRoom = vi.fn();
    render(
      <FloorRoomPicker
        floor={makeFloor({ id: "floor-ground", name: "Ground floor", kind: "ground" })}
        catalog={makeFloorCatalog()}
        onAddRoom={onAddRoom}
        onAddExternalOxygen={vi.fn()}
        announce={vi.fn()}
      />,
    );

    const select = screen.getByLabelText("Add room to Ground floor");
    const groups = within(select).getAllByRole("group");
    expect(groups.map((group) => group.getAttribute("label"))).toEqual([
      "Emergency & trauma",
      "Administrative & staff",
      "Plant & engineering",
    ]);

    await user.selectOptions(select, "room-office");
    expect(onAddRoom).toHaveBeenCalledWith("room-office");
    expect(select).toHaveValue("");
  });

  it("limits basement rooms to the allowed categories and hides the picker on parking floors", () => {
    const catalog = makeFloorCatalog();
    const { rerender } = render(
      <FloorRoomPicker
        floor={makeFloor({ name: "Basement", kind: "basement" })}
        catalog={catalog}
        onAddRoom={vi.fn()}
        onAddExternalOxygen={vi.fn()}
        announce={vi.fn()}
      />,
    );
    const select = screen.getByLabelText("Add room to Basement");
    expect(
      within(select)
        .getAllByRole("group")
        .map((group) => group.getAttribute("label")),
    ).toEqual(["Administrative & staff", "Plant & engineering"]);
    expect(
      within(select).queryByRole("option", { name: "Emergency room" }),
    ).not.toBeInTheDocument();

    rerender(
      <FloorRoomPicker
        floor={makeFloor({ name: "Parking", kind: "parking" })}
        catalog={catalog}
        onAddRoom={vi.fn()}
        onAddExternalOxygen={vi.fn()}
        announce={vi.fn()}
      />,
    );
    expect(screen.queryByLabelText("Add room to Parking")).not.toBeInTheDocument();
  });

  it("asks for a tank volume before adding oxygen storage and supports cancellation", async () => {
    const user = userEvent.setup();
    const onAddRoom = vi.fn();
    const announce = vi.fn();
    render(
      <FloorRoomPicker
        floor={makeFloor({ name: "Ground floor", kind: "ground" })}
        catalog={makeFloorCatalog()}
        onAddRoom={onAddRoom}
        onAddExternalOxygen={vi.fn()}
        announce={announce}
      />,
    );

    await user.selectOptions(
      screen.getByLabelText("Add room to Ground floor"),
      OXYGEN_TANK_TEMPLATE_ID,
    );
    expect(onAddRoom).not.toHaveBeenCalled();
    expect(
      screen.getByRole("region", { name: "Oxygen tank setup" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(
      screen.queryByRole("region", { name: "Oxygen tank setup" }),
    ).not.toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText("Add room to Ground floor"),
      OXYGEN_TANK_TEMPLATE_ID,
    );
    await user.click(screen.getByRole("button", { name: "Add tank" }));
    expect(onAddRoom).toHaveBeenCalledWith(OXYGEN_TANK_TEMPLATE_ID, 3000);
    expect(
      screen.queryByRole("region", { name: "Oxygen tank setup" }),
    ).not.toBeInTheDocument();
  });

  it("routes over-5,000 L tanks to the external compound and ignores empty input", async () => {
    const user = userEvent.setup();
    const onAddRoom = vi.fn();
    const onAddExternalOxygen = vi.fn();
    const announce = vi.fn();
    render(
      <FloorRoomPicker
        floor={makeFloor({ name: "Ground floor", kind: "ground" })}
        catalog={makeFloorCatalog()}
        onAddRoom={onAddRoom}
        onAddExternalOxygen={onAddExternalOxygen}
        announce={announce}
      />,
    );

    await user.selectOptions(
      screen.getByLabelText("Add room to Ground floor"),
      OXYGEN_TANK_TEMPLATE_ID,
    );
    const volume = screen.getByLabelText("Oxygen tank volume in litres");
    fireEvent.change(volume, { target: { value: "6000" } });
    const area = screen.getByLabelText(
      "External oxygen compound area in square metres",
    );
    fireEvent.change(area, { target: { value: "45" } });
    await user.click(
      screen.getByRole("button", { name: "Add external compound" }),
    );
    expect(onAddExternalOxygen).toHaveBeenCalledWith({
      volumeL: 6000,
      areaSqm: 45,
    });
    expect(announce).toHaveBeenCalledWith(
      "Added a 6,000 L external oxygen tank to the site compound.",
    );
    expect(onAddRoom).not.toHaveBeenCalled();

    await user.selectOptions(
      screen.getByLabelText("Add room to Ground floor"),
      OXYGEN_TANK_TEMPLATE_ID,
    );
    fireEvent.change(
      screen.getByLabelText("Oxygen tank volume in litres"),
      { target: { value: "0" } },
    );
    expect(screen.getByRole("button", { name: "Add tank" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Add tank" }));
    expect(onAddRoom).not.toHaveBeenCalled();
  });
});

describe("OxygenTankAddPrompt", () => {
  function renderPrompt({
    floorKind = "upper",
    volumeInput = "5000",
    areaInput = "30",
  }: {
    floorKind?: FloorKind;
    volumeInput?: string;
    areaInput?: string;
  } = {}) {
    const handlers = {
      onVolumeChange: vi.fn(),
      onAreaChange: vi.fn(),
      onAddIndoor: vi.fn(),
      onAddExternal: vi.fn(),
      onCancel: vi.fn(),
    };
    const result = render(
      <OxygenTankAddPrompt
        floorKind={floorKind}
        volumeInput={volumeInput}
        areaInput={areaInput}
        {...handlers}
      />,
    );
    return { ...handlers, ...result };
  }

  it("blocks a fixed tank on an upper floor and explains why", () => {
    const { onAddIndoor } = renderPrompt({ floorKind: "upper" });
    expect(screen.getAllByText("Fixed tank · 5,000 L")).toHaveLength(2);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Fixed 5,000 L tanks are ground-floor only",
    );
    const add = screen.getByRole("button", { name: "Add tank" });
    expect(add).toBeDisabled();
    fireEvent.click(add);
    expect(onAddIndoor).not.toHaveBeenCalled();
  });

  it("allows a portable tank on a basement floor and calls the change handlers", () => {
    const { onVolumeChange, onAreaChange } = renderPrompt({
      floorKind: "basement",
      volumeInput: "1200",
    });
    expect(
      screen.getAllByText("Portable tank · under 5,000 L"),
    ).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Add tank" })).toBeEnabled();
    expect(
      screen.queryByLabelText("External oxygen compound area in square metres"),
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Oxygen tank volume in litres"), {
      target: { value: "2500" },
    });
    expect(onVolumeChange).toHaveBeenCalledWith("2500");
    expect(onAreaChange).not.toHaveBeenCalled();
  });

  it("handles an unset volume, an external compound and the cancel action", () => {
    const { onAddExternal, onCancel } = renderPrompt({
      floorKind: "ground",
      volumeInput: "0",
    });
    expect(screen.getAllByText("Tank volume not set")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Add tank" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    const external = renderPrompt({
      floorKind: "ground",
      volumeInput: "6000",
      areaInput: "0",
    });
    expect(screen.getAllByText("Bulk tank · over 5,000 L").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: "Add external compound" }),
    ).toBeDisabled();
    expect(onAddExternal).not.toHaveBeenCalled();

    external.rerender(
      <OxygenTankAddPrompt
        floorKind="ground"
        volumeInput="6000"
        areaInput="30"
        onVolumeChange={external.onVolumeChange}
        onAreaChange={external.onAreaChange}
        onAddIndoor={external.onAddIndoor}
        onAddExternal={external.onAddExternal}
        onCancel={external.onCancel}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Add external compound" }),
    );
    expect(external.onAddExternal).toHaveBeenCalledTimes(1);
  });
});

describe("PlannerLocationCard", () => {
  const floors = [
    makeFloor({ id: "floor-ground", name: "Ground floor", level: 0 }),
    makeFloor({ id: "floor-1", name: "Level 1", level: 1 }),
    makeFloor({ id: "floor-2", name: "Level 2", level: 2 }),
  ];
  const rooms = [
    makeRoom({ id: "room-a", name: "ER A", floorId: "floor-ground" }),
    makeRoom({ id: "room-b", name: "ER B", floorId: "floor-ground" }),
    makeRoom({ id: "room-c", name: "Ward C", floorId: "floor-1" }),
  ];

  it("shows the active floor and room and jumps between floors and rooms", async () => {
    const user = userEvent.setup();
    const onNavigateFloor = vi.fn();
    const onNavigateRoom = vi.fn();
    const location: PlannerLocation = {
      floorId: "floor-ground",
      roomId: "room-a",
    };
    render(
      <PlannerLocationCard
        floors={floors}
        rooms={rooms}
        activeLocation={location}
        onNavigateFloor={onNavigateFloor}
        onNavigateRoom={onNavigateRoom}
      />,
    );

    expect(screen.getByText("You are here")).toBeInTheDocument();
    const breadcrumb = screen.getByText(/Ground floor/, {
      selector: "p[aria-live='polite']",
    });
    expect(breadcrumb).toHaveTextContent("Ground floor › ER A");

    const floorSelect = screen.getByLabelText("Jump to floor");
    await user.selectOptions(floorSelect, "floor-1");
    expect(onNavigateFloor).toHaveBeenCalledWith("floor-1");

    const roomSelect = screen.getByLabelText("Jump to room");
    expect(
      within(roomSelect)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Choose a room…", "ER A", "ER B"]);
    await user.selectOptions(roomSelect, "room-b");
    expect(onNavigateRoom).toHaveBeenCalledWith(rooms[1]);

    expect(screen.getByRole("button", { name: "Previous floor" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Next floor" }));
    expect(onNavigateFloor).toHaveBeenLastCalledWith("floor-1");
  });

  it("disables floor stepping at the ends and handles the last floor's controls", async () => {
    const user = userEvent.setup();
    const onNavigateFloor = vi.fn();
    const { rerender } = render(
      <PlannerLocationCard
        floors={floors}
        rooms={rooms}
        activeLocation={{ floorId: "floor-2", roomId: null }}
        onNavigateFloor={onNavigateFloor}
        onNavigateRoom={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Next floor" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Previous floor" }));
    expect(onNavigateFloor).toHaveBeenLastCalledWith("floor-1");

    const roomSelect = screen.getByLabelText("Jump to room");
    expect(roomSelect).toBeDisabled();
    expect(roomSelect).toHaveTextContent("No rooms on this floor");

    rerender(
      <PlannerLocationCard
        floors={[]}
        rooms={[]}
        activeLocation={null}
        onNavigateFloor={onNavigateFloor}
        onNavigateRoom={vi.fn()}
      />,
    );
    expect(screen.getByText("No floors yet")).toBeInTheDocument();
    expect(screen.queryByLabelText("Jump to floor")).not.toBeInTheDocument();
    expect(
      screen.getByText(/Add a floor from the control at the bottom/),
    ).toBeInTheDocument();
  });
});

describe("RoomWorkspace selection and removal", () => {
  const catalog = makeFloorCatalog();
  const floor = makeFloor({ id: "floor-ground", name: "Ground floor" });

  it("lists rooms with badges, selects a room and renders the edit panel", async () => {
    const user = userEvent.setup();
    const lookups = createPlannerLookups(catalog);
    const onSelectRoom = vi.fn();
    const onRemoveRoom = vi.fn();
    const actions = makeHandlers();
    const rooms = [
      makeRoom({
        id: "room-er-1",
        name: "ER A",
        templateId: "room-er",
        areaSqm: 45,
      }),
      makeRoom({
        id: "room-office-1",
        name: "Tank room",
        templateId: OXYGEN_TANK_TEMPLATE_ID,
        areaSqm: 15,
        oxygenTankVolumeL: 6000,
      }),
    ];

    const { rerender } = render(
      <RoomWorkspace
        floor={floor}
        rooms={rooms}
        catalog={catalog}
        lookups={lookups}
        actions={actions}
        mode="rooms"
        selectedRoomId={null}
        onSelectRoom={onSelectRoom}
        onRemoveRoom={onRemoveRoom}
      />,
    );

    expect(screen.getByRole("heading", { name: "Rooms" })).toBeInTheDocument();
    expect(
      screen.getByText((_, element) =>
        Boolean(
          element?.tagName === "P" &&
            element.textContent?.includes("Choose a room from the list"),
        ),
      ),
    ).toBeInTheDocument();
    const erButton = screen.getByRole("button", { name: /ER A/ });
    expect(within(erButton).getByText("2 Inpatient beds")).toBeInTheDocument();
    expect(
      within(erButton).queryByText("Wrong floor"),
    ).not.toBeInTheDocument();
    const tankButton = screen.getByRole("button", { name: /Tank room/ });
    expect(within(tankButton).getByText("Wrong floor")).toBeInTheDocument();

    await user.click(erButton);
    expect(onSelectRoom).toHaveBeenCalledWith("room-er-1");

    rerender(
      <RoomWorkspace
        floor={floor}
        rooms={rooms}
        catalog={catalog}
        lookups={lookups}
        actions={actions}
        mode="rooms"
        selectedRoomId="room-er-1"
        onSelectRoom={onSelectRoom}
        onRemoveRoom={onRemoveRoom}
      />,
    );
    expect(screen.getByLabelText("Room name")).toHaveValue("ER A");
    expect(screen.getByLabelText("Room area for ER A")).toHaveValue(45);

    fireEvent.change(screen.getByLabelText("Room name"), {
      target: { value: "ER Alpha" },
    });
    expect(actions.renameRoom).toHaveBeenLastCalledWith(
      "room-er-1",
      "ER Alpha",
    );
    fireEvent.change(screen.getByLabelText("Room area for ER A"), {
      target: { value: "52" },
    });
    expect(actions.updateRoomArea).toHaveBeenLastCalledWith("room-er-1", 52);

    await user.click(screen.getByRole("button", { name: "Remove ER A" }));
    expect(onRemoveRoom).toHaveBeenCalledWith("room-er-1");

    await user.click(screen.getByRole("button", { name: "← Back to rooms" }));
    expect(onSelectRoom).toHaveBeenLastCalledWith(null);
  });

  it("uses fit-out wording and shows healthcare asset and service badges", () => {
    const lookups = createPlannerLookups(catalog);
    render(
      <RoomWorkspace
        floor={floor}
        rooms={[
          makeRoom({
            id: "room-er-1",
            name: "ER A",
            templateId: "room-er",
            assets: [{ id: "a1", assetId: "missing", quantity: 2 }],
          }),
        ]}
        catalog={catalog}
        lookups={lookups}
        actions={makeHandlers()}
        mode="fitout"
        selectedRoomId={null}
        onSelectRoom={vi.fn()}
        onRemoveRoom={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Rooms to fit out" }),
    ).toBeInTheDocument();
    expect(screen.getByText("2 items")).toBeInTheDocument();
    expect(screen.getByText("0 services")).toBeInTheDocument();
    expect(
      screen.getByText(/Choose a room from the list to edit its equipment/),
    ).toBeInTheDocument();
  });
});

describe("FloorStep", () => {
  it("sends the user to floors when no floors exist", async () => {
    const user = userEvent.setup();
    const onGoToFloors = vi.fn();
    render(
      <FloorStep
        mode="rooms"
        floors={[]}
        rooms={[]}
        selectedFloor={null}
        selectedFloorRooms={[]}
        selectedRoomId={null}
        catalog={makeFloorCatalog()}
        lookups={createPlannerLookups(makeFloorCatalog())}
        actions={makeHandlers()}
        activeLocation={null}
        onNavigateFloor={vi.fn()}
        onNavigateRoom={vi.fn()}
        onSelectRoom={vi.fn()}
        onRemoveRoom={vi.fn()}
        onAddRoom={vi.fn()}
        onAddExternalOxygen={vi.fn()}
        onOpenLayout={vi.fn()}
        onOpenRooms={vi.fn()}
        onGoToFloors={onGoToFloors}
      />,
    );
    await user.click(
      screen.getByRole("button", { name: "Go to Floors & layout" }),
    );
    expect(onGoToFloors).toHaveBeenCalledTimes(1);
  });

  it("renders the location card and floor workspace actions for fit-out", async () => {
    const user = userEvent.setup();
    const catalog = makeFloorCatalog();
    const floor = makeFloor({
      id: "floor-ground",
      name: "Ground floor",
      grossAreaSqm: 120,
    });
    const onOpenLayout = vi.fn();
    const onOpenRooms = vi.fn();
    const onAddRoom = vi.fn();
    render(
      <FloorStep
        mode="fitout"
        floors={[floor]}
        rooms={[makeRoom({ id: "room-er-1", name: "ER A", templateId: "room-er" })]}
        selectedFloor={floor}
        selectedFloorRooms={[
          makeRoom({
            id: "room-er-1",
            name: "ER A",
            templateId: "room-er",
            assets: [{ id: "a1", assetId: "missing", quantity: 1 }],
          }),
        ]}
        selectedRoomId={null}
        catalog={catalog}
        lookups={createPlannerLookups(catalog)}
        actions={makeHandlers()}
        activeLocation={{ floorId: "floor-ground", roomId: "room-er-1" }}
        onNavigateFloor={vi.fn()}
        onNavigateRoom={vi.fn()}
        onSelectRoom={vi.fn()}
        onRemoveRoom={vi.fn()}
        onAddRoom={onAddRoom}
        onAddExternalOxygen={vi.fn()}
        onOpenLayout={onOpenLayout}
        onOpenRooms={onOpenRooms}
        onGoToFloors={vi.fn()}
      />,
    );

    expect(
      screen.getByText(/Ground floor/, {
        selector: "p[aria-live='polite']",
      }),
    ).toHaveTextContent("Ground floor › ER A");
    expect(
      screen.getByText(/1 room · net 40 m² · layout 120 m²/),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Add room to Ground floor"),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit layout" }));
    expect(onOpenLayout).toHaveBeenCalledTimes(1);
    await user.click(
      screen.getByRole("button", { name: "Add or remove rooms" }),
    );
    expect(onOpenRooms).toHaveBeenCalledTimes(1);
    expect(onAddRoom).not.toHaveBeenCalled();
  });
});
