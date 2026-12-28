"use client";

import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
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
  getSelectedProgramIds,
  isRoomTemplateAllowedOnFloor,
  summarizeAccessibility,
  summarizeDesignRequirements,
  summarizeEgyCode,
  summarizeInfectionControl,
  summarizeStaffing,
  summarizeUniversityCoverage,
} from "@/lib/planner";
import {
  allPlannerCapabilities,
  type PlannerCapabilities,
} from "@/lib/auth/permissions";
import type { PlannerLocalReason } from "@/lib/auth/roles";
import { plannerVerticals } from "@/lib/planner-verticals";
import type {
  BuildingPlan,
  BuildingPreset,
  Floor,
  PlacedAsset,
  PlacedRoom,
  PlannerCatalog,
  SavedPlannerPlan,
} from "@/lib/types";

import { ActionPlanSection } from "./action-plan/action-plan-section";
import { BillOfMaterials } from "./bill-of-materials";
import { useActivePlannerLocation } from "./hooks/use-active-planner-location";
import { useBuildingPlan } from "./hooks/use-building-plan";
import { usePlanPersistence } from "./hooks/use-plan-persistence";
import {
  usePlannerProgress,
  type PlannerNextTask,
} from "./hooks/use-planner-progress";
import { usePlannerStepNavigation } from "./hooks/use-planner-step-navigation";
import { PlannerProjectHeader } from "./planner-project-header";
import { PlannerPulse } from "./planner-pulse";
import { PlannerSaveBar } from "./planner-save-bar";
import { PlannerStepFooter } from "./planner-step-footer";
import { PlannerStepIntro } from "./planner-step-intro";
import { PlannerStepNav } from "./planner-step-nav";
import { getPlannerSteps, type PlannerStepId } from "./planner-steps";
import { ReviewStep } from "./review-step";
import { ServiceSchedule } from "./service-schedule";
import {
  clearStoredBuilding,
  readStoredBuilding,
} from "./state/building-storage";
import { FloorStep } from "./steps/floor-step";
import { FloorsStep } from "./steps/floors-step";
import { SiteStep } from "./steps/site-step";
import { StaffingStep } from "./steps/staffing-step";
import { PlannerSummary } from "./summary/planner-summary";
import { PlannerSummaryDrawer } from "./summary/planner-summary-drawer";

type BuildingPlannerProps = {
  catalog: PlannerCatalog;
  /** Legacy localStorage key used only for one-time draft import. */
  storageKey: string;
  /** Name used for a new or reset building. */
  defaultBuildingName: string;
  /** Vertical-specific preliminary-estimate disclaimer. */
  disclaimer: string;
  /** Shared editor mode; admin mode saves through the admin action. */
  mode?: "planner" | "admin";
  /** Database-saved plan loaded by the server for this browser (or admin). */
  initialPlan?: SavedPlannerPlan | null;
  /** Step supplied by a section URL such as `/planner/hospitals/staffing`. */
  initialStep?: PlannerStepId;
  /** Guest, pending or unapproved accounts explore and autosave locally only. */
  localOnly?: boolean;
  /** Copy variant explaining why the planner is local-only. */
  localReason?: PlannerLocalReason;
  /** Effective per-vertical capabilities; omitted allows full editing. */
  capabilities?: PlannerCapabilities;
  /** Whether the account may use the PDF endpoint for saved plans. */
  canExportPdf?: boolean;
};

