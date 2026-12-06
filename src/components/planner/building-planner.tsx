"use client";

import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { createId } from "@/lib/id";
import {
  calculateBillOfMaterials,
  calculateBuildingSummary,
  calculateServiceSchedule,
  calculateServiceSummary,
  calculateSiteSummary,
  createPlannerLookups,
  getRoomServiceCount,
} from "@/lib/planner";
import type {
  BuildingPreset,
  Floor,
  FloorKind,
  PlacedAsset,
  PlacedRoom,
  PlannerCatalog,
} from "@/lib/types";

import { BillOfMaterials } from "./bill-of-materials";
import { FloorCard } from "./floor-card";
import { useBuildingPlan } from "./hooks/use-building-plan";
import { SiteSetup } from "./site/site-setup";
import { PlannerSummary } from "./summary/planner-summary";
import { ServiceSchedule } from "./service-schedule";

type BuildingPlannerProps = {
  catalog: PlannerCatalog;
  /** Browser storage key, separate for each planner vertical. */
  storageKey: string;
  /** Name used for a new or reset building. */
  defaultBuildingName: string;
  /** Vertical-specific preliminary-estimate disclaimer. */
  disclaimer: string;
};

export function BuildingPlanner({
  catalog,
  storageKey,
  defaultBuildingName,
  disclaimer,
}: BuildingPlannerProps) {
  const { building, hydrated, status, actions } = useBuildingPlan({
    storageKey,
    defaultBuildingName,
  });

  const lookups = useMemo(() => createPlannerLookups(catalog), [catalog]);
  const summary = useMemo(
    () => calculateBuildingSummary(building, catalog),
    [building, catalog],
  );
  const billOfMaterials = useMemo(
    () => calculateBillOfMaterials(building, catalog),
    [building, catalog],
  );
  const serviceSummary = useMemo(
    () => calculateServiceSummary(building, catalog),
    [building, catalog],
  );
  const serviceSchedule = useMemo(
    () => calculateServiceSchedule(building, catalog),
    [building, catalog],
  );
  const siteSummary = useMemo(
    () => calculateSiteSummary(building),
    [building],
  );
  const sortedFloors = useMemo(
    () => [...building.floors].sort((a, b) => a.level - b.level),
    [building.floors],
  );

  function loadExample(presetId: string) {
    const preset = catalog.buildingPresets.find(
      (candidate: BuildingPreset) => candidate.id === presetId,
    );
    if (!preset) {
      return;
    }

    if (
      building.rooms.length > 0 &&
      !window.confirm(
        `Replace the current building with ${preset.name}? Your current rooms and items will be lost.`,
      )
    ) {
      return;
    }

    const floors: Floor[] = preset.floors.map((name, index) => ({
      id: createId("floor"),
      name,
      level: index,
      kind: index === 0 ? "ground" : "upper",
      grossAreaSqm: 0,
      nonRoomAreas: [],
    }));

    const templateCounts = new Map<string, number>();
    for (const presetRoom of preset.rooms) {
      templateCounts.set(
        presetRoom.templateId,
        (templateCounts.get(presetRoom.templateId) ?? 0) + 1,
      );
    }

    const seen = new Map<string, number>();
    const rooms: PlacedRoom[] = preset.rooms.flatMap((presetRoom) => {
      const template = lookups.roomMap.get(presetRoom.templateId);
      if (!template) {
        return [];
      }

      const total = templateCounts.get(template.id) ?? 1;
      const index = (seen.get(template.id) ?? 0) + 1;
      seen.set(template.id, index);

      const setup = presetRoom.assets ?? template.recommendedSetup;
      const assets: PlacedAsset[] = setup.map((item) => ({
        id: createId("asset"),
        assetId: item.assetId,
        quantity: item.quantity,
      }));

      return [
        {
          id: createId("room"),
          templateId: template.id,
          name: total > 1 ? `${template.name} ${index}` : template.name,
          floorId:
            floors[presetRoom.floorIndex]?.id ?? floors[0]?.id ?? "",
          areaSqm: template.defaultAreaSqm,
          assets,
          services: [],
          serviceDepartmentCode: template.defaultServiceDepartmentCode,
        },
      ];
    });

    const floorsWithGrossArea = floors.map((floor) => ({
      ...floor,
      grossAreaSqm: rooms
        .filter((room) => room.floorId === floor.id)
        .reduce((total, room) => total + room.areaSqm, 0),
    }));

    actions.replaceBuilding({
      name: preset.name,
      site: building.site,
      floors: floorsWithGrossArea,
      rooms,
    });
    actions.announce(`Loaded ${preset.name}.`);
  }

  function removeRoom(roomId: string) {
    const room = building.rooms.find((candidate) => candidate.id === roomId);
    if (!room) {
      return;
    }

    const assetCount = room.assets.reduce(
      (total, asset) => total + asset.quantity,
      0,
    );
    const serviceCount = getRoomServiceCount(room);
    const itemCount = assetCount + serviceCount;
    if (
      itemCount > 0 &&
      !window.confirm(
        `Remove ${room.name} and its ${itemCount} ${
          itemCount === 1 ? "item" : "items"
        }?`,
      )
    ) {
      return;
    }

    actions.removeRoom(room.id);
  }

  function resetBuilding() {
    if (
      building.rooms.length > 0 &&
      !window.confirm(
        "Reset the building? All rooms, items and the saved browser copy will be cleared.",
      )
    ) {
      return;
    }
    actions.resetBuilding();
  }

  return (
    <div>
      <div className="mt-8 rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <label className="min-w-0 flex-1">
            <span className="text-xs font-medium text-muted-foreground">
              Building name
            </span>
            <input
              value={building.name}
              onChange={(event) =>
                actions.renameBuilding(event.currentTarget.value)
              }
              className="mt-1 w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-2xl font-semibold tracking-tight outline-none transition-colors hover:border-border focus:border-border focus-visible:ring-2 focus-visible:ring-brand"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value=""
              onChange={(event) => {
                const presetId = event.currentTarget.value;
                if (presetId) {
                  loadExample(presetId);
                }
              }}
              placeholder="Load example…"
              options={catalog.buildingPresets.map((preset) => ({
                value: preset.id,
                label: preset.name,
              }))}
              fullWidth={false}
              className="rounded-full py-2 font-semibold"
              aria-label="Load an example building"
            />

            <Button variant="danger" onClick={resetBuilding}>
              Reset
            </Button>
          </div>
        </div>

        <p className="mt-2 text-xs text-muted-foreground">
          {hydrated
            ? "Autosaved to this browser."
            : "Loading any saved building…"}{" "}
          {disclaimer}
        </p>
      </div>

      <SiteSetup
        site={building.site}
        summary={siteSummary}
        onChange={actions.updateSite}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
        <div className="space-y-5">
          {sortedFloors.map((floor) => (
            <FloorCard
              key={floor.id}
              floor={floor}
              rooms={building.rooms.filter(
                (room) => room.floorId === floor.id,
              )}
              catalog={catalog}
              lookups={lookups}
              actions={actions}
              footprintAreaSqm={siteSummary.footprintAreaSqm}
              isFootprintConfigured={siteSummary.isFootprintConfigured}
              onAddRoom={(templateId) => {
                const template = lookups.roomMap.get(templateId);
                if (template) {
                  actions.addRoom(floor.id, template);
                }
              }}
              onRemoveFloor={() => actions.removeFloor(floor.id)}
              onRemoveRoom={removeRoom}
            />
          ))}

          <select
            value=""
            onChange={(event) => {
              const kind = event.currentTarget.value as FloorKind;
              if (kind) {
                actions.addFloor(kind);
              }
            }}
            className="w-full cursor-pointer rounded-2xl border border-dashed border-border bg-card px-5 py-3 text-sm font-semibold text-muted-foreground outline-none transition-colors hover:border-brand hover:text-brand focus-visible:ring-2 focus-visible:ring-brand"
            aria-label="Add a floor"
          >
            <option value="">+ Add floor…</option>
            <option value="basement">Add basement floor</option>
            <option value="parking">Add parking floor</option>
            <option value="upper">Add upper floor</option>
            {!building.floors.some((floor) => floor.level === 0) ? (
              <option value="ground">Add ground floor</option>
            ) : null}
          </select>
        </div>

        <aside className="lg:sticky lg:top-24">
          <PlannerSummary
            summary={summary}
            siteSummary={siteSummary}
            serviceSummary={
              catalog.vertical === "healthcare" ? serviceSummary : undefined
            }
          />
        </aside>
      </div>

      <BillOfMaterials rows={billOfMaterials} />
      {catalog.vertical === "healthcare" ? (
        <ServiceSchedule rows={serviceSchedule} />
      ) : null}

      <p aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  );
}
