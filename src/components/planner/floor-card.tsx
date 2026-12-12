"use client";

import { useMemo, useState } from "react";

import { Badge } from "@/components/badge";
import { floorKindLabels, roomCategoryLabels } from "@/components/labels";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { formatArea } from "@/lib/format";
import {
  getRoomCategoryOrder,
  getRoomServiceCount,
  type PlannerLookups,
} from "@/lib/planner";
import type { Floor, PlacedRoom, PlannerCatalog } from "@/lib/types";

import { FloorNonRoomAreas } from "./floor/floor-non-room-areas";
import { FloorSettings } from "./floor/floor-settings";
import type { BuildingPlanActions } from "./hooks/use-building-plan";
import { RoomCard } from "./room/room-card";

type FloorCardProps = {
  floor: Floor;
  rooms: PlacedRoom[];
  catalog: PlannerCatalog;
  lookups: PlannerLookups;
  actions: BuildingPlanActions;
  footprintAreaSqm: number;
  isFootprintConfigured: boolean;
  onAddRoom: (templateId: string) => void;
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
        .map((category) => ({
          category,
          rooms: catalog.roomTemplates
            .filter((room) => room.category === category)
            .sort((a, b) => a.name.localeCompare(b.name)),
        }))
        .filter((group) => group.rooms.length > 0),
    [catalog.roomTemplates, catalog.vertical],
  );

  const netRoomArea = rooms.reduce(
    (total, room) => total + room.areaSqm,
    0,
  );
  const floorBeds = rooms.reduce(
    (total, room) =>
      total + (lookups.roomMap.get(room.templateId)?.patientBeds ?? 0),
    0,
  );
  const floorServices = rooms.reduce(
    (total, room) => total + getRoomServiceCount(room),
    0,
  );
  const [expanded, setExpanded] = useState(true);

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
            · {floorBeds} {floorBeds === 1 ? "bed" : "beds"}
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
                if (templateId) {
                  onAddRoom(templateId);
                }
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

      {expanded ? (
        <>
          <FloorSettings
            floor={floor}
        netRoomAreaSqm={netRoomArea}
        footprintAreaSqm={footprintAreaSqm}
        isFootprintConfigured={isFootprintConfigured}
        onChange={(patch) => actions.updateFloor(floor.id, patch)}
      />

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

      {rooms.length === 0 ? (
        floor.kind === "parking" ? (
          <EmptyState className="mt-5 p-6 text-sm">
            Parking floor. Set the gross area and parking spaces above. Room
            planning is not used on parking floors.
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
