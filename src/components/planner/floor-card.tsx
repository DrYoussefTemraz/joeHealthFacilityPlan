"use client";

import { useMemo } from "react";

import { roomCategoryLabels } from "@/components/labels";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { formatArea } from "@/lib/format";
import { getRoomCategoryOrder, type PlannerLookups } from "@/lib/planner";
import type { Floor, PlacedRoom, PlannerCatalog } from "@/lib/types";

import type { BuildingPlanActions } from "./hooks/use-building-plan";
import { RoomCard } from "./room/room-card";

type FloorCardProps = {
  floor: Floor;
  rooms: PlacedRoom[];
  catalog: PlannerCatalog;
  lookups: PlannerLookups;
  actions: BuildingPlanActions;
  onAddRoom: (templateId: string) => void;
  onRemoveFloor: () => void;
  onRemoveRoom: (roomId: string) => void;
};

export function FloorCard({
  floor,
  rooms,
  catalog,
  lookups,
  actions,
  onAddRoom,
  onRemoveFloor,
  onRemoveRoom,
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

  const floorArea = rooms.reduce((total, room) => total + room.areaSqm, 0);
  const floorBeds = rooms.reduce(
    (total, room) =>
      total + (lookups.roomMap.get(room.templateId)?.patientBeds ?? 0),
    0,
  );
  const floorServices = rooms.reduce(
    (total, room) =>
      total +
      (room.services ?? []).reduce(
        (serviceTotal, service) => serviceTotal + service.quantity,
        0,
      ),
    0,
  );

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{floor.name}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {rooms.length} {rooms.length === 1 ? "room" : "rooms"} ·{" "}
            {formatArea(floorArea)} · {floorBeds}{" "}
            {floorBeds === 1 ? "bed" : "beds"}
            {catalog.vertical === "healthcare" ? (
              <>
                {" "}
                · {floorServices}{" "}
                {floorServices === 1 ? "service" : "services"}
              </>
            ) : null}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {rooms.length === 0 ? (
            <Button variant="danger" size="sm" onClick={onRemoveFloor}>
              Remove floor
            </Button>
          ) : null}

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
        </div>
      </div>

      {rooms.length === 0 ? (
        <EmptyState className="mt-5 p-6 text-sm">
          This floor is empty. Choose a room type from the dropdown to start.
        </EmptyState>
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
                onRemove={() => onRemoveRoom(room.id)}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
