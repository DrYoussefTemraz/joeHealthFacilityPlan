"use client";

import { Badge } from "@/components/badge";
import { Icon } from "@/components/icons";
import { floorKindLabels, roomCategoryLabels } from "@/components/labels";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatArea } from "@/lib/format";
import {
  getAllowedRoomCategoriesForFloor,
  getRoomServiceCount,
  getRoomStudentSeats,
  getVerticalFeatures,
  isAllowanceExcludedFloor,
  isRoomTemplateAllowedOnFloor,
  summarizeBeds,
  type PlannerLookups,
} from "@/lib/planner";
import type { Floor, PlacedRoom, PlannerCatalog } from "@/lib/types";

import type { BuildingPlanActions } from "../hooks/use-building-plan";
import { floorKindIcons } from "../planner-icons";
import { RoomWorkspace } from "../room/room-workspace";
import { FloorRoomPicker } from "./floor-room-picker";

type FloorWorkspaceProps = {
  floor: Floor;
  rooms: PlacedRoom[];
  catalog: PlannerCatalog;
  lookups: PlannerLookups;
  actions: BuildingPlanActions;
  mode: "rooms" | "fitout";
  selectedRoomId: string | null;
  onSelectRoom: (roomId: string | null) => void;
  onRemoveRoom: (roomId: string) => void;
  onAddRoom: (templateId: string, oxygenTankVolumeL?: number) => void;
  onAddExternalOxygen: (tank: { volumeL: number; areaSqm: number }) => void;
  onOpenLayout: () => void;
  onOpenRooms: () => void;
  canAddRooms?: boolean;
  canRemoveRooms?: boolean;
  canEditRoom?: boolean;
  canEditFitout?: boolean;
  canOpenLayout?: boolean;
  canOpenRoomsStep?: boolean;
};

