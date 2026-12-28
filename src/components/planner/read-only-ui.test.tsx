import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { BuildingPlanActions } from "@/components/planner/hooks/use-building-plan";
import { ActionPlanSection } from "@/components/planner/action-plan/action-plan-section";
import { PlannerProjectHeader } from "@/components/planner/planner-project-header";
import type { PlanPersistence } from "@/components/planner/hooks/use-plan-persistence";
import { PlannerSaveBar } from "@/components/planner/planner-save-bar";
import { PlannerStepIntro } from "@/components/planner/planner-step-intro";
import { getPlannerSteps } from "@/components/planner/planner-steps";
import { ReviewStep } from "@/components/planner/review-step";
import { RoomWorkspace } from "@/components/planner/room/room-workspace";
import { SiteSetup } from "@/components/planner/site/site-setup";
import { StaffingWorkspace } from "@/components/planner/staffing/staffing-workspace";
import { ViewOnlyBadge } from "@/components/planner/view-only-badge";
import {
  calculateBuildingSummary,
  calculateServiceSummary,
  calculateSiteSummary,
  createPlannerLookups,
  summarizeAccessibility,
  summarizeStaffing,
} from "@/lib/planner";
import { PlannerSummary } from "@/components/planner/summary/planner-summary";
import { plannerVerticals } from "@/lib/planner-verticals";

import {
  makeBuildingPlan,
  makeFloor,
  makeRoom,
  makeSite,
} from "../../../tests/factories/planner";
import { makeStaffingCatalog } from "../../../tests/fixtures/catalog";

function makeActions() {
  return {
    announce: vi.fn(),
    addAsset: vi.fn(),
    changeAssetQuantity: vi.fn(),
    removeAsset: vi.fn(),
    setAssetPriority: vi.fn(),
    resetAssetPriority: vi.fn(),
    setCategoryPriority: vi.fn(),
    applyCategoryPriorityToAll: vi.fn(),
    addRecommended: vi.fn(),
    addRecommendedItem: vi.fn(),
    setServiceDepartment: vi.fn(),
    addService: vi.fn(),
    removeService: vi.fn(),
    renameRoom: vi.fn(),
    updateRoomArea: vi.fn(),
    setOxygenTankVolume: vi.fn(),
    setRoomBedCount: vi.fn(),
    setRoomBedClass: vi.fn(),
    resetRoomBeds: vi.fn(),
    setRoomStudentSeats: vi.fn(),
    resetRoomStudentSeats: vi.fn(),
    setRoomBathroomType: vi.fn(),
    setRoomAccessibleBathroom: vi.fn(),
    setRoomAccessible: vi.fn(),
    setStaffingDepartment: vi.fn(),
    includeStaffingDepartment: vi.fn(),
    setStaffingLineCount: vi.fn(),
    resetStaffingLine: vi.fn(),
    resetStaffingDepartment: vi.fn(),
    removeStaffingDepartment: vi.fn(),
    resetStaffing: vi.fn(),
    addActionNode: vi.fn(),
    moveActionNode: vi.fn(),
    setActionNodeText: vi.fn(),
    setActionNodeKind: vi.fn(),
    setActionEdgeLabel: vi.fn(),
    removeActionNode: vi.fn(),
    removeActionEdge: vi.fn(),
    addActionEdge: vi.fn(),
    insertActionHint: vi.fn(),
    resetActionFlow: vi.fn(),
    tidyActionFlow: vi.fn(),
  } as unknown as BuildingPlanActions & Record<string, ReturnType<typeof vi.fn>>;
}

function makePersistence(
  overrides: Partial<PlanPersistence> = {},
): PlanPersistence {
  return {
    localOnly: false,
    meta: null,
    saveState: "saved",
    errorMessage: null,
    conflict: null,
    pdfHref: "/api/plans/plan-1/pdf",
    canDownloadPdf: true,
    ownerName: "",
    ownerEmail: "",
    setOwnerName: vi.fn(),
    setOwnerEmail: vi.fn(),
    completePlan: vi.fn(async () => true),
    retrySave: vi.fn(),
    loadLatest: vi.fn(),
    saveAsCopy: vi.fn(async () => true),
    importDraft: vi.fn(async () => true),
    ...overrides,
  };
}

