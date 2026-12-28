"use client";

import { useState } from "react";

import { Icon } from "@/components/icons";
import type {
  BuildingSummary,
  ServiceSummary,
  SiteSummary,
  StaffingSummary,
} from "@/lib/planner";
import { getVerticalFeatures } from "@/lib/planner";
import {
  getPlannerSummaryRouteId,
  type PlannerSummaryTabId,
} from "@/lib/routes/registry";
import type {
  AccessibilitySummary,
  DesignRequirementSummary,
  EgyCodeSummary,
  IconName,
  InfectionControlSummary,
  PlannerVertical,
  UniversityCoverageSummary,
  UniversityField,
} from "@/lib/types";

import { AccessibilitySummaryCard } from "./accessibility-summary-card";
import { AssetCategorySummaryCard } from "./asset-category-summary-card";
import { AssetPrioritySummaryCard } from "./asset-priority-summary-card";
import { BedClassificationSummaryCard } from "./bed-classification-summary-card";
import { BuildingSummaryCard } from "./building-summary-card";
import { DesignRequirementSummaryCard } from "./design-requirements-summary-card";
import { EgyCodeSummaryCard } from "./egy-code-summary-card";
import { GlossaryCard } from "./glossary-card";
import { InfectionControlSummaryCard } from "./infection-control-summary-card";
import { ServiceSummaryCard } from "./service-summary-card";
import { SiteCapacitySummaryCard } from "./site-capacity-summary-card";
import { StaffingOverviewCard } from "./staffing-overview-card";
import { UniversityCoverageCard } from "./university-coverage-card";
import { UtilitySummaryCard } from "./utility-summary-card";

type PlannerStaffingProps = {
  summary: StaffingSummary;
  onEditStaffing?: () => void;
};

type PlannerSummaryProps = {
  summary: BuildingSummary;
  vertical: PlannerVertical;
  siteSummary: SiteSummary;
  serviceSummary?: ServiceSummary;
  staffing?: PlannerStaffingProps;
  infectionControlSummary?: InfectionControlSummary;
  infectionControlDisclaimer?: string;
  designRequirementSummary?: DesignRequirementSummary;
  designRequirementDisclaimer?: string;
  egyCodeSummary?: EgyCodeSummary;
  egyCodeDisclaimer?: string;
  accessibilitySummary?: AccessibilitySummary;
  universityFields?: UniversityField[];
  universityCoverage?: UniversityCoverageSummary;
  onToggleUniversityProgram?: (programId: string) => void;
  onAddUniversityRoom?: (templateId: string) => void;
  /** Prefix for tab and panel ids when the summary appears more than once. */
  idPrefix?: string;
  /** Summary tabs the current viewer may open; omitted means all tabs. */
  allowedTabs?: PlannerSummaryTabId[];
};

type SummaryTab = PlannerSummaryTabId;

