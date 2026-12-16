"use client";

import { Badge } from "@/components/badge";
import { roomCategoryLabels } from "@/components/labels";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";
import {
  formatBedClassCount,
  formatBedCount,
  getRoomBedClassId,
  getRoomBedCount,
  getRoomServiceCount,
  isRoomTemplateAllowedOnFloor,
  type PlannerLookups,
} from "@/lib/planner";
import type { Floor, PlacedRoom, PlannerCatalog } from "@/lib/types";

import type { BuildingPlanActions } from "../hooks/use-building-plan";
import { RoomCard } from "./room-card";

type RoomWorkspaceMode = "rooms" | "fitout";

type RoomWorkspaceProps = {
  floor: Floor;
  rooms: PlacedRoom[];
  catalog: PlannerCatalog;
  lookups: PlannerLookups;
  actions: BuildingPlanActions;
  mode: RoomWorkspaceMode;
  selectedRoomId: string | null;
  onSelectRoom: (roomId: string | null) => void;
  onRemoveRoom: (roomId: string) => void;
};

export function RoomWorkspace({
  floor,
  rooms,
  catalog,
  lookups,
  actions,
  mode,
  selectedRoomId,
  onSelectRoom,
  onRemoveRoom,
}: RoomWorkspaceProps) {
  const selectedRoom =
    rooms.find((room) => room.id === selectedRoomId) ?? null;
  const showList = !selectedRoom;

  return (
    <div className="mt-4 grid gap-4 xl:grid-cols-[19rem_minmax(0,1fr)] xl:items-start">
      <div className={cn("space-y-2", !showList && "hidden xl:block")}>
        <div className="flex items-center justify-between gap-2 px-1">
          <h3 className="text-sm font-semibold">
            {mode === "rooms" ? "Rooms" : "Rooms to fit out"}
          </h3>
          <span className="text-xs tabular-nums text-muted-foreground">
            {rooms.length}
          </span>
        </div>

        <ul className="space-y-1.5">
          {rooms.map((room) => {
            const template = lookups.roomMap.get(room.templateId);
            if (!template) {
              return null;
            }

            const bedCount = getRoomBedCount(room, template);
            const bedClassId = getRoomBedClassId(room, template);
            const bedClass = bedClassId
              ? lookups.bedClassMap.get(bedClassId)
              : undefined;
            const assetQuantity = room.assets.reduce(
              (total, asset) => total + asset.quantity,
              0,
            );
            const serviceCount = getRoomServiceCount(room);
            const incompatible = !isRoomTemplateAllowedOnFloor(
              template,
              floor.kind,
              catalog.vertical,
              room.oxygenTankVolumeL,
            );
            const unclassified = bedCount > 0 && !bedClass;
            const selected = room.id === selectedRoomId;

            return (
              <li key={room.id}>
                <button
                  type="button"
                  onClick={() => onSelectRoom(room.id)}
                  aria-current={selected ? "true" : undefined}
                  className={cn(
                    "w-full rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                    selected
                      ? "border-brand/30 bg-brand-soft"
                      : "border-border bg-card hover:bg-muted/60",
                  )}
                >
                  <span className="block truncate text-sm font-semibold">
                    {room.name}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                    {roomCategoryLabels[template.category]}
                  </span>
                  <span className="mt-2 flex flex-wrap gap-1">
                    <Badge variant={unclassified ? "warn" : "neutral"}>
                      {bedCount === 0
                        ? "No beds"
                        : bedClass
                          ? formatBedClassCount(bedCount, bedClass)
                          : formatBedCount(bedCount)}
                    </Badge>
                    {unclassified ? (
                      <Badge variant="warn">No bed class</Badge>
                    ) : null}
                    {mode === "fitout" ? (
                      <>
                        <Badge
                          variant={assetQuantity === 0 ? "warn" : "neutral"}
                        >
                          {assetQuantity}{" "}
                          {assetQuantity === 1 ? "item" : "items"}
                        </Badge>
                        {catalog.vertical === "healthcare" ? (
                          <Badge
                            variant={
                              serviceCount === 0 ? "warn" : "neutral"
                            }
                          >
                            {serviceCount}{" "}
                            {serviceCount === 1 ? "service" : "services"}
                          </Badge>
                        ) : null}
                      </>
                    ) : null}
                    {incompatible ? (
                      <Badge variant="crit">Wrong floor</Badge>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className={cn(showList && "hidden xl:block")}>
        {selectedRoom ? (
          <div className="space-y-3">
            <Button
              variant="ghost"
              size="sm"
              className="xl:hidden"
              onClick={() => onSelectRoom(null)}
            >
              ← Back to rooms
            </Button>
            {(() => {
              const template = lookups.roomMap.get(selectedRoom.templateId);
              if (!template) {
                return null;
              }

              return (
                <RoomCard
                  key={selectedRoom.id}
                  room={selectedRoom}
                  template={template}
                  floorKind={floor.kind}
                  catalog={catalog}
                  lookups={lookups}
                  actions={actions}
                  expanded
                  showToggle={false}
                  section={mode === "rooms" ? "program" : "fitout"}
                  onToggleExpanded={() => undefined}
                  onRemove={() => onRemoveRoom(selectedRoom.id)}
                />
              );
            })()}
          </div>
        ) : (
          <EmptyState className="p-6 text-sm">
            Choose a room from the list to edit its{" "}
            {mode === "rooms"
              ? "area, bed count and bed class"
              : "equipment, services and staffing"}. Only the selected room is
            shown so the page stays focused.
          </EmptyState>
        )}
      </div>
    </div>
  );
}