describe("ViewOnlyBadge and PlannerStepIntro", () => {
  it("renders a single eye badge with View only text", () => {
    render(<ViewOnlyBadge />);
    expect(screen.getByText("View only")).toBeInTheDocument();
    expect(document.querySelector("svg")).toBeInTheDocument();
  });

  it("shows the badge in the step header only when the step is read-only", () => {
    const [siteStep] = getPlannerSteps("healthcare");
    const status = { complete: false, remainingCount: 0 };
    const { rerender } = render(
      <PlannerStepIntro
        step={siteStep}
        status={status}
        vertical="healthcare"
        readOnly
      />,
    );
    expect(screen.getByText("View only")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: siteStep.label })).toBeInTheDocument();

    rerender(
      <PlannerStepIntro step={siteStep} status={status} vertical="healthcare" />,
    );
    expect(screen.queryByText("View only")).not.toBeInTheDocument();
  });
});

describe("read-only planner step content", () => {
  it("renders SiteSetup values as disabled inputs when read-only", () => {
    const site = makeSite({
      landAreaSqm: 1000,
      footprintPercent: 20,
      allowedFloorCount: 3,
      futureExtensionPercent: 5,
      accessibleParkingSpaces: 4,
    });
    render(
      <SiteSetup
        site={site}
        summary={calculateSiteSummary({ ...makeBuildingPlan(), site })}
        catalog={makeStaffingCatalog()}
        readOnly
        onChange={vi.fn()}
      />,
    );
    const landArea = screen.getByLabelText(/Land area/);
    expect(landArea).toBeDisabled();
    expect(landArea).toHaveValue(1000);
    expect(screen.getByLabelText(/Foot Print \(%\)/)).toBeDisabled();
    expect(screen.getByLabelText(/Allowed floors/)).toBeDisabled();
    expect(screen.getByLabelText(/Accessible parking bays/)).toBeDisabled();
  });

  it("renders room values without editable controls or remove actions", async () => {
    const user = userEvent.setup();
    const catalog = makeStaffingCatalog();
    const lookups = createPlannerLookups(catalog);
    const floor = makeFloor({ id: "floor-ground", name: "Ground floor" });
    const actions = makeActions();
    const onSelectRoom = vi.fn();

    render(
      <RoomWorkspace
        floor={floor}
        rooms={[
          makeRoom({
            id: "room-office-1",
            name: "Office 1",
            templateId: "room-office",
            areaSqm: 15,
            assets: [],
            services: [],
          }),
        ]}
        catalog={catalog}
        lookups={lookups}
        actions={actions}
        mode="rooms"
        selectedRoomId="room-office-1"
        onSelectRoom={onSelectRoom}
        onRemoveRoom={vi.fn()}
        canEditRoom={false}
        canRemoveRoom={false}
      />,
    );

    expect(screen.getAllByText("Office 1").length).toBeGreaterThan(0);
    expect(screen.queryByLabelText("Room name")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Remove Office 1" }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("Room area for Office 1")).toBeDisabled();
    expect(screen.getByLabelText("Room area for Office 1")).toHaveValue(15);

    await user.click(screen.getByRole("button", { name: /Office 1/ }));
    expect(onSelectRoom).toHaveBeenCalledWith("room-office-1");
  });

  it("keeps room settings editable when editing is allowed but removal is not", () => {
    const catalog = makeStaffingCatalog();
    const lookups = createPlannerLookups(catalog);
    const floor = makeFloor({ id: "floor-ground", name: "Ground floor" });

    render(
      <RoomWorkspace
        floor={floor}
        rooms={[
          makeRoom({
            id: "room-office-1",
            name: "Office 1",
            templateId: "room-office",
            areaSqm: 15,
            assets: [],
            services: [],
          }),
        ]}
        catalog={catalog}
        lookups={lookups}
        actions={makeActions()}
        mode="rooms"
        selectedRoomId="room-office-1"
        onSelectRoom={vi.fn()}
        onRemoveRoom={vi.fn()}
        canEditRoom
        canRemoveRoom={false}
      />,
    );
    expect(screen.getByLabelText("Room name")).toHaveValue("Office 1");
    expect(
      screen.queryByRole("button", { name: "Remove Office 1" }),
    ).not.toBeInTheDocument();
  });

  it("renders staffing read-only with a visible explanation and disabled selectors", () => {
    const catalog = makeStaffingCatalog();
    const building = makeBuildingPlan({
      floors: [makeFloor({ id: "floor-ground", name: "Ground floor" })],
      rooms: [
        makeRoom({ id: "room-er-1", templateId: "room-er", name: "ER A" }),
        makeRoom({
          id: "room-u",
          templateId: "room-unassigned",
          name: "Store room",
        }),
      ],
    });
    const summary = summarizeStaffing(building, catalog);

    render(
      <StaffingWorkspace
        summary={summary}
        catalog={catalog}
        actions={makeActions()}
        canEdit={false}
        onOpenRoom={vi.fn()}
        onGoToRooms={vi.fn()}
      />,
    );

    expect(
      screen.getByText(/View only: changing departments, room assignments/),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Department to add to the staffing plan"),
    ).toBeDisabled();
    expect(
      screen.getByLabelText("Staffing department for Store room"),
    ).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Add department" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Reset staffing overrides" }),
    ).not.toBeInTheDocument();
  });
});