export function PlannerSummary({
  summary,
  vertical,
  siteSummary,
  serviceSummary,
  staffing,
  infectionControlSummary,
  infectionControlDisclaimer = "",
  designRequirementSummary,
  designRequirementDisclaimer = "",
  egyCodeSummary,
  egyCodeDisclaimer = "",
  accessibilitySummary,
  universityFields,
  universityCoverage,
  onToggleUniversityProgram,
  onAddUniversityRoom,
  idPrefix = "summary",
  allowedTabs,
}: PlannerSummaryProps) {
  const [activeTab, setActiveTab] = useState<SummaryTab>("capacity");
  const features = getVerticalFeatures(vertical);
  type TabDefinition = {
    id: SummaryTab;
    routeId: string;
    label: string;
    icon: IconName;
  };
  const defineTab = (
    id: SummaryTab,
    label: string,
    icon: IconName,
  ): TabDefinition => ({
    id,
    routeId: getPlannerSummaryRouteId(vertical, id),
    label,
    icon,
  });
  const tabs: TabDefinition[] = [
    defineTab("capacity", "Capacity", "gauge"),
    defineTab("costs", "Costs", "budget"),
    ...(serviceSummary
      ? [defineTab("services", "Services", "stethoscope")]
      : []),
    ...(staffing ? [defineTab("hr", "Staffing", "users")] : []),
    ...(designRequirementSummary || egyCodeSummary
      ? [defineTab("design", "Design", "blueprint")]
      : []),
    ...(infectionControlSummary
      ? [defineTab("ipc", "IPC", "shield")]
      : []),
    ...(universityCoverage && universityFields
      ? [defineTab("specialties", "Specialties & labs", "graduation-cap")]
      : []),
    ...(accessibilitySummary
      ? [defineTab("accessibility", "Accessibility", "accessibility")]
      : []),
    defineTab("glossary", "Glossary", "book-open"),
  ];
  const visibleTabs = allowedTabs
    ? tabs.filter((tab) => allowedTabs.includes(tab.id))
    : tabs;
  const selectedTab = visibleTabs.some((tab) => tab.id === activeTab)
    ? activeTab
    : (visibleTabs[0]?.id ?? "capacity");

  if (visibleTabs.length === 0) {
    return (
      <section className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground shadow-sm">
        No summary tabs are available for your access.
      </section>
    );
  }

  return (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label="Plan summary"
        className="flex flex-wrap gap-1 rounded-full border border-border bg-card p-1 text-xs font-semibold"
      >
        {visibleTabs.map((tab) => {
          const selected = tab.id === selectedTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              data-route-id={tab.routeId}
              aria-selected={selected}
              aria-controls={`${idPrefix}-panel-${tab.id}`}
              id={`${idPrefix}-tab-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => {
                const items = Array.from(
                  event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                    '[role="tab"]',
                  ) ?? [],
                );
                const index = items.indexOf(event.currentTarget);
                let next = index;

                if (event.key === "ArrowRight") {
                  next = (index + 1) % items.length;
                } else if (event.key === "ArrowLeft") {
                  next = (index - 1 + items.length) % items.length;
                } else if (event.key === "Home") {
                  next = 0;
                } else if (event.key === "End") {
                  next = items.length - 1;
                } else {
                  return;
                }

                event.preventDefault();
                items[next]?.focus();
                items[next]?.click();
              }}
              className={
                selected
                  ? "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-brand px-3 py-1.5 text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                  : "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              }
            >
              <Icon name={tab.icon} className="size-3.5 shrink-0" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`${idPrefix}-panel-${selectedTab}`}
        aria-labelledby={`${idPrefix}-tab-${selectedTab}`}
        tabIndex={0}
        className="space-y-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        {selectedTab === "capacity" ? (
          <>
            <SiteCapacitySummaryCard summary={siteSummary} />
            <BuildingSummaryCard summary={summary} vertical={vertical} />
            {features.bedClasses ? (
              <BedClassificationSummaryCard
                summary={summary.bedSummary}
                vertical={vertical}
              />
            ) : null}
            {features.studentSeats && accessibilitySummary ? (
              <AccessibilitySummaryCard summary={accessibilitySummary} />
            ) : null}
          </>
        ) : null}

        {selectedTab === "costs" ? (
          <>
            <AssetPrioritySummaryCard priorities={summary.priorities} />
            <AssetCategorySummaryCard categories={summary.categories} />
            <UtilitySummaryCard utilities={summary.utilities} />
          </>
        ) : null}

        {selectedTab === "services" && serviceSummary ? (
          <ServiceSummaryCard summary={serviceSummary} />
        ) : null}

        {selectedTab === "hr" && staffing ? (
          <StaffingOverviewCard
            summary={staffing.summary}
            onEditStaffing={staffing.onEditStaffing}
          />
        ) : null}

        {selectedTab === "design" ? (
          <>
            {designRequirementSummary ? (
              <DesignRequirementSummaryCard
                summary={designRequirementSummary}
                disclaimer={designRequirementDisclaimer}
              />
            ) : null}
            {egyCodeSummary ? (
              <EgyCodeSummaryCard
                summary={egyCodeSummary}
                disclaimer={egyCodeDisclaimer}
              />
            ) : null}
          </>
        ) : null}

        {selectedTab === "ipc" && infectionControlSummary ? (
          <InfectionControlSummaryCard
            summary={infectionControlSummary}
            disclaimer={infectionControlDisclaimer}
          />
        ) : null}

        {selectedTab === "specialties" &&
        universityCoverage &&
        universityFields ? (
          <UniversityCoverageCard
            fields={universityFields}
            coverage={universityCoverage}
            onToggleProgram={onToggleUniversityProgram}
            onAddMissingRoom={onAddUniversityRoom}
          />
        ) : null}

        {selectedTab === "accessibility" && accessibilitySummary ? (
          <AccessibilitySummaryCard summary={accessibilitySummary} />
        ) : null}

        {selectedTab === "glossary" ? (
          <GlossaryCard
            includeInfectionControl={Boolean(infectionControlSummary)}
            includeDesignRequirements={Boolean(
              designRequirementSummary || egyCodeSummary,
            )}
          />
        ) : null}
      </div>
    </div>
  );
}
