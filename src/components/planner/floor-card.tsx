"use client";

import { useMemo, useState } from "react";

import { Badge } from "@/components/badge";
import { floorKindLabels, roomCategoryLabels } from "@/components/labels";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { formatArea } from "@/lib/format";
import {
  DEFAULT_EXTERNAL_OXYGEN_AREA_SQM,
  DEFAULT_OXYGEN_TANK_VOLUME_L,
  getAllowedRoomCategoriesForFloor,
  getRoomCategoryOrder,
  getRoomServiceCount,
  isAllowanceExcludedFloor,
  isRoomTemplateAllowedOnFloor,
  OXYGEN_TANK_TEMPLATE_ID,
  summarizeBeds,
  type PlannerLookups,
} from "@/lib/planner";
import type { Floor, PlacedRoom, PlannerCatalog } from "@/lib/types";

import { FloorNonRoomAreas } from "./floor/floor-non-room-areas";
import { FloorSettings } from "./floor/floor-settings";
import { OxygenTankAddPrompt } from "./floor/oxygen-tank-add-prompt";
import type { BuildingPlanActions } from "./hooks/use-building-plan";
import { RoomCard } from "./room/room-card";

function toNonNegativeNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

type FloorCardProps = {
  floor: Floor;
  rooms: PlacedRoom[];
  catalog: PlannerCatalog;
  lookups: PlannerLookups;
  actions: BuildingPlanActions;
  landAreaSqm: number;
  footprintAreaSqm: number;
  isFootprintConfigured: boolean;
  onAddRoom: (templateId: string, oxygenTankVolumeL?: number) => void;
  onRemoveFloor: () => void;
  onRemoveRoom: (roomId: string) => void;
  isRoomExpanded: (roomId: string) => boolean;
  onToggleRoomExpanded: (roomId: string) => void;
};

