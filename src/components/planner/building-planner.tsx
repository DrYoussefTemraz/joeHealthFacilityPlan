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
  deriveActionHints,
  getRoomServiceCount,
  summarizeInfectionControl,
} from "@/lib/planner";
import { plannerVerticals } from "@/lib/planner-verticals";
import type {
  BuildingPreset,
  Floor,
  FloorKind,
  PlacedAsset,
  PlacedRoom,
  PlannerCatalog,
} from "@/lib/types";

import { BillOfMaterials } from "./bill-of-materials";
import { ActionPlanSection } from "./action-plan/action-plan-section";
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
  const infectionControlSummary = useMemo(
    () =>
      catalog.vertical === "healthcare"
        ? summarizeInfectionControl(building, catalog)
        : undefined,
    [building, catalog],
  );
  const siteSummary = useMemo(
    () => calculateSiteSummary(building),
    [building],
  );
  const actionHints = useMemo(
    () => deriveActionHints(building, catalog),
    [building, catalog],
  );
  const actionPlanCopy = plannerVerticals[catalog.vertical].actionPlan;
  const sortedFloors = useMemo(
    () => [...building.floors].sort((a, b) => a.level - b.level),
    [building.floors],
  );
  const nextStep = useMemo(() => {
    if (!siteSummary.isConfigured) {
      return { href: "#site-limits", label: "Set site limits" };
    }

    const floorWithUnsetLayout = sortedFloors.find(
      (floor) => floor.grossAreaSqm <= 0,
    );
    if (floorWithUnsetLayout) {
      return {
        href: `#floor-${floorWithUnsetLayout.id}`,
        label: "Set layout area",
      };
    }

    if (building.rooms.length === 0) {
      return { href: "#floors", label: "Add a room" };
    }

    if (building.rooms.some((room) => room.assets.length === 0)) {
      return { href: "#floors", label: "Equip a room" };
    }

    if (
      catalog.vertical === "healthcare" &&
      serviceSummary.serviceCount === 0
    ) {
      return { href: "#floors", label: "Add a service" };
    }

    return { href: "#bill-of-materials", label: "Review plan" };
  }, [
    building.rooms,
    catalog.vertical,
    serviceSummary.serviceCount,
    siteSummary.isConfigured,
    sortedFloors,
  ]);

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

    actions.replaceBuilding({
      name: preset.name,
      site: building.site,
      floors,
      rooms,
      actionFlow: building.actionFlow,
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
        "Reset the building? All rooms, items, the plan of action and the saved browser copy will be cleared.",
      )
    ) {
      return;
    }
    actions.resetBuilding();
  }

  return (
    <div>
      <div className="mt-8 rounded-2xl border border-border bg-card p-5 shadow-sm">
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

      <nav
        id="planner-nav"
        aria-label="Planner sections"
        className="sticky top-0 z-30 -mx-6 mt-6 scroll-mt-28 border-y border-border bg-background/95 px-6 py-2 backdrop-blur"
      >
        <div className="flex items-center gap-1 overflow-x-auto text-xs font-semibold">
          {[
            { href: "#site-limits", label: "Site & limits" },
            { href: "#floors", label: "Floors" },
            { href: "#summary", label: "Summary" },
            { href: "#bill-of-materials", label: "BOM" },
            { href: "#action-plan", label: "Action plan" },
            ...(catalog.vertical === "healthcare"
              ? [{ href: "#service-coverage", label: "Services" }]
              : []),
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-full px-3 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
          <a
            href={nextStep.href}
            className="ml-auto shrink-0 rounded-full bg-brand px-3 py-1.5 text-brand-foreground"
          >
            {nextStep.label} →
          </a>
        </div>
      </nav>

      <div id="site-limits" className="scroll-mt-28">
        <SiteSetup
          site={building.site}
          summary={siteSummary}
          onChange={actions.updateSite}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
        <div id="floors" className="scroll-mt-28 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight">Floors</h2>
            <p className="text-xs text-muted-foreground">
              Jump to a floor or add the next one.
            </p>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {sortedFloors.map((floor) => {
              const roomCount = building.rooms.filter(
                (room) => room.floorId === floor.id,
              ).length;
              return (
                <a
                  key={floor.id}
                  href={`#floor-${floor.id}`}
                  className="min-w-36 shrink-0 rounded-xl border border-border bg-card px-3 py-2 transition-colors hover:border-brand"
                >
                  <span className="block text-xs font-semibold">
                    {floor.name}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">
                    {roomCount} {roomCount === 1 ? "room" : "rooms"}
                    {floor.grossAreaSqm <= 0 ? " · layout unset" : ""}
                  </span>
                </a>
              );
            })}
          </div>

          {sortedFloors.map((floor) => (
            <div
              key={floor.id}
              id={`floor-${floor.id}`}
              className="scroll-mt-28"
            >
              <FloorCard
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
            </div>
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

        <aside id="summary" className="scroll-mt-28 lg:sticky lg:top-28">
          <PlannerSummary
            summary={summary}
            siteSummary={siteSummary}
            serviceSummary={
              catalog.vertical === "healthcare" ? serviceSummary : undefined
            }
            infectionControlSummary={infectionControlSummary}
            infectionControlDisclaimer={
              plannerVerticals[catalog.vertical].infectionControlDisclaimer
            }
          />
        </aside>
      </div>

      <BillOfMaterials rows={billOfMaterials} />
      {catalog.vertical === "healthcare" ? (
        <ServiceSchedule rows={serviceSchedule} />
      ) : null}

      <ActionPlanSection
        flow={building.actionFlow}
        hints={actionHints}
        buildingName={building.name}
        copy={actionPlanCopy}
        disclaimer={disclaimer}
        actions={actions}
      />

      <div className="mt-8 flex justify-end">
        <a
          href="#planner-nav"
          className="rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-brand hover:text-brand"
        >
          Back to top ↑
        </a>
      </div>

      <p aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  );
}
