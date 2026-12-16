"use client";

import { EmptyState } from "@/components/ui/empty-state";
import type { PlannerLookups, SiteSummary } from "@/lib/planner";
import type {
  Floor,
  FloorKind,
  PlacedRoom,
  PlannerCatalog,
} from "@/lib/types";

import { FloorCard } from "../floor-card";
import type { BuildingPlanActions } from "../hooks/use-building-plan";

type FloorsStepProps = {
  floors: Floor[];
  rooms: PlacedRoom[];
  catalog: PlannerCatalog;
  lookups: PlannerLookups;
  actions: BuildingPlanActions;
  siteSummary: SiteSummary;
  expandedFloorId: string | null;
  onToggleFloor: (floorId: string) => void;
  onOpenRooms: (floorId: string) => void;
  onRemoveFloor: (floorId: string) => void;
  onAddFloor: (kind: FloorKind) => void;
};

/** Step 2: one layout card per floor, with the add-floor control at the end. */
export function FloorsStep({
  floors,
  rooms,
  catalog,
  lookups,
  actions,
  siteSummary,
  expandedFloorId,
  onToggleFloor,
  onOpenRooms,
  onRemoveFloor,
  onAddFloor,
}: FloorsStepProps) {
  const hasGroundFloor = floors.some((floor) => floor.level === 0);

  return (
    <div className="space-y-4">
      {floors.length === 0 ? (
        <EmptyState className="p-6 text-sm">
          No floors yet. Add the first floor below, then set its layout area and
          non-room areas.
        </EmptyState>
      ) : (
        floors.map((floor) => (
          <div
            key={floor.id}
            id={`floor-${floor.id}`}
            data-planner-floor={floor.id}
            className="scroll-mt-40"
          >
            <FloorCard
              floor={floor}
              rooms={rooms.filter((room) => room.floorId === floor.id)}
              catalog={catalog}
              lookups={lookups}
              actions={actions}
              landAreaSqm={siteSummary.landAreaSqm}
              footprintAreaSqm={siteSummary.footprintAreaSqm}
              isFootprintConfigured={siteSummary.isFootprintConfigured}
              expanded={expandedFloorId === floor.id}
              onToggleExpanded={() => onToggleFloor(floor.id)}
              onOpenRooms={() => onOpenRooms(floor.id)}
              onRemoveFloor={() => onRemoveFloor(floor.id)}
            />
          </div>
        ))
      )}

      <select
        value=""
        onChange={(event) => {
          const kind = event.currentTarget.value as FloorKind;
          if (kind) {
            onAddFloor(kind);
          }
        }}
        className="w-full cursor-pointer rounded-2xl border border-dashed border-border bg-card px-5 py-3 text-sm font-semibold text-muted-foreground outline-none transition-colors hover:border-brand hover:text-brand focus-visible:ring-2 focus-visible:ring-brand"
        aria-label="Add a floor"
      >
        <option value="">+ Add floor…</option>
        <option value="basement">Add basement floor</option>
        <option value="parking">Add parking floor</option>
        <option value="upper">Add upper floor</option>
        {!hasGroundFloor ? (
          <option value="ground">Add ground floor</option>
        ) : null}
      </select>
    </div>
  );
}
