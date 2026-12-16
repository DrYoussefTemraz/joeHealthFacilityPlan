"use client";

import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { Floor, PlacedRoom } from "@/lib/types";

import type { PlannerLocation } from "./hooks/use-active-planner-location";

type PlannerLocationCardProps = {
  floors: Floor[];
  rooms: PlacedRoom[];
  activeLocation: PlannerLocation | null;
  onNavigateFloor: (floorId: string) => void;
  onNavigateRoom: (room: PlacedRoom) => void;
};

/**
 * Sticky "you are here" control for the room and fit-out steps. It makes the
 * selected floor and room navigable, and scroll-margin on the room targets
 * keeps the selected card below this bar.
 */
export function PlannerLocationCard({
  floors,
  rooms,
  activeLocation,
  onNavigateFloor,
  onNavigateRoom,
}: PlannerLocationCardProps) {
  const sortedFloors = useMemo(
    () => [...floors].sort((a, b) => a.level - b.level),
    [floors],
  );
  const activeFloor = useMemo(
    () =>
      sortedFloors.find((floor) => floor.id === activeLocation?.floorId) ??
      sortedFloors[0],
    [activeLocation?.floorId, sortedFloors],
  );
  const floorRooms = useMemo(
    () =>
      activeFloor
        ? rooms.filter((room) => room.floorId === activeFloor.id)
        : [],
    [activeFloor, rooms],
  );
  const activeRoom = useMemo(
    () => floorRooms.find((room) => room.id === activeLocation?.roomId),
    [activeLocation?.roomId, floorRooms],
  );
  const activeIndex = activeFloor
    ? sortedFloors.findIndex((floor) => floor.id === activeFloor.id)
    : -1;
  const previousFloor = activeIndex > 0 ? sortedFloors[activeIndex - 1] : null;
  const nextFloor =
    activeIndex >= 0 && activeIndex < sortedFloors.length - 1
      ? sortedFloors[activeIndex + 1]
      : null;

  const floorOptions = sortedFloors.map((floor) => {
    const roomCount = rooms.filter((room) => room.floorId === floor.id).length;
    return {
      value: floor.id,
      label: `${floor.name} (${roomCount} ${
        roomCount === 1 ? "room" : "rooms"
      })`,
    };
  });

  return (
    <section
      id="planner-location-card"
      aria-label="Current planner location"
      className="sticky top-[calc(var(--site-header-height)_+_4.5rem)] z-20 rounded-2xl border border-border bg-card/95 p-3 shadow-sm backdrop-blur lg:top-[calc(var(--site-header-height)_+_1rem)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            You are here
          </p>
          <p
            aria-live="polite"
            className="truncate text-sm font-semibold tracking-tight"
          >
            {activeFloor ? (
              <>
                {activeFloor.name}
                {activeRoom ? (
                  <span className="text-muted-foreground">
                    {" "}
                    › {activeRoom.name}
                  </span>
                ) : null}
              </>
            ) : (
              "No floors yet"
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            aria-label="Previous floor"
            disabled={!previousFloor}
            onClick={() => {
              if (previousFloor) {
                onNavigateFloor(previousFloor.id);
              }
            }}
          >
            ←
          </Button>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Next floor"
            disabled={!nextFloor}
            onClick={() => {
              if (nextFloor) {
                onNavigateFloor(nextFloor.id);
              }
            }}
          >
            →
          </Button>
          <a
            href="#floors"
            aria-label="Back to the top of this step"
            className="rounded-full px-2 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Top
          </a>
        </div>
      </div>

      {activeFloor ? (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="block min-w-0">
            <span className="text-[11px] font-medium text-muted-foreground">
              Floor
            </span>
            <Select
              value={activeFloor.id}
              onChange={(event) => onNavigateFloor(event.currentTarget.value)}
              options={floorOptions}
              className="mt-1 py-1.5 text-xs"
              aria-label="Jump to floor"
            />
          </label>
          <label className="block min-w-0">
            <span className="text-[11px] font-medium text-muted-foreground">
              Room
            </span>
            <Select
              value={activeRoom?.id ?? ""}
              onChange={(event) => {
                const room = floorRooms.find(
                  (candidate) => candidate.id === event.currentTarget.value,
                );
                if (room) {
                  onNavigateRoom(room);
                }
              }}
              options={floorRooms.map((room) => ({
                value: room.id,
                label: room.name,
              }))}
              placeholder={
                floorRooms.length === 0
                  ? "No rooms on this floor"
                  : "Choose a room…"
              }
              disabled={floorRooms.length === 0}
              className="mt-1 py-1.5 text-xs"
              aria-label="Jump to room"
            />
          </label>
        </div>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">
          Add a floor from the control at the bottom of this section.
        </p>
      )}
    </section>
  );
}