export function FloorCard({
  floor,
  rooms,
  catalog,
  lookups,
  actions,
  landAreaSqm,
  footprintAreaSqm,
  isFootprintConfigured,
  onAddRoom,
  onRemoveFloor,
  onRemoveRoom,
  isRoomExpanded,
  onToggleRoomExpanded,
}: FloorCardProps) {
  const groups = useMemo(
    () =>
      getRoomCategoryOrder(catalog.vertical)
        .filter((category) => {
          const allowed = getAllowedRoomCategoriesForFloor(
            floor.kind,
            catalog.vertical,
          );
          return allowed === null || allowed.includes(category);
        })
        .map((category) => ({
          category,
          rooms: catalog.roomTemplates
            .filter(
              (room) =>
                room.category === category &&
                isRoomTemplateAllowedOnFloor(
                  room,
                  floor.kind,
                  catalog.vertical,
                ),
            )
            .sort((a, b) => a.name.localeCompare(b.name)),
        }))
        .filter((group) => group.rooms.length > 0),
    [catalog.roomTemplates, catalog.vertical, floor.kind],
  );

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
  const bedSummary = summarizeBeds(rooms, catalog);
  const floorBeds = bedSummary.includedBeds;
  const floorServices = rooms.reduce(
    (total, room) => total + getRoomServiceCount(room),
    0,
  );
  const [expanded, setExpanded] = useState(true);
  const [floorRuleError, setFloorRuleError] = useState("");
  const [oxygenPromptOpen, setOxygenPromptOpen] = useState(false);
  const [oxygenVolumeInput, setOxygenVolumeInput] = useState(
    String(DEFAULT_OXYGEN_TANK_VOLUME_L),
  );
  const [oxygenAreaInput, setOxygenAreaInput] = useState(
    String(DEFAULT_EXTERNAL_OXYGEN_AREA_SQM),
  );

  function closeOxygenPrompt() {
    setOxygenPromptOpen(false);
    setOxygenVolumeInput(String(DEFAULT_OXYGEN_TANK_VOLUME_L));
    setOxygenAreaInput(String(DEFAULT_EXTERNAL_OXYGEN_AREA_SQM));
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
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
            <Badge variant="neutral">{floorKindLabels[floor.kind]}</Badge>
            {isAllowanceExcludedFloor(floor) ? (
              <Badge variant="neutral">Not deducted</Badge>
            ) : null}
            {floor.grossAreaSqm <= 0 ? (
              <Badge variant="warn">Layout area not set</Badge>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {rooms.length} {rooms.length === 1 ? "room" : "rooms"} · net{" "}
            {formatArea(netRoomArea)} · layout{" "}
            {floor.grossAreaSqm <= 0
              ? "not set"
              : formatArea(floor.grossAreaSqm)}{" "}
            · {floorBeds}{" "}
            {catalog.vertical === "hospitality"
              ? floorBeds === 1
                ? "guest bed"
                : "guest beds"
              : floorBeds === 1
                ? "patient bed"
                : "patient beds"}
            {catalog.vertical === "healthcare" ? (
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
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
          >
            {expanded ? "Collapse" : "Expand"}
          </Button>

          {rooms.length === 0 ? (
            <Button variant="danger" size="sm" onClick={onRemoveFloor}>
              Remove floor
            </Button>
          ) : null}

          {floor.kind !== "parking" ? (
            <Select
              value=""
              onChange={(event) => {
                const templateId = event.currentTarget.value;
                if (!templateId) {
                  return;
                }
                if (templateId === OXYGEN_TANK_TEMPLATE_ID) {
                  setOxygenPromptOpen(true);
                  setOxygenVolumeInput(String(DEFAULT_OXYGEN_TANK_VOLUME_L));
                  setOxygenAreaInput(
                    String(DEFAULT_EXTERNAL_OXYGEN_AREA_SQM),
                  );
                  return;
                }
                setOxygenPromptOpen(false);
                onAddRoom(templateId);
              }}
              placeholder="+ Add room…"
              groups={groups.map((group) => ({
                label: roomCategoryLabels[group.category],
                options: group.rooms.map((room) => ({
                  value: room.id,
                  label: room.name,
                })),
              }))}
              fullWidth={false}
              className="rounded-full py-2 text-xs font-semibold"
              aria-label={`Add room to ${floor.name}`}
            />
          ) : null}
        </div>
      </div>

      {oxygenPromptOpen ? (
        <OxygenTankAddPrompt
          floorKind={floor.kind}
          volumeInput={oxygenVolumeInput}
          areaInput={oxygenAreaInput}
          onVolumeChange={setOxygenVolumeInput}
          onAreaChange={setOxygenAreaInput}
          onAddIndoor={() => {
            const volumeL = toNonNegativeNumber(oxygenVolumeInput);
            if (volumeL <= 0) {
              return;
            }
            onAddRoom(OXYGEN_TANK_TEMPLATE_ID, volumeL);
            closeOxygenPrompt();
          }}
          onAddExternal={() => {
            const volumeL = toNonNegativeNumber(oxygenVolumeInput);
            const areaSqm = toNonNegativeNumber(oxygenAreaInput);
            if (volumeL <= 0 || areaSqm <= 0) {
              return;
            }
            actions.updateSite({
              externalOxygenTank: { volumeL, areaSqm },
            });
            actions.announce(
              `Added a ${volumeL.toLocaleString("en-US")} L external oxygen tank to the site compound.`,
            );
            closeOxygenPrompt();
          }}
          onCancel={closeOxygenPrompt}
        />
      ) : null}

      {expanded ? (
        <>
          <FloorSettings
            floor={floor}
            netRoomAreaSqm={netRoomArea}
            landAreaSqm={landAreaSqm}
            footprintAreaSqm={footprintAreaSqm}
            isFootprintConfigured={isFootprintConfigured}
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
          non-room areas. Oxygen tanks under 5,000 L are allowed here; fixed
          5,000 L and bulk tanks are not.
        </p>
      ) : null}

      {floor.kind === "ground" ? (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Portable and fixed 5,000 L oxygen tanks are allowed here. Tanks above
          5,000 L go in the external site compound.
        </p>
      ) : null}

      {floor.kind === "upper" ? (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Oxygen storage rooms are limited to ground and basement floors.
        </p>
      ) : null}

      <FloorNonRoomAreas
        floor={floor}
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
          Remove {incompatibleRooms.length === 1 ? "it" : "them"} or change
          the floor type.
        </p>
      ) : null}

      {rooms.length === 0 ? (
        floor.kind === "parking" ? (
          <EmptyState className="mt-5 p-6 text-sm">
            Parking floor. Set the gross area and parking spaces above. Room
            planning is not used on parking floors.
          </EmptyState>
        ) : floor.kind === "basement" ? (
          <EmptyState className="mt-5 p-6 text-sm">
            Basement floors accept {allowedCategoryText} rooms, plus
            non-room areas. Choose one from the dropdown to start.
          </EmptyState>
        ) : (
          <EmptyState className="mt-5 p-6 text-sm">
            This floor is empty. Choose a room type from the dropdown to start.
          </EmptyState>
        )
      ) : (
        <div className="mt-5 grid gap-4 xl:grid-cols-2">
          {rooms.map((room) => {
            const template = lookups.roomMap.get(room.templateId);
            if (!template) {
              return null;
            }

            return (
              <RoomCard
                key={room.id}
                room={room}
                template={template}
                floorKind={floor.kind}
                catalog={catalog}
                lookups={lookups}
                actions={actions}
                expanded={isRoomExpanded(room.id)}
                onToggleExpanded={() => onToggleRoomExpanded(room.id)}
                onRemove={() => onRemoveRoom(room.id)}
              />
            );
          })}
        </div>
      )}
        </>
      ) : null}
    </section>
  );
}