describe("action plan read-only state", () => {
  const copy = plannerVerticals.healthcare.actionPlan;

  function renderPlan({
    canEdit = false,
    canExport = true,
  }: {
    canEdit?: boolean;
    canExport?: boolean;
  } = {}) {
    const actions = makeActions();
    render(
      <ActionPlanSection
        flow={{ nodes: [], edges: [] }}
        hints={[]}
        buildingName="Test building"
        copy={copy}
        disclaimer="Illustrative only."
        actions={actions}
        canEdit={canEdit}
        canExport={canExport}
      />,
    );
    return actions;
  }

  it("shows a view-only badge, explanation and export controls without edit buttons", () => {
    renderPlan();
    expect(screen.getByText("View only")).toBeInTheDocument();
    expect(
      screen.getByText(
        /View only: adding, moving or connecting action-plan shapes/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Print / PDF" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Download PNG" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Draw arrow" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Reset plan" }),
    ).not.toBeInTheDocument();
  });

  it("hides export buttons when export is not permitted", () => {
    renderPlan({ canExport: false });
    expect(
      screen.queryByRole("button", { name: "Print / PDF" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Download PNG" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("View only")).toBeInTheDocument();
  });

  it("shows edit controls without a view-only badge when editing is allowed", () => {
    renderPlan({ canEdit: true });
    expect(screen.queryByText("View only")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Draw arrow" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reset plan" }),
    ).toBeInTheDocument();
  });
});

describe("ReviewStep permission tabs", () => {
  it("hides summary and action plan tabs when not permitted", () => {
    render(
      <ReviewStep
        summaryPanel={<p>Summary panel</p>}
        billOfMaterialsPanel={<p>BOM panel</p>}
        actionPlanPanel={<p>Action panel</p>}
        showSummary={false}
        showActionPlan={false}
      />,
    );
    const tabs = screen
      .getAllByRole("tab")
      .map((tab) => tab.textContent);
    expect(tabs).toEqual(["Bill of materials"]);
    expect(screen.queryByRole("tab", { name: "Summary" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("tab", { name: "Action plan" }),
    ).not.toBeInTheDocument();
  });

  it("shows the action plan tab for export-only viewers and defaults to summary", async () => {
    const user = userEvent.setup();
    render(
      <ReviewStep
        summaryPanel={<p>Summary panel</p>}
        billOfMaterialsPanel={<p>BOM panel</p>}
        actionPlanPanel={<p>Action panel</p>}
        showSummary
        showActionPlan
      />,
    );
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Summary",
      "Bill of materials",
      "Action plan",
    ]);
    await user.click(screen.getByRole("tab", { name: "Action plan" }));
    expect(screen.getByText("Action panel")).toBeInTheDocument();
  });
});