export function BuildingPlanner({
  catalog,
  storageKey,
  defaultBuildingName,
  disclaimer,
  mode = "planner",
  initialPlan = null,
  initialStep,
  localOnly = false,
  localReason,
  capabilities,
  canExportPdf = true,
}: BuildingPlannerProps) {
  const caps = capabilities ?? allPlannerCapabilities();
  const canRename =
    caps.edit.site ||
    caps.edit.floors ||
    caps.edit.rooms ||
    caps.edit.roomsAdd ||
    caps.edit.roomsRemove ||
    caps.edit.staffing ||
    caps.edit.fitout ||
    caps.actionPlanEdit;
  // View-only means the account cannot edit anything in the plan. An account
  // with edit capabilities but no save action can still work locally in this
  // browser, while database saving is disabled.
  const readOnlyPlan = !canRename;
  const canSavePlan = caps.actions.save && !readOnlyPlan;
  const effectiveLocalOnly = localOnly || !canSavePlan;
  const effectiveLocalReason: PlannerLocalReason | undefined =
    localReason ??
    (readOnlyPlan ? "readonly" : !caps.actions.save ? "nosave" : undefined);
  const { building, hydrated, status, actions } = useBuildingPlan({
    defaultBuildingName,
    initialBuilding: initialPlan?.building ?? null,
  });
  const persistence = usePlanPersistence({
    mode,
    vertical: catalog.vertical,
    initialPlan,
    building,
    hydrated,
    applyBuilding: actions.replaceBuilding,
    localOnly: effectiveLocalOnly,
    readOnly: readOnlyPlan,
    storageKey,
  });
  const [legacyDraft, setLegacyDraft] = useState<BuildingPlan | null>(null);
  const [legacyBusy, setLegacyBusy] = useState(false);

  useEffect(() => {
    if (mode !== "planner" || initialPlan || effectiveLocalOnly || readOnlyPlan) {
      return;
    }

    const stored = readStoredBuilding(storageKey);
    if (!stored) {
      return;
    }

    const timer = window.setTimeout(() => setLegacyDraft(stored), 0);
    return () => window.clearTimeout(timer);
  }, [effectiveLocalOnly, initialPlan, mode, readOnlyPlan, storageKey]);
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
  const egyCodeSummary = useMemo(
    () =>
      catalog.vertical === "healthcare"
        ? summarizeEgyCode(building, catalog)
        : undefined,
    [building, catalog],
  );
  const siteSummary = useMemo(
    () => calculateSiteSummary(building),
    [building],
  );
  const accessibilitySummary = useMemo(
    () => summarizeAccessibility(building, catalog),
    [building, catalog],
  );
  const universityCoverage = useMemo(
    () =>
      catalog.vertical === "universities"
        ? summarizeUniversityCoverage(building, catalog)
        : undefined,
    [building, catalog],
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
    staffingSummary,
    siteSummary,
    sortedFloors,
  });

  const allSteps = getPlannerSteps(catalog.vertical);
  const allowedSteps = allSteps.filter((step) => caps.steps[step.id]);
  const allowedStepIds = allowedSteps.map((step) => step.id);
  const firstAllowedStep = allowedStepIds[0] ?? "site";
  const canOpenSummary = Object.values(caps.summary).some(Boolean);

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
    vertical: catalog.vertical,
    initialStep,
    allowedSteps: allowedStepIds,
    syncUrl: mode === "planner",
    building,
    hydrated,
    sortedFloors,
    activateLocation,
  });

  const effectiveActiveStep = caps.steps[activeStep]
    ? activeStep
    : firstAllowedStep;
  const activeIndex = allowedStepIds.indexOf(effectiveActiveStep);
  const steps = allowedSteps;
  const activeStepDefinition =
    allowedSteps[activeIndex] ?? allowedSteps[0] ?? allSteps[0];
  const previousStep = activeIndex > 0 ? allowedSteps[activeIndex - 1] : null;
  const nextStep =
    activeIndex >= 0 && activeIndex < allowedSteps.length - 1
      ? allowedSteps[activeIndex + 1]
      : null;
  const stepReadOnly: Record<PlannerStepId, boolean> = {
    site: !caps.edit.site,
    floors: !caps.edit.floors,
    rooms:
      !caps.edit.rooms && !caps.edit.roomsAdd && !caps.edit.roomsRemove,
    staffing: !caps.edit.staffing,
    fitout: !caps.edit.fitout,
    review: !caps.actionPlanEdit,
  };

  function continuePlan() {
    const task: PlannerNextTask = nextTask;
    if (!allowedStepIds.includes(task.step)) {
      const fallbackTaskStep = allowedStepIds.find(
        (step) => step !== "review",
      );
      if (fallbackTaskStep) {
        goToStep(fallbackTaskStep);
      } else if (canOpenSummary) {
        openSummary();
      }
      return;
    }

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

    if (task.step === "staffing") {
      activateStep("staffing");
      return;
    }

    activateStep("review", "summary");
  }

  function loadExample(presetId: string) {
    if (!caps.actions["load-example"]) {
      return;
    }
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
      university: {
        selectedProgramIds: getSelectedProgramIds(building),
      },
    });
    resetSelection();
    activateStep("floors");
    actions.announce(`Loaded ${preset.name}.`);
  }

  function removeRoom(roomId: string) {
    if (!caps.edit.roomsRemove) {
      return;
    }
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
    if (!caps.actions.reset) {
      return;
    }
    if (
      building.rooms.length > 0 &&
      !window.confirm(
        effectiveLocalOnly
          ? "Reset the building? All rooms, items, the plan of action and the copy saved in this browser will be replaced with an empty building."
          : "Reset the building? All rooms, items, the plan of action and the saved copy will be replaced with an empty building.",
      )
    ) {
      return;
    }

    actions.resetBuilding();
    resetSelection();
    activateStep("site");
  }

  async function completePlan() {
    if (!caps.actions.complete) {
      return;
    }
    if (
      !window.confirm(
        "Save the latest plan and mark it complete? You can keep editing afterwards; later changes still autosave.",
      )
    ) {
      return;
    }

    const saved = await persistence.completePlan();
    if (saved) {
      actions.announce("Plan saved and marked complete.");
    } else if (persistence.saveState === "conflict") {
      actions.announce("The plan could not be completed because it changed elsewhere.");
    }
  }

  async function importLegacyDraft() {
    if (!legacyDraft || legacyBusy) {
      return;
    }

    setLegacyBusy(true);
    const imported = await persistence.importDraft(legacyDraft);
    setLegacyBusy(false);

    if (imported) {
      clearStoredBuilding(storageKey);
      setLegacyDraft(null);
      actions.announce("Browser draft imported to the database.");
    }
  }

  function discardLegacyDraft() {
    clearStoredBuilding(storageKey);
    setLegacyDraft(null);
    actions.announce("Browser draft discarded.");
  }

  function addRoomToFloor(
    floor: Floor,
    templateId: string,
    oxygenTankVolumeL?: number,
  ) {
    if (!caps.edit.roomsAdd) {
      return;
    }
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

  function addUniversityRoom(templateId: string) {
    if (!caps.edit.roomsAdd) {
      return;
    }
    const template = lookups.roomMap.get(templateId);
    if (!template) {
      return;
    }

    const floor = sortedFloors.find((candidate) =>
      isRoomTemplateAllowedOnFloor(
        template,
        candidate.kind,
        catalog.vertical,
      ),
    );
    if (!floor) {
      actions.announce(
        `${template.name} has no compatible floor in this plan. Add a permitted floor first.`,
      );
      return;
    }

    addRoomToFloor(floor, templateId);
  }

  function openRoomFromStaffing(roomId: string) {
    if (!caps.steps.rooms) {
      return;
    }
    goToStep("rooms");
    selectRoom(roomId);
  }

  const summaryBaseProps = {
    summary,
    vertical: catalog.vertical,
    siteSummary,
    serviceSummary:
      catalog.vertical === "healthcare" ? serviceSummary : undefined,
    infectionControlSummary,
    infectionControlDisclaimer:
      plannerVerticals[catalog.vertical].infectionControlDisclaimer,
    designRequirementSummary,
    designRequirementDisclaimer:
      plannerVerticals[catalog.vertical].designRequirementDisclaimer,
    egyCodeSummary,
    egyCodeDisclaimer: plannerVerticals[catalog.vertical].egyCodeDisclaimer,
    accessibilitySummary,
    universityFields:
      catalog.vertical === "universities" ? catalog.universityFields : undefined,
    universityCoverage,
    onToggleUniversityProgram:
      catalog.vertical === "universities" &&
      caps.summary.specialties &&
      (caps.edit.rooms || caps.edit.roomsAdd)
        ? actions.toggleUniversityProgram
        : undefined,
    onAddUniversityRoom:
      catalog.vertical === "universities" &&
      caps.summary.specialties &&
      caps.edit.roomsAdd
        ? addUniversityRoom
        : undefined,
    allowedTabs: (
      Object.keys(caps.summary) as Array<keyof typeof caps.summary>
    ).filter((tab) => caps.summary[tab]),
  };
  const summaryPanel = (
    <PlannerSummary
      {...summaryBaseProps}
      staffing={{
        summary: staffingSummary,
        onEditStaffing:
          caps.edit.staffing && caps.steps.staffing
            ? () => goToStep("staffing")
            : undefined,
      }}
    />
  );
  const drawerSummaryPanel = (
    <PlannerSummary
      {...summaryBaseProps}
      staffing={{
        summary: staffingSummary,
        onEditStaffing:
          caps.edit.staffing && caps.steps.staffing
            ? () => {
                closeSummary();
                goToStep("staffing");
              }
            : undefined,
      }}
      idPrefix="drawer-summary"
    />
  );

  return (
    <div data-planner-vertical={catalog.vertical}>
      <PlannerProjectHeader
        vertical={catalog.vertical}
        name={building.name}
        hydrated={hydrated}
        disclaimer={disclaimer}
        presets={catalog.buildingPresets}
        localOnly={effectiveLocalOnly || readOnlyPlan}
        readOnly={readOnlyPlan}
        canRename={canRename}
        canLoadExample={caps.actions["load-example"]}
        canReset={caps.actions.reset}
        onRename={actions.renameBuilding}
        onLoadExample={loadExample}
        onReset={resetBuilding}
      >
        <PlannerSaveBar
          vertical={catalog.vertical}
          mode={mode}
          persistence={persistence}
          localReason={effectiveLocalReason}
          canComplete={caps.actions.complete}
          canExportPdf={canExportPdf && caps.actions["export-pdf"]}
          onComplete={() => void completePlan()}
        />
      </PlannerProjectHeader>

      {legacyDraft &&
      mode === "planner" &&
      !initialPlan &&
      !effectiveLocalOnly &&
      !readOnlyPlan ? (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warn/40 bg-warn-soft px-4 py-3 text-sm text-warn"
        >
          <div>
            <p className="font-semibold">
              A draft from this browser is stored locally
            </p>
            <p className="mt-0.5 text-xs">
              &ldquo;{legacyDraft.name}&rdquo; · {legacyDraft.rooms.length}{" "}
              {legacyDraft.rooms.length === 1 ? "room" : "rooms"} ·{" "}
              {legacyDraft.floors.length}{" "}
              {legacyDraft.floors.length === 1 ? "floor" : "floors"}. Import it
              once into the database or discard it. Plans are no longer stored
              in the browser.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => void importLegacyDraft()}
              disabled={legacyBusy}
            >
              {legacyBusy ? "Importing…" : "Import draft to database"}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={discardLegacyDraft}
              disabled={legacyBusy}
            >
              Discard
            </Button>
          </div>
        </div>
      ) : null}

      <PlannerPulse
        summary={summary}
        siteSummary={siteSummary}
        vertical={catalog.vertical}
        remainingCount={totalRemainingCount}
        canOpenSummary={canOpenSummary}
        canContinue={allowedStepIds.length > 0 || canOpenSummary}
        onOpenSummary={openSummary}
        onContinue={continuePlan}
      />

      <div
        id="planner-workspace"
        className="mt-4 grid scroll-mt-24 gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start"
      >
        <PlannerStepNav
          vertical={catalog.vertical}
          activeStep={effectiveActiveStep}
          allowedSteps={allowedStepIds}
          statuses={statuses}
          onSelect={goToStep}
        />

        <div id="planner-step-content" className="min-w-0 scroll-mt-24">
          <PlannerStepIntro
            step={activeStepDefinition}
            status={statuses[activeStepDefinition.id]}
            vertical={catalog.vertical}
            readOnly={stepReadOnly[activeStepDefinition.id]}
          />

          <div className="mt-4">
            {effectiveActiveStep === "site" ? (
              <SiteStep
                site={building.site}
                summary={siteSummary}
                catalog={catalog}
                readOnly={stepReadOnly.site}
                onChange={actions.updateSite}
              />
            ) : null}

            {effectiveActiveStep === "floors" ? (
              <FloorsStep
                floors={sortedFloors}
                rooms={building.rooms}
                catalog={catalog}
                lookups={lookups}
                actions={actions}
                siteSummary={siteSummary}
                canEdit={caps.edit.floors}
                canOpenRooms={caps.steps.rooms}
                expandedFloorId={effectiveExpandedFloorId}
                onToggleFloor={toggleFloor}
                onOpenRooms={openRoomsForFloor}
                onRemoveFloor={actions.removeFloor}
                onAddFloor={actions.addFloor}
              />
            ) : null}

            {effectiveActiveStep === "rooms" ||
            effectiveActiveStep === "fitout" ? (
              <FloorStep
                mode={effectiveActiveStep === "rooms" ? "rooms" : "fitout"}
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
                onGoToFloors={
                  caps.steps.floors ? () => goToStep("floors") : undefined
                }
                canAddRooms={caps.edit.roomsAdd && caps.steps.rooms}
                canRemoveRooms={caps.edit.roomsRemove}
                canEditRoom={caps.edit.rooms}
                canEditFitout={caps.edit.fitout}
                canOpenLayout={caps.steps.floors}
                canOpenRoomsStep={caps.steps.rooms}
              />
            ) : null}

            {effectiveActiveStep === "staffing" ? (
              <StaffingStep
                summary={staffingSummary}
                catalog={catalog}
                actions={actions}
                canEdit={caps.edit.staffing}
                canGoToRooms={caps.steps.rooms}
                onOpenRoom={openRoomFromStaffing}
                onGoToRooms={() => goToStep("rooms")}
              />
            ) : null}

            {effectiveActiveStep === "review" ? (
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
                    canEdit={caps.actionPlanEdit}
                    canExport={caps.actionPlanExport}
                  />
                }
                showSummary={canOpenSummary}
                showActionPlan={caps.actionPlanEdit || caps.actionPlanExport}
              />
            ) : null}
          </div>

          <PlannerStepFooter
            activeIndex={activeIndex}
            totalSteps={steps.length}
            activeStep={activeStepDefinition}
            previousStep={previousStep}
            nextStep={nextStep}
            totalRemainingCount={totalRemainingCount}
            canOpenSummary={canOpenSummary}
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
