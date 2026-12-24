import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PlannerSummary } from "@/components/planner/summary/planner-summary";
import {
  calculateBuildingSummary,
  calculateServiceSummary,
  calculateSiteSummary,
  summarizeAccessibility,
  summarizeStaffing,
} from "@/lib/planner";
import { getPlannerSummaryRouteId } from "@/lib/routes/registry";
import type { BedClass, PlannerCatalog, ServiceTemplate } from "@/lib/types";

import {
  makeBuildingPlan,
  makeFloor,
  makeRoom,
  makeRoomTemplate,
} from "../../../../tests/factories/planner";
import { makeStaffingCatalog } from "../../../../tests/fixtures/catalog";

const bedClass: BedClass = {
  id: "inpatient",
  vertical: "healthcare",
  name: "Inpatient bed",
  shortName: "Inpatient",
  group: "inpatient",
  includeInBedCount: true,
  unitLabel: "bed",
  sortOrder: 1,
};

const service: ServiceTemplate = {
  id: "ct-scan",
  code: "CT",
  name: "CT scan",
  category: "Imaging",
  serviceFamily: "Diagnostic",
  specialtyCode: "RAD",
  specialty: "Radiology",
  departmentCode: "RAD",
  department: "Radiology",
  departmentType: "OPD",
  serviceSetting: "Outpatient",
  unit: "scan",
  durationMinutes: 30,
  isClinical: true,
  isBillable: true,
  priceStatus: "Priced",
  chargeAmountEgp: 750,
  chargeCurrency: "EGP",
  isRoomBased: true,
  roomCategories: ["emergency-trauma"],
  roomTemplateIds: ["room-er"],
  dataQuality: "test",
};

function makeProps() {
  const catalog: PlannerCatalog = makeStaffingCatalog({
    bedClasses: [bedClass],
    roomTemplates: [
      makeRoomTemplate({
        id: "room-er",
        name: "Emergency room",
        category: "emergency-trauma",
        defaultAreaSqm: 40,
        patientBeds: 2,
        defaultBedClassId: "inpatient",
        defaultStaffingDepartmentId: "dept-clinical",
        bathroomType: "ensuite",
      }),
      makeRoomTemplate({
        id: "room-office",
        name: "Office",
        category: "administrative-staff",
        defaultAreaSqm: 15,
        patientBeds: 0,
        defaultStaffingDepartmentId: "dept-support",
      }),
      makeRoomTemplate({
        id: "room-unassigned",
        name: "Unassigned room",
        defaultAreaSqm: 12,
        patientBeds: 0,
        defaultStaffingDepartmentId: undefined,
      }),
    ],
    serviceTemplates: [service],
    assetTemplates: [
      {
        id: "monitor",
        name: "Monitor",
        category: "device",
        description: "Monitor",
        unitCostCents: 50_000,
        utilities: [],
        roomCategories: "all",
        installation: "mobile",
      },
    ],
  });
  const building = makeBuildingPlan({
    floors: [
      makeFloor({
        id: "floor-ground",
        grossAreaSqm: 100,
        nonRoomAreas: [{ id: "l1", label: "Corridors", areaSqm: 20 }],
      }),
    ],
    rooms: [
      makeRoom({
        id: "room-1",
        templateId: "room-er",
        name: "ER A",
        areaSqm: 60,
        bedCount: 2,
        assets: [{ id: "a1", assetId: "monitor", quantity: 1 }],
        services: [{ id: "s1", serviceId: "ct-scan" }],
        accessibleBathroom: true,
        accessible: true,
      }),
    ],
    staffing: { includedDepartmentIds: [], lineStaffCounts: {} },
    site: {
      landAreaSqm: 1000,
      footprintPercent: 20,
      allowedFloorCount: 3,
      futureExtensionPercent: 10,
      accessibleParkingSpaces: 2,
    },
  });

  return {
    summary: calculateBuildingSummary(building, catalog),
    siteSummary: calculateSiteSummary(building),
    serviceSummary: calculateServiceSummary(building, catalog),
    staffingSummary: summarizeStaffing(building, catalog),
    accessibilitySummary: summarizeAccessibility(building, catalog),
  };
}