describe("planner project header and save bar states", () => {
  const presets = [
    {
      id: "preset-1",
      vertical: "healthcare" as const,
      name: "Example hospital",
    },
  ] as never;

  it("renders a read-only project header without rename, example or reset controls", () => {
    render(
      <PlannerProjectHeader
        vertical="healthcare"
        name="Saved plan"
        hydrated
        disclaimer="Illustrative."
        presets={presets}
        readOnly
        canRename={false}
        canLoadExample={false}
        canReset={false}
        onRename={vi.fn()}
        onLoadExample={vi.fn()}
        onReset={vi.fn()}
      />,
    );
    expect(screen.queryByLabelText("Building name")).not.toBeInTheDocument();
    expect(screen.getByText("Saved plan")).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Load an example building"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Reset" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/Read-only view: your role can see this plan/),
    ).toBeInTheDocument();
  });

  it("explains read-only access in the save bar and hides save/complete/PDF actions", () => {
    render(
      <PlannerSaveBar
        vertical="healthcare"
        mode="planner"
        persistence={makePersistence({
          localOnly: false,
          canDownloadPdf: false,
          pdfHref: null,
        })}
        localReason="readonly"
        canComplete
        canExportPdf
        onComplete={vi.fn()}
      />,
    );
    expect(screen.getByText("Read-only view")).toBeInTheDocument();
    expect(
      screen.getByText(/Read-only access: your role can view this plan/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Save & complete/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Download PDF/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Owner name (optional)")).not.toBeInTheDocument();
  });

  it("explains edit-without-save access separately from read-only", () => {
    render(
      <PlannerSaveBar
        vertical="healthcare"
        mode="planner"
        persistence={makePersistence({ localOnly: true })}
        localReason="nosave"
        canComplete
        canExportPdf
        onComplete={vi.fn()}
      />,
    );
    expect(screen.getByText("Saved in this browser")).toBeInTheDocument();
    expect(
      screen.getByText(
        /Your role can edit this plan but not save it to your account/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Save & complete/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Read-only view")).not.toBeInTheDocument();
  });

  it("shows complete and PDF controls when save and export are permitted", () => {
    render(
      <PlannerSaveBar
        vertical="healthcare"
        mode="planner"
        persistence={makePersistence()}
        canComplete
        canExportPdf
        onComplete={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: /Save & complete/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Download PDF/ })).toHaveAttribute(
      "href",
      "/api/plans/plan-1/pdf",
    );
  });

  it("hides complete and PDF actions when their capabilities are absent", () => {
    render(
      <PlannerSaveBar
        vertical="healthcare"
        mode="planner"
        persistence={makePersistence()}
        canComplete={false}
        canExportPdf={false}
        onComplete={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole("button", { name: /Save & complete/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Download PDF/ }),
    ).not.toBeInTheDocument();
  });
});

describe("PlannerSummary allowed tabs", () => {
  it("filters the summary tabs via allowedTabs", () => {
    const catalog = makeStaffingCatalog();
    const building = makeBuildingPlan();
    const summary = calculateBuildingSummary(building, catalog);
    const siteSummary = calculateSiteSummary(building);

    const { rerender } = render(
      <PlannerSummary
        vertical="healthcare"
        summary={summary}
        siteSummary={siteSummary}
        serviceSummary={calculateServiceSummary(building, catalog)}
        accessibilitySummary={summarizeAccessibility(building, catalog)}
        allowedTabs={["costs", "glossary"]}
      />,
    );
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Costs",
      "Glossary",
    ]);
    expect(screen.getByRole("tab", { name: "Costs" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "id",
      "summary-panel-costs",
    );

    rerender(
      <PlannerSummary
        vertical="healthcare"
        summary={summary}
        siteSummary={siteSummary}
        allowedTabs={[]}
      />,
    );
    expect(
      screen.getByText("No summary tabs are available for your access."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(screen.getByText(/No summary tabs/).closest("section")).toBeTruthy();
  });
});
