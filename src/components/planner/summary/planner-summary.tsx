"use client";

import { useState } from "react";

import type {
  BuildingSummary,
  ServiceSummary,
  SiteSummary,
  StaffingSummary,
} from "@/lib/planner";
import type {
  DesignRequirementSummary,
  InfectionControlSummary,
  PlannerVertical,
} from "@/lib/types";

import { AssetCategorySummaryCard } from "./asset-category-summary-card";
import { AssetPrioritySummaryCard } from "./asset-priority-summary-card";
import { BedClassificationSummaryCard } from "./bed-classification-summary-card";
import { BuildingSummaryCard } from "./building-summary-card";
import { DesignRequirementSummaryCard } from "./design-requirements-summary-card";
import { GlossaryCard } from "./glossary-card";
import { InfectionControlSummaryCard } from "./infection-control-summary-card";
import { ServiceSummaryCard } from "./service-summary-card";
import { SiteCapacitySummaryCard } from "./site-capacity-summary-card";
import { StaffingSummaryCard } from "./staffing-summary-card";
import { UtilitySummaryCard } from "./utility-summary-card";

type PlannerStaffingProps = {
  summary: StaffingSummary;
  onIncludeDepartment: (departmentId: string) => void;
  onRemoveDepartment: (departmentId: string, lineIds: string[]) => void;
  onSetLineCount: (lineId: string, staffCount: number) => void;
  onResetLine: (lineId: string) => void;
  onResetDepartment: (departmentId: string, lineIds: string[]) => void;
  onResetAll: () => void;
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
  /** Prefix for tab and panel ids when the summary appears more than once. */
  idPrefix?: string;
};

type SummaryTab =
  | "capacity"
  | "costs"
  | "services"
  | "hr"
  | "design"
  | "ipc"
  | "glossary";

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
  idPrefix = "summary",
}: PlannerSummaryProps) {
  const [activeTab, setActiveTab] = useState<SummaryTab>("capacity");
  const tabs: Array<{ id: SummaryTab; label: string }> = [
    { id: "capacity", label: "Capacity" },
    { id: "costs", label: "Costs" },
    ...(serviceSummary
      ? [{ id: "services" as const, label: "Services" }]
      : []),
    ...(staffing ? [{ id: "hr" as const, label: "HR" }] : []),
    ...(designRequirementSummary
      ? [{ id: "design" as const, label: "Design" }]
      : []),
    ...(infectionControlSummary
      ? [{ id: "ipc" as const, label: "IPC" }]
      : []),
    { id: "glossary", label: "Glossary" },
  ];
  const selectedTab = tabs.some((tab) => tab.id === activeTab)
    ? activeTab
    : "capacity";

  return (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label="Plan summary"
        className="flex flex-wrap gap-1 rounded-full border border-border bg-card p-1 text-xs font-semibold"
      >
        {tabs.map((tab) => {
          const selected = tab.id === selectedTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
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
                  ? "rounded-full bg-brand px-3 py-1.5 text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                  : "rounded-full px-3 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              }
            >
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
            <BedClassificationSummaryCard
              summary={summary.bedSummary}
              vertical={vertical}
            />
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
          <StaffingSummaryCard
            summary={staffing.summary}
            onIncludeDepartment={staffing.onIncludeDepartment}
            onRemoveDepartment={staffing.onRemoveDepartment}
            onSetLineCount={staffing.onSetLineCount}
            onResetLine={staffing.onResetLine}
            onResetDepartment={staffing.onResetDepartment}
            onResetAll={staffing.onResetAll}
          />
        ) : null}

        {selectedTab === "design" && designRequirementSummary ? (
          <DesignRequirementSummaryCard
            summary={designRequirementSummary}
            disclaimer={designRequirementDisclaimer}
          />
        ) : null}

        {selectedTab === "ipc" && infectionControlSummary ? (
          <InfectionControlSummaryCard
            summary={infectionControlSummary}
            disclaimer={infectionControlDisclaimer}
          />
        ) : null}

        {selectedTab === "glossary" ? (
          <GlossaryCard
            includeInfectionControl={Boolean(infectionControlSummary)}
            includeDesignRequirements={Boolean(designRequirementSummary)}
          />
        ) : null}
      </div>
    </div>
  );
}