describe("PlannerSummary tabs", () => {
  it("renders available tabs, switches panels and labels panels with the prefix", async () => {
    const user = userEvent.setup();
    const props = makeProps();
    const onEditStaffing = vi.fn();

    render(
      <PlannerSummary
        vertical="healthcare"
        summary={props.summary}
        siteSummary={props.siteSummary}
        serviceSummary={props.serviceSummary}
        staffing={{ summary: props.staffingSummary, onEditStaffing }}
        accessibilitySummary={props.accessibilitySummary}
        idPrefix="drawer"
      />,
    );

    const tablist = screen.getByRole("tablist", { name: "Plan summary" });
    const tabs = within(tablist).getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Capacity",
      "Costs",
      "Services",
      "Staffing",
      "Accessibility",
      "Glossary",
    ]);
    expect(tabs[0]).toHaveAttribute(
      "data-route-id",
      getPlannerSummaryRouteId("healthcare", "capacity"),
    );
    expect(tabs[0]).toHaveAttribute("id", "drawer-tab-capacity");
    expect(tabs[0]).toHaveAttribute("aria-controls", "drawer-panel-capacity");
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs[0]).toHaveAttribute("tabindex", "0");
    expect(tabs[1]).toHaveAttribute("tabindex", "-1");

    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAttribute("id", "drawer-panel-capacity");
    expect(panel).toHaveAttribute("aria-labelledby", "drawer-tab-capacity");
    expect(
      within(panel).getByRole("heading", { name: "Site capacity" }),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("heading", { name: "Building summary" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Costs" }));
    expect(screen.getByRole("tab", { name: "Costs" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "id",
      "drawer-panel-costs",
    );
    expect(
      screen.getByRole("heading", { name: "By setup priority" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Utility requirements" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Services" }));
    expect(
      screen.getByRole("heading", { name: "Services" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Priced service charges"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Staffing" }));
    expect(
      screen.getByRole("heading", { name: "Staffing (HR)" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Edit staffing" }));
    expect(onEditStaffing).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("tab", { name: "Accessibility" }));
    expect(
      screen.getByRole("heading", { name: "Bathrooms & accessibility" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Glossary" }));
    expect(
      screen.getByRole("heading", { name: "Planner glossary" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Edit staffing" }),
    ).not.toBeInTheDocument();
  });

  it("supports roving keyboard navigation with arrows, Home and End", async () => {
    const user = userEvent.setup();
    const props = makeProps();
    render(
      <PlannerSummary
        vertical="healthcare"
        summary={props.summary}
        siteSummary={props.siteSummary}
        serviceSummary={props.serviceSummary}
        staffing={{
          summary: props.staffingSummary,
          onEditStaffing: vi.fn(),
        }}
        accessibilitySummary={props.accessibilitySummary}
      />,
    );

    const tabs = screen.getAllByRole("tab");
    tabs[0].focus();

    await user.keyboard("{ArrowRight}");
    expect(tabs[1]).toHaveFocus();
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "id",
      "summary-panel-costs",
    );

    await user.keyboard("{ArrowLeft}");
    expect(tabs[0]).toHaveFocus();
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{End}");
    expect(tabs[tabs.length - 1]).toHaveFocus();
    expect(tabs[tabs.length - 1]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "id",
      "summary-panel-glossary",
    );

    await user.keyboard("{Home}");
    expect(tabs[0]).toHaveFocus();
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{ArrowLeft}");
    expect(tabs[tabs.length - 1]).toHaveFocus();
    expect(tabs[tabs.length - 1]).toHaveAttribute("aria-selected", "true");

    await user.keyboard("a");
    expect(tabs[tabs.length - 1]).toHaveAttribute("aria-selected", "true");
  });

  it("falls back to capacity when the selected tab is no longer available", async () => {
    const user = userEvent.setup();
    const props = makeProps();
    const { rerender } = render(
      <PlannerSummary
        vertical="healthcare"
        summary={props.summary}
        siteSummary={props.siteSummary}
        staffing={{
          summary: props.staffingSummary,
          onEditStaffing: vi.fn(),
        }}
      />,
    );

    await user.click(screen.getByRole("tab", { name: "Staffing" }));
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "id",
      "summary-panel-hr",
    );

    rerender(
      <PlannerSummary
        vertical="healthcare"
        summary={props.summary}
        siteSummary={props.siteSummary}
      />,
    );

    expect(
      screen.queryByRole("tab", { name: "Staffing" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Capacity" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "id",
      "summary-panel-capacity",
    );
  });

  it("omits optional tabs that are not supplied and uses vertical route ids", async () => {
    const user = userEvent.setup();
    const props = makeProps();
    render(
      <PlannerSummary
        vertical="hospitality"
        summary={props.summary}
        siteSummary={props.siteSummary}
      />,
    );
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Capacity",
      "Costs",
      "Glossary",
    ]);
    expect(tabs[0]).toHaveAttribute(
      "data-route-id",
      getPlannerSummaryRouteId("hospitality", "capacity"),
    );
    expect(screen.queryByText(/medical \/ /)).not.toBeInTheDocument();
    await user.click(tabs[1]);
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "id",
      "summary-panel-costs",
    );
  });
});
