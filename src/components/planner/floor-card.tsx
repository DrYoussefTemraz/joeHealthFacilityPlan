"use client";

import { useState } from "react";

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

import { FloorNonRoomAreas } from "./floor/floor-non-room-areas";
import { FloorSettings } from "./floor/floor-settings";
import type { BuildingPlanActions } from "./hooks/use-building-plan";
import { floorKindIcons } from "./planner-icons";

type FloorCardProps = {
  floor: Floor;
  rooms: PlacedRoom[];
  catalog: PlannerCatalog;
  lookups: PlannerLookups;
  actions: BuildingPlanActions;
  landAreaSqm: number;
  footprintAreaSqm: number;
  isFootprintConfigured: boolean;
  canEdit?: boolean;
  canOpenRooms?: boolean;
  expanded: boolean;
  onToggleExpanded: () => void;
  onOpenRooms: () => void;
  onRemoveFloor: () => void;
};

/**
 * Floor shell for the Floors & layout step. It owns the floor type, layout
 * area and non-room areas; room cards live in the Rooms step so this section
 * stays short even when a floor has many rooms.
 */
export function FloorCard({
  floor,
  rooms,
  catalog,
  lookups,
  actions,
  landAreaSqm,
  footprintAreaSqm,
  isFootprintConfigured,
  canEdit = true,
  canOpenRooms = true,
  expanded,
  onToggleExpanded,
  onOpenRooms,
  onRemoveFloor,
}: FloorCardProps) {
  const allowedRoomCategories = getAllowedRoomCategoriesForFloor(
    floor.kind,
    catalog.vertical,
  );
  const allowedCategoryLabels =
    allowedRoomCategories?.map((category) => roomCategoryLabels[category]) ??
    [];
  const allowedCategoryText =
    allowedCategoryLabels.length === 0
      ? ""
      : allowedCategoryLabels.length === 1
        ? allowedCategoryLabels[0]
        : `${allowedCategoryLabels.slice(0, -1).join(", ")} and ${
            allowedCategoryLabels[allowedCategoryLabels.length - 1]
          }`;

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
  const [floorRuleError, setFloorRuleError] = useState("");

  const roomSummary =
    rooms.length === 0
      ? "No rooms yet"
      : `${rooms.length} ${rooms.length === 1 ? "room" : "rooms"} · ${
          features.studentSeats
            ? `${studentSeats} ${
                studentSeats === 1 ? "student seat" : "student seats"
              }`
            : `${bedSummary.includedBeds} ${
                catalog.vertical === "hospitality"
                  ? bedSummary.includedBeds === 1
                    ? "guest bed"
                    : "guest beds"
                  : bedSummary.includedBeds === 1
                    ? "patient bed"
                    : "patient beds"
              }`
        }`;

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"
            >
              <Icon name={floorKindIcons[floor.kind]} className="size-4" />
            </span>
            {canEdit ? (
              <input
                value={floor.name}
                onChange={(event) =>
                  actions.updateFloor(floor.id, {
                    name: event.currentTarget.value,
                  })
                }
                className="min-w-0 max-w-full rounded-md border border-transparent bg-transparent px-0.5 py-0 text-base font-semibold outline-none transition-colors hover:border-border focus:border-border focus-visible:ring-2 focus-visible:ring-brand"
                aria-label="Floor name"
              />
            ) : (
              <h2 className="text-base font-semibold">{floor.name}</h2>
            )}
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
          <p className="mt-0.5 text-xs text-muted-foreground">
            {roomSummary} · net {formatArea(netRoomArea)} · layout{" "}
            {floor.grossAreaSqm <= 0
              ? "not set"
              : formatArea(floor.grossAreaSqm)}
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
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleExpanded}
            aria-expanded={expanded}
          >
            {expanded ? "Collapse" : "Expand"}
          </Button>

          {canEdit && rooms.length === 0 ? (
            <Button variant="danger" size="sm" onClick={onRemoveFloor}>
              Remove floor
            </Button>
          ) : null}

          {canOpenRooms && floor.kind !== "parking" ? (
            <Button size="sm" onClick={onOpenRooms}>
              {rooms.length === 0 ? "Add rooms" : "Open rooms"}
            </Button>
          ) : null}
        </div>
      </div>

      {expanded ? (
        <>
          <FloorSettings
            floor={floor}
            netRoomAreaSqm={netRoomArea}
            landAreaSqm={landAreaSqm}
            footprintAreaSqm={footprintAreaSqm}
            isFootprintConfigured={isFootprintConfigured}
            readOnly={!canEdit}
            onChange={(patch) => {
              const nextKind = patch.kind;
              if (nextKind && nextKind !== floor.kind) {
                const blockedRooms = rooms.filter((room) => {
                  const template = lookups.roomMap.get(room.templateId);
                  return (
                    template !== undefined &&
                    !isRoomTemplateAllowedOnFloor(
                      template,
                      nextKind,
                      catalog.vertical,
                      room.oxygenTankVolumeL,
                    )
                  );
                });

                if (blockedRooms.length > 0) {
                  const message = `${floor.name} has ${blockedRooms.length} ${
                    blockedRooms.length === 1 ? "room" : "rooms"
                  } that are not allowed on a ${floorKindLabels[
                    nextKind
                  ].toLowerCase()} floor. Remove them before changing the floor type.`;
                  setFloorRuleError(message);
                  actions.announce(message);
                  return;
                }
              }

              setFloorRuleError("");
              actions.updateFloor(floor.id, patch);
            }}
          />

          {floorRuleError ? (
            <p
              role="status"
              className="mt-2 rounded-lg border border-warn/40 bg-warn-soft p-2 text-xs text-warn"
            >
              {floorRuleError}
            </p>
          ) : null}

          {floor.kind === "basement" ? (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Basement floors are limited to {allowedCategoryText} rooms, plus
              non-room areas.
              {features.oxygenStorage
                ? " Oxygen tanks under 5,000 L are allowed here; fixed 5,000 L and bulk tanks are not."
                : ""}
            </p>
          ) : null}

          {features.oxygenStorage && floor.kind === "ground" ? (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Portable and fixed 5,000 L oxygen tanks are allowed here. Tanks
              above 5,000 L go in the external site compound.
            </p>
          ) : null}

          {features.oxygenStorage && floor.kind === "upper" ? (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Oxygen storage rooms are limited to ground and basement floors.
            </p>
          ) : null}

          <FloorNonRoomAreas
            floor={floor}
            readOnly={!canEdit}
            netRoomAreaSqm={netRoomArea}
            onAdd={(label) => actions.addNonRoomArea(floor.id, label)}
            onUpdate={(lineId, patch) =>
              actions.updateNonRoomArea(floor.id, lineId, patch)
            }
            onRemove={(lineId) =>
              actions.removeNonRoomArea(floor.id, lineId)
            }
            onUseRoomArea={(grossAreaSqm) =>
              actions.updateFloor(floor.id, { grossAreaSqm })
            }
            onUseSuggestedGross={(grossAreaSqm) =>
              actions.updateFloor(floor.id, { grossAreaSqm })
            }
          />

          {incompatibleRooms.length > 0 ? (
            <p className="mt-4 rounded-xl border border-warn/40 bg-warn-soft p-3 text-xs text-warn">
              {incompatibleRooms.length}{" "}
              {incompatibleRooms.length === 1 ? "room is" : "rooms are"} not
              allowed on a {floorKindLabels[floor.kind].toLowerCase()} floor.
              Open the rooms step to remove{" "}
              {incompatibleRooms.length === 1 ? "it" : "them"} or change the
              floor type.
            </p>
          ) : null}

          {floor.kind === "parking" ? (
            <EmptyState className="mt-5 p-6 text-sm">
              Parking floor. Set the gross area and parking spaces above. Room
              planning is not used on parking floors.
            </EmptyState>
          ) : rooms.length === 0 ? (
            <EmptyState className="mt-5 p-6 text-sm">
              {canOpenRooms
                ? `This floor is empty. Open rooms to add a room type from ${
                    allowedCategoryText || "the permitted categories"
                  }.`
                : "This floor is empty."}
            </EmptyState>
          ) : (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/50 p-3 text-sm">
              <p className="text-muted-foreground">
                {features.studentSeats
                  ? "Room areas, student seats and equipment are edited in the Rooms and Fit-out steps."
                  : "Room areas, bed counts and equipment are edited in the Rooms and Fit-out steps."}
              </p>
              {canOpenRooms ? (
                <Button variant="secondary" size="sm" onClick={onOpenRooms}>
                  Open {floor.name} rooms
                </Button>
              ) : null}
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
