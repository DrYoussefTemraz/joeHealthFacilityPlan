"use client";

import { useMemo, useState } from "react";

import { Icon } from "@/components/icons";
import { roomCategoryLabels } from "@/components/labels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  isRoomTemplateAllowedOnFloor,
  summarizeDesignRequirements,
  summarizeInfectionControl,
  summarizeStaffing,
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
import { useActivePlannerLocation } from "./hooks/use-active-planner-location";
import { useBuildingPlan } from "./hooks/use-building-plan";
import { PlannerLocationCard } from "./planner-location-card";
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
  const [collapsedRoomIds, setCollapsedRoomIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [roomQuery, setRoomQuery] = useState("");
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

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
  const staffingSummary = useMemo(
    () => summarizeStaffing(building, catalog),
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
  const designRequirementSummary = useMemo(
    () =>
      catalog.vertical === "healthcare"
        ? summarizeDesignRequirements(building, catalog)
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
  const { activeLocation, activateLocation } = useActivePlannerLocation(
    building.floors,
    building.rooms,
  );
  const matchingRooms = useMemo(() => {
    const query = roomQuery.trim().toLowerCase();
    if (!query) {
      return [];
    }

    const floorNames = new Map(
      sortedFloors.map((floor) => [floor.id, floor.name]),
    );

    return building.rooms.flatMap((room) => {
      const template = lookups.roomMap.get(room.templateId);
      if (!template) {
        return [];
      }

      const floorName = floorNames.get(room.floorId) ?? "Unassigned floor";
      const searchText =
        `${room.name} ${template.name} ${roomCategoryLabels[template.category]} ${floorName}`.toLowerCase();

      return searchText.includes(query)
        ? [{ room, template, floorName }]
        : [];
    });
  }, [building.rooms, lookups.roomMap, roomQuery, sortedFloors]);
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
      staffing: { includedDepartmentIds: [], lineStaffCounts: {} },
      actionFlow: building.actionFlow,
    });
    setCollapsedRoomIds(new Set());
    actions.announce(`Loaded ${preset.name}.`);
  }

  function expandRoom(roomId: string) {
    setCollapsedRoomIds((current) => {
      if (!current.has(roomId)) {
        return current;
      }
      const next = new Set(current);
      next.delete(roomId);
      return next;
    });
  }

  function scrollToPlannerTarget(id: string) {
    const element = document.getElementById(id);
    if (!element) {
      return;
    }
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    element.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  function navigateToFloor(floorId: string) {
    activateLocation({ floorId, roomId: null });
    window.requestAnimationFrame(() =>
      scrollToPlannerTarget(`floor-${floorId}`),
    );
  }

  function navigateToRoom(room: PlacedRoom) {
    expandRoom(room.id);
    activateLocation({ floorId: room.floorId, roomId: room.id });
    window.requestAnimationFrame(() =>
      scrollToPlannerTarget(`room-${room.id}`),
    );
  }

  function toggleRoomExpanded(roomId: string) {
    setCollapsedRoomIds((current) => {
      const next = new Set(current);
      if (next.has(roomId)) {
        next.delete(roomId);
      } else {
        next.add(roomId);
      }
      return next;
    });
  }

  function expandAllRooms() {
    setCollapsedRoomIds(new Set());
  }

  function collapseAllRooms() {
    setCollapsedRoomIds(new Set(building.rooms.map((room) => room.id)));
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
    setCollapsedRoomIds((current) => {
      const next = new Set(current);
      next.delete(room.id);
      return next;
    });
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
    setCollapsedRoomIds(new Set());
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

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand/20 bg-brand-soft p-4 sm:p-5">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold">Start here</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Load an example above, or set site limits, add a floor and add a
            room. Changes save to this browser automatically.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <a
            href="#site-limits"
            className="rounded-full border border-border bg-background px-3 py-2 transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Set site limits
          </a>
          <a
            href="#floors"
            className="rounded-full border border-border bg-background px-3 py-2 transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Add a floor
          </a>
          <a
            href="#action-plan"
            className="rounded-full bg-brand px-3 py-2 text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-brand-soft"
          >
            Plan next steps
          </a>
        </div>
      </div>

      <nav
        id="planner-nav"
        aria-label="Planner sections"
        className="sticky top-[var(--site-header-height)] z-30 -mx-6 mt-6 scroll-mt-32 border-y border-border bg-background/95 px-6 py-2 backdrop-blur"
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
              onClick={() => {
                if (item.href === "#summary") {
                  setMobileSummaryOpen(true);
                }
              }}
              className="shrink-0 rounded-full px-3 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              {item.label}
            </a>
          ))}
          <a
            href={nextStep.href}
            className="ml-auto shrink-0 rounded-full bg-brand px-3 py-1.5 text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {nextStep.label} →
          </a>
        </div>
      </nav>

      <div id="site-limits" className="scroll-mt-32">
        <SiteSetup
          site={building.site}
          summary={siteSummary}
          catalog={catalog}
          onChange={actions.updateSite}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
        <div id="floors" className="scroll-mt-32 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Floors</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                New rooms start expanded. Collapse individual rooms or the whole
                building.
              </p>
            </div>
            <div
              role="group"
              aria-label="Room display"
              className="flex flex-wrap gap-2"
            >
              <Button
                variant="ghost"
                size="sm"
                onClick={expandAllRooms}
                disabled={building.rooms.length === 0}
              >
                Expand all
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={collapseAllRooms}
                disabled={building.rooms.length === 0}
              >
                Collapse all
              </Button>
            </div>
          </div>

          <PlannerLocationCard
            floors={building.floors}
            rooms={building.rooms}
            activeLocation={activeLocation}
            onNavigateFloor={navigateToFloor}
            onNavigateRoom={navigateToRoom}
          />

          <div className="rounded-2xl border border-border bg-card p-3">
            <label className="block">
              <span className="sr-only">Find a room</span>
              <div className="relative">
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  type="search"
                  value={roomQuery}
                  onChange={(event) => setRoomQuery(event.target.value)}
                  placeholder="Find a room by name, type or floor"
                  className="pl-9"
                />
              </div>
            </label>
            {roomQuery.trim() ? (
              <div className="mt-3 border-t border-border pt-3">
                <p
                  aria-live="polite"
                  className="text-xs text-muted-foreground"
                >
                  {matchingRooms.length}{" "}
                  {matchingRooms.length === 1 ? "room matches" : "rooms match"}
                </p>
                {matchingRooms.length > 0 ? (
                  <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                    {matchingRooms.map(({ room, template, floorName }) => (
                      <li key={room.id}>
                        <a
                          href={`#room-${room.id}`}
                          onClick={() => expandRoom(room.id)}
                          className="block rounded-lg px-2 py-1.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                        >
                          <span className="block text-xs font-medium">
                            {room.name}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-muted-foreground">
                            {floorName} ·{" "}
                            {roomCategoryLabels[template.category]}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">
                    No room matches that search.
                  </p>
                )}
              </div>
            ) : null}
          </div>

          {sortedFloors.map((floor) => (
            <div
              key={floor.id}
              id={`floor-${floor.id}`}
              data-planner-floor={floor.id}
              className="scroll-mt-64"
            >
              <FloorCard
                floor={floor}
                rooms={building.rooms.filter(
                  (room) => room.floorId === floor.id,
                )}
                catalog={catalog}
                lookups={lookups}
                actions={actions}
                landAreaSqm={siteSummary.landAreaSqm}
                footprintAreaSqm={siteSummary.footprintAreaSqm}
                isFootprintConfigured={siteSummary.isFootprintConfigured}
                onAddRoom={(templateId, oxygenTankVolumeL) => {
                  const template = lookups.roomMap.get(templateId);
                  if (!template) {
                    return;
                  }
                  if (
                    !isRoomTemplateAllowedOnFloor(
                      template,
                      floor.kind,
                      catalog.vertical,
                      oxygenTankVolumeL,
                    )
                  ) {
                    actions.announce(
                      `${template.name} is not allowed on ${floor.name} with the selected oxygen tank volume. Choose a permitted floor or change the volume.`,
                    );
                    return;
                  }

                  const roomId = actions.addRoom(floor.id, template, {
                    oxygenTankVolumeL,
                  });
                  if (roomId) {
                    expandRoom(roomId);
                    activateLocation({ floorId: floor.id, roomId });
                  }
                }}
                onRemoveFloor={() => actions.removeFloor(floor.id)}
                onRemoveRoom={removeRoom}
                isRoomExpanded={(roomId) => !collapsedRoomIds.has(roomId)}
                onToggleRoomExpanded={toggleRoomExpanded}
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

        <aside id="summary" className="scroll-mt-32 lg:sticky lg:top-28">
          <div className="rounded-2xl border border-border bg-card p-3 lg:border-0 lg:bg-transparent lg:p-0">
            <button
              type="button"
              aria-expanded={mobileSummaryOpen}
              aria-controls="summary-content"
              onClick={() => setMobileSummaryOpen((open) => !open)}
              className="flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:hidden"
            >
              <span>
                Plan summary
                <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                  {catalog.vertical === "healthcare"
                    ? "Capacity, costs, services, HR, design, IPC and glossary"
                    : "Capacity, costs, HR and glossary"}
                </span>
              </span>
              <Icon
                name="chevron-down"
                className={`size-4 text-muted-foreground transition-transform ${
                  mobileSummaryOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            <div
              id="summary-content"
              className={`${mobileSummaryOpen ? "mt-3" : "hidden"} lg:mt-0 lg:block`}
            >
              <PlannerSummary
                summary={summary}
                vertical={catalog.vertical}
                siteSummary={siteSummary}
                serviceSummary={
                  catalog.vertical === "healthcare" ? serviceSummary : undefined
                }
                staffing={{
                  summary: staffingSummary,
                  onIncludeDepartment: actions.includeStaffingDepartment,
                  onRemoveDepartment: actions.removeStaffingDepartment,
                  onSetLineCount: actions.setStaffingLineCount,
                  onResetLine: actions.resetStaffingLine,
                  onResetDepartment: actions.resetStaffingDepartment,
                  onResetAll: actions.resetStaffing,
                }}
                infectionControlSummary={infectionControlSummary}
                infectionControlDisclaimer={
                  plannerVerticals[catalog.vertical].infectionControlDisclaimer
                }
                designRequirementSummary={designRequirementSummary}
                designRequirementDisclaimer={
                  plannerVerticals[catalog.vertical]
                    .designRequirementDisclaimer
                }
              />
            </div>
          </div>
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
          className="rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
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
