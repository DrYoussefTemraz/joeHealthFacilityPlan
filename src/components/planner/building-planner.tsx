"use client";

import { useMemo } from "react";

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
  PlacedAsset,
  PlacedRoom,
  PlannerCatalog,
} from "@/lib/types";

import { ActionPlanSection } from "./action-plan/action-plan-section";
import { BillOfMaterials } from "./bill-of-materials";
import { useActivePlannerLocation } from "./hooks/use-active-planner-location";
import { useBuildingPlan } from "./hooks/use-building-plan";
import {
  usePlannerProgress,
  type PlannerNextTask,
} from "./hooks/use-planner-progress";
import { usePlannerStepNavigation } from "./hooks/use-planner-step-navigation";
import { PlannerProjectHeader } from "./planner-project-header";
import { PlannerPulse } from "./planner-pulse";
import { PlannerStepFooter } from "./planner-step-footer";
import { PlannerStepIntro } from "./planner-step-intro";
import { PlannerStepNav } from "./planner-step-nav";
import { PLANNER_STEPS, getPlannerStepIndex } from "./planner-steps";
import { ReviewStep } from "./review-step";
import { ServiceSchedule } from "./service-schedule";
import { FloorStep } from "./steps/floor-step";
import { FloorsStep } from "./steps/floors-step";
import { SiteStep } from "./steps/site-step";
import { PlannerSummary } from "./summary/planner-summary";
import { PlannerSummaryDrawer } from "./summary/planner-summary-drawer";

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
  const { statuses, totalRemainingCount, nextTask } = usePlannerProgress({
    building,
    catalog,
    lookups,
    siteSummary,
    sortedFloors,
  });

  const {
    activeStep,
    goToStep,
    activateStep,
    summaryOpen,
    openSummary,
    closeSummary,
    selectedFloor,
    selectedFloorRooms,
    selectedRoomId: effectiveSelectedRoomId,
    expandedFloorId: effectiveExpandedFloorId,
    toggleFloor,
    focusFloor,
    revealRoom,
    forgetRoom,
    selectRoom,
    navigateToFloor,
    navigateToRoom,
    openRoomsForFloor,
    openLayoutForFloor,
    resetSelection,
  } = usePlannerStepNavigation({
    building,
    hydrated,
    sortedFloors,
    activateLocation,
  });

  const activeIndex = getPlannerStepIndex(activeStep);
  const activeStepDefinition =
    PLANNER_STEPS[activeIndex] ?? PLANNER_STEPS[0];
  const previousStep =
    activeIndex > 0 ? PLANNER_STEPS[activeIndex - 1] : null;
  const nextStep =
    activeIndex >= 0 && activeIndex < PLANNER_STEPS.length - 1
      ? PLANNER_STEPS[activeIndex + 1]
      : null;

  function continuePlan() {
    const task: PlannerNextTask = nextTask;

    if (task.step === "site") {
      goToStep("site");
      return;
    }

    if (task.step === "floors") {
      activateStep("floors");
      if (task.floor) {
        focusFloor(task.floor.id);
      }
      return;
    }

    if (task.step === "rooms" || task.step === "fitout") {
      activateStep(task.step);
      if (task.room) {
        selectRoom(task.room.id);
      }
      return;
    }

    activateStep("review", "summary");
  }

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
    resetSelection();
    activateStep("floors");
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
    forgetRoom(room.id);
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
    resetSelection();
    activateStep("site");
  }

  function addRoomToFloor(
    floor: Floor,
    templateId: string,
    oxygenTankVolumeL?: number,
  ) {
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
      revealRoom(floor.id, roomId);
    }
  }

  const summaryProps = {
    summary,
    vertical: catalog.vertical,
    siteSummary,
    serviceSummary:
      catalog.vertical === "healthcare" ? serviceSummary : undefined,
    staffing: {
      summary: staffingSummary,
      onIncludeDepartment: actions.includeStaffingDepartment,
      onRemoveDepartment: actions.removeStaffingDepartment,
      onSetLineCount: actions.setStaffingLineCount,
      onResetLine: actions.resetStaffingLine,
      onResetDepartment: actions.resetStaffingDepartment,
      onResetAll: actions.resetStaffing,
    },
    infectionControlSummary,
    infectionControlDisclaimer:
      plannerVerticals[catalog.vertical].infectionControlDisclaimer,
    designRequirementSummary,
    designRequirementDisclaimer:
      plannerVerticals[catalog.vertical].designRequirementDisclaimer,
  };
  const summaryPanel = <PlannerSummary {...summaryProps} />;
  const drawerSummaryPanel = (
    <PlannerSummary {...summaryProps} idPrefix="drawer-summary" />
  );

  return (
    <div>
      <PlannerProjectHeader
        name={building.name}
        hydrated={hydrated}
        disclaimer={disclaimer}
        presets={catalog.buildingPresets}
        onRename={actions.renameBuilding}
        onLoadExample={loadExample}
        onReset={resetBuilding}
      />

      <PlannerPulse
        summary={summary}
        siteSummary={siteSummary}
        vertical={catalog.vertical}
        remainingCount={totalRemainingCount}
        onOpenSummary={openSummary}
        onContinue={continuePlan}
      />

      <div
        id="planner-workspace"
        className="mt-4 grid scroll-mt-24 gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start"
      >
        <PlannerStepNav
          activeStep={activeStep}
          statuses={statuses}
          onSelect={goToStep}
        />

        <div id="planner-step-content" className="min-w-0 scroll-mt-24">
          <PlannerStepIntro
            step={activeStepDefinition}
            status={statuses[activeStepDefinition.id]}
          />

          <div className="mt-4">
            {activeStep === "site" ? (
              <SiteStep
                site={building.site}
                summary={siteSummary}
                catalog={catalog}
                onChange={actions.updateSite}
              />
            ) : null}

            {activeStep === "floors" ? (
              <FloorsStep
                floors={sortedFloors}
                rooms={building.rooms}
                catalog={catalog}
                lookups={lookups}
                actions={actions}
                siteSummary={siteSummary}
                expandedFloorId={effectiveExpandedFloorId}
                onToggleFloor={toggleFloor}
                onOpenRooms={openRoomsForFloor}
                onRemoveFloor={actions.removeFloor}
                onAddFloor={actions.addFloor}
              />
            ) : null}

            {activeStep === "rooms" || activeStep === "fitout" ? (
              <FloorStep
                mode={activeStep === "rooms" ? "rooms" : "fitout"}
                floors={building.floors}
                rooms={building.rooms}
                selectedFloor={selectedFloor}
                selectedFloorRooms={selectedFloorRooms}
                selectedRoomId={effectiveSelectedRoomId}
                catalog={catalog}
                lookups={lookups}
                actions={actions}
                activeLocation={activeLocation}
                onNavigateFloor={navigateToFloor}
                onNavigateRoom={navigateToRoom}
                onSelectRoom={selectRoom}
                onRemoveRoom={removeRoom}
                onAddRoom={addRoomToFloor}
                onAddExternalOxygen={(tank) =>
                  actions.updateSite({ externalOxygenTank: tank })
                }
                onOpenLayout={openLayoutForFloor}
                onOpenRooms={openRoomsForFloor}
                onGoToFloors={() => goToStep("floors")}
              />
            ) : null}

            {activeStep === "review" ? (
              <ReviewStep
                summaryPanel={summaryPanel}
                billOfMaterialsPanel={
                  <BillOfMaterials rows={billOfMaterials} />
                }
                serviceSchedulePanel={
                  catalog.vertical === "healthcare" ? (
                    <ServiceSchedule rows={serviceSchedule} />
                  ) : undefined
                }
                actionPlanPanel={
                  <ActionPlanSection
                    flow={building.actionFlow}
                    hints={actionHints}
                    buildingName={building.name}
                    copy={actionPlanCopy}
                    disclaimer={disclaimer}
                    actions={actions}
                  />
                }
              />
            ) : null}
          </div>

          <PlannerStepFooter
            activeIndex={activeIndex}
            activeStep={activeStepDefinition}
            previousStep={previousStep}
            nextStep={nextStep}
            totalRemainingCount={totalRemainingCount}
            onGoToStep={goToStep}
            onOpenSummary={openSummary}
          />

          <p aria-live="polite" className="sr-only">
            {status}
          </p>
        </div>
      </div>

      <PlannerSummaryDrawer open={summaryOpen} onClose={closeSummary}>
        {drawerSummaryPanel}
      </PlannerSummaryDrawer>
    </div>
  );
}