export function FloorWorkspace({
  floor,
  rooms,
  catalog,
  lookups,
  actions,
  mode,
  selectedRoomId,
  onSelectRoom,
  onRemoveRoom,
  onAddRoom,
  onAddExternalOxygen,
  onOpenLayout,
  onOpenRooms,
  canAddRooms = true,
  canRemoveRooms = true,
  canEditRoom = true,
  canEditFitout = true,
  canOpenLayout = true,
  canOpenRoomsStep = true,
}: FloorWorkspaceProps) {
  const incompatibleRooms = rooms.filter((room) => {
    const template = lookups.roomMap.get(room.templateId);
    return (
      template !== undefined &&
      !isRoomTemplateAllowedOnFloor(
        template,
        floor.kind,
        catalog.vertical,
        room.oxygenTankVolumeL,
      )
    );
  });
  const netRoomArea = rooms.reduce(
    (total, room) => total + room.areaSqm,
    0,
  );
  const features = getVerticalFeatures(catalog.vertical);
  const bedSummary = summarizeBeds(rooms, catalog);
  const studentSeats = features.studentSeats
    ? rooms.reduce((total, room) => {
        const template = lookups.roomMap.get(room.templateId);
        return template ? total + getRoomStudentSeats(room, template) : total;
      }, 0)
    : 0;
  const floorServices = rooms.reduce(
    (total, room) => total + getRoomServiceCount(room),
    0,
  );
  const allowedCategories = getAllowedRoomCategoriesForFloor(
    floor.kind,
    catalog.vertical,
  );
  const allowedCategoryText =
    allowedCategories
      ?.map((category) => roomCategoryLabels[category])
      .join(", ") ?? "";

  return (
    <section
      id="floors"
      data-planner-floor={floor.id}
      className="scroll-mt-48"
    >
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"
              >
                <Icon name={floorKindIcons[floor.kind]} className="size-4" />
              </span>
              <h2 className="text-lg font-semibold tracking-tight">
                {floor.name}
              </h2>
              <Badge variant="neutral">{floorKindLabels[floor.kind]}</Badge>
              {isAllowanceExcludedFloor(floor) ? (
                <Badge variant="neutral">Not deducted</Badge>
              ) : null}
              {floor.grossAreaSqm <= 0 ? (
                <Badge variant="warn">Layout area not set</Badge>
              ) : null}
              {incompatibleRooms.length > 0 ? (
                <Badge variant="warn">
                  {incompatibleRooms.length} incompatible{" "}
                  {incompatibleRooms.length === 1 ? "room" : "rooms"}
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {rooms.length} {rooms.length === 1 ? "room" : "rooms"} · net{" "}
              {formatArea(netRoomArea)} · layout{" "}
              {floor.grossAreaSqm <= 0
                ? "not set"
                : formatArea(floor.grossAreaSqm)}{" "}
              ·{" "}
              {features.studentSeats ? (
                <>
                  {studentSeats}{" "}
                  {studentSeats === 1 ? "student seat" : "student seats"}
                </>
              ) : (
                <>
                  {bedSummary.includedBeds}{" "}
                  {catalog.vertical === "hospitality"
                    ? bedSummary.includedBeds === 1
                      ? "guest bed"
                      : "guest beds"
                    : bedSummary.includedBeds === 1
                      ? "patient bed"
                      : "patient beds"}
                </>
              )}
              {features.services ? (
                <>
                  {" "}
                  · {floorServices}{" "}
                  {floorServices === 1 ? "service" : "services"}
                </>
              ) : null}
              {floor.kind === "parking" ? (
                <>
                  {" "}
                  · {floor.parkingSpaces ?? 0}{" "}
                  {floor.parkingSpaces === 1 ? "space" : "spaces"}
                </>
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canOpenLayout ? (
              <Button variant="ghost" size="sm" onClick={onOpenLayout}>
                Edit layout
              </Button>
            ) : null}
            {mode === "rooms" && floor.kind !== "parking" && canAddRooms ? (
              <FloorRoomPicker
                floor={floor}
                catalog={catalog}
                onAddRoom={onAddRoom}
                onAddExternalOxygen={onAddExternalOxygen}
                announce={actions.announce}
              />
            ) : null}
            {mode === "fitout" && canOpenRoomsStep ? (
              <Button variant="secondary" size="sm" onClick={onOpenRooms}>
                Add or remove rooms
              </Button>
            ) : null}
          </div>
        </div>

        {mode === "rooms" && floor.kind !== "parking" && !canAddRooms ? (
          <p className="mt-3 rounded-xl border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
            View only: adding rooms requires the Rooms &amp; beds add permission.
          </p>
        ) : null}

        {floor.kind === "basement" ? (
          <p className="mt-3 rounded-xl bg-muted/50 p-3 text-xs leading-5 text-muted-foreground">
            Basement rooms are limited to {allowedCategoryText}, plus non-room
            areas.
            {features.oxygenStorage
              ? " Oxygen tanks under 5,000 L are allowed here."
              : ""}
          </p>
        ) : null}

        {incompatibleRooms.length > 0 ? (
          <p className="mt-3 rounded-xl border border-warn/40 bg-warn-soft p-3 text-xs text-warn">
            {incompatibleRooms.length}{" "}
            {incompatibleRooms.length === 1 ? "room is" : "rooms are"} not
            allowed on a {floorKindLabels[floor.kind].toLowerCase()} floor.
            Remove {incompatibleRooms.length === 1 ? "it" : "them"} or change
            the floor type in Floors &amp; layout.
          </p>
        ) : null}

        {floor.kind === "parking" ? (
          <EmptyState className="mt-4 p-6 text-sm">
            Parking floor. Set the gross area and parking spaces in Floors &amp;
            layout. Room planning is not used on parking floors.
          </EmptyState>
        ) : rooms.length === 0 ? (
          <EmptyState className="mt-4 p-6 text-sm">
            {mode === "rooms" ? (
              canAddRooms ? (
                <>
                  This floor is empty. Use <span className="font-semibold">Add room</span>{" "}
                  above to place a room from {allowedCategoryText || "the permitted categories"}.
                </>
              ) : (
                "This floor is empty."
              )
            ) : (
              <>
                Add rooms first in{" "}
                <span className="font-semibold">
                  {features.studentSeats ? "Rooms & seats" : "Rooms & beds"}
                </span>
                , then return here to equip them.
              </>
            )}
          </EmptyState>
        ) : (
          <RoomWorkspace
            floor={floor}
            rooms={rooms}
            catalog={catalog}
            lookups={lookups}
            actions={actions}
            mode={mode}
            selectedRoomId={selectedRoomId}
            onSelectRoom={onSelectRoom}
            onRemoveRoom={onRemoveRoom}
            canRemoveRoom={canRemoveRooms}
            canEditRoom={canEditRoom}
            canEditFitout={canEditFitout}
          />
        )}
      </div>
    </section>
  );
}
