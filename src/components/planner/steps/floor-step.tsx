"use client";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { PlannerLookups } from "@/lib/planner";
import type { Floor, PlacedRoom, PlannerCatalog } from "@/lib/types";

import { FloorWorkspace } from "../floor/floor-workspace";
import type { PlannerLocation } from "../hooks/use-active-planner-location";
import type { BuildingPlanActions } from "../hooks/use-building-plan";
import { PlannerLocationCard } from "../planner-location-card";

type FloorStepProps = {
  mode: "rooms" | "fitout";
  floors: Floor[];
  rooms: PlacedRoom[];
  selectedFloor: Floor | null;
  selectedFloorRooms: PlacedRoom[];
  selectedRoomId: string | null;
  catalog: PlannerCatalog;
  lookups: PlannerLookups;
  actions: BuildingPlanActions;
  activeLocation: PlannerLocation | null;
  onNavigateFloor: (floorId: string) => void;
  onNavigateRoom: (room: PlacedRoom) => void;
  onSelectRoom: (roomId: string | null) => void;
  onRemoveRoom: (roomId: string) => void;
  onAddRoom: (
    floor: Floor,
    templateId: string,
    oxygenTankVolumeL?: number,
  ) => void;
  onAddExternalOxygen: (tank: { volumeL: number; areaSqm: number }) => void;
  onOpenLayout: (floorId: string) => void;
  onOpenRooms: (floorId: string) => void;
  onGoToFloors?: () => void;
  canAddRooms?: boolean;
  canRemoveRooms?: boolean;
  canEditRoom?: boolean;
  canEditFitout?: boolean;
  canOpenLayout?: boolean;
  canOpenRoomsStep?: boolean;
};

/** Steps 3 and 4: one selected floor at a time, with a room master-detail. */
export function FloorStep({
  mode,
  floors,
  rooms,
  selectedFloor,
  selectedFloorRooms,
  selectedRoomId,
  catalog,
  lookups,
  actions,
  activeLocation,
  onNavigateFloor,
  onNavigateRoom,
  onSelectRoom,
  onRemoveRoom,
  onAddRoom,
  onAddExternalOxygen,
  onOpenLayout,
  onOpenRooms,
  onGoToFloors,
  canAddRooms = true,
  canRemoveRooms = true,
  canEditRoom = true,
  canEditFitout = true,
  canOpenLayout = true,
  canOpenRoomsStep = true,
}: FloorStepProps) {
  if (floors.length === 0) {
    return (
      <EmptyState className="p-6 text-sm">
        {canAddRooms || canEditRoom || canEditFitout ? (
          <>
            Add a floor first in{" "}
            <span className="font-semibold">Floors &amp; layout</span>.
            {onGoToFloors ? (
              <span className="mt-3 block">
                <Button variant="secondary" size="sm" onClick={onGoToFloors}>
                  Go to Floors &amp; layout
                </Button>
              </span>
            ) : null}
          </>
        ) : (
          "No floors have been added to this plan yet."
        )}
      </EmptyState>
    );
  }

  return (
    <div className="space-y-3">
      <PlannerLocationCard
        floors={floors}
        rooms={rooms}
        activeLocation={activeLocation}
        onNavigateFloor={onNavigateFloor}
        onNavigateRoom={onNavigateRoom}
      />

      {selectedFloor ? (
        <FloorWorkspace
          floor={selectedFloor}
          rooms={selectedFloorRooms}
          catalog={catalog}
          lookups={lookups}
          actions={actions}
          mode={mode}
          selectedRoomId={selectedRoomId}
          onSelectRoom={onSelectRoom}
          onRemoveRoom={onRemoveRoom}
          onAddRoom={(templateId, oxygenTankVolumeL) =>
            onAddRoom(selectedFloor, templateId, oxygenTankVolumeL)
          }
          onAddExternalOxygen={onAddExternalOxygen}
          onOpenLayout={() => onOpenLayout(selectedFloor.id)}
          onOpenRooms={() => onOpenRooms(selectedFloor.id)}
          canAddRooms={canAddRooms}
          canRemoveRooms={canRemoveRooms}
          canEditRoom={canEditRoom}
          canEditFitout={canEditFitout}
          canOpenLayout={canOpenLayout}
          canOpenRoomsStep={canOpenRoomsStep}
        />
      ) : null}
    </div>
  );
}
