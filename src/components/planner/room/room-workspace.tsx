"use client";

import { Badge } from "@/components/badge";
import { Icon } from "@/components/icons";
import {
  egyCodeMatchTypeLabels,
  egyCodeMatchTypeVariants,
  roomCategoryLabels,
} from "@/components/labels";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";
import {
  formatBedClassCount,
  formatBedCount,
  getRoomBedClassId,
  getRoomBedCount,
  getRoomServiceCount,
  getRoomStudentSeats,
  getVerticalFeatures,
  isRoomTemplateAllowedOnFloor,
  resolveRoomEgyCodeSpec,
  type PlannerLookups,
} from "@/lib/planner";
import type { Floor, PlacedRoom, PlannerCatalog } from "@/lib/types";

import type { BuildingPlanActions } from "../hooks/use-building-plan";
import { roomCategoryIcons } from "../planner-icons";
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
  canRemoveRoom?: boolean;
  canEditRoom?: boolean;
  canEditFitout?: boolean;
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
  canRemoveRoom = true,
  canEditRoom = true,
  canEditFitout = true,
}: RoomWorkspaceProps) {
  const selectedRoom =
    rooms.find((room) => room.id === selectedRoomId) ?? null;
  const showList = !selectedRoom;
  const features = getVerticalFeatures(catalog.vertical);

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
            const studentSeats = getRoomStudentSeats(room, template);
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
            const unclassified =
              features.beds && bedCount > 0 && !bedClass;
            const egyCodeSpec =
              catalog.vertical === "healthcare"
                ? resolveRoomEgyCodeSpec(catalog, template)
                : undefined;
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
                  <span className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-lg",
                        selected
                          ? "bg-brand text-brand-foreground"
                          : "bg-brand-soft text-brand",
                      )}
                    >
                      <Icon
                        name={roomCategoryIcons[template.category]}
                        className="size-4"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {room.name}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                        {roomCategoryLabels[template.category]}
                      </span>
                    </span>
                  </span>
                  <span className="mt-2 flex flex-wrap gap-1 pl-[2.625rem]">
                    {features.studentSeats ? (
                      <Badge variant={studentSeats === 0 ? "neutral" : "brand"}>
                        {studentSeats === 0
                          ? "No seats"
                          : `${studentSeats} ${
                              studentSeats === 1 ? "seat" : "seats"
                            }`}
                      </Badge>
                    ) : (
                      <Badge variant={unclassified ? "warn" : "neutral"}>
                        {bedCount === 0
                          ? "No beds"
                          : bedClass
                            ? formatBedClassCount(bedCount, bedClass)
                            : formatBedCount(bedCount)}
                      </Badge>
                    )}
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
                    {egyCodeSpec ? (
                      <Badge
                        variant={egyCodeMatchTypeVariants[egyCodeSpec.matchType]}
                      >
                        {`GAHAR: ${egyCodeMatchTypeLabels[egyCodeSpec.matchType]}`}
                      </Badge>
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
                  readOnly={mode === "rooms" ? !canEditRoom : !canEditFitout}
                  canRemove={canRemoveRoom}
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
              ? features.studentSeats
                ? "area, student seats, bathroom and accessibility"
                : "area, bed count and bed class"
              : catalog.vertical === "healthcare"
                ? "equipment, services, design requirements and infection control"
                : "equipment and utilities"}. Staffing is managed in Staffing
            &amp; HR. Only the selected room is shown so the page stays focused.
          </EmptyState>
        )}
      </div>
    </div>
  );
}
