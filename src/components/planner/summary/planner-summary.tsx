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
import type {
  AccessibilitySummary,
  DesignRequirementSummary,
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
import { GlossaryCard } from "./glossary-card";
import { InfectionControlSummaryCard } from "./infection-control-summary-card";
import { ServiceSummaryCard } from "./service-summary-card";
import { SiteCapacitySummaryCard } from "./site-capacity-summary-card";
import { StaffingSummaryCard } from "./staffing-summary-card";
import { UniversityCoverageCard } from "./university-coverage-card";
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
  accessibilitySummary?: AccessibilitySummary;
  universityFields?: UniversityField[];
  universityCoverage?: UniversityCoverageSummary;
  onToggleUniversityProgram?: (programId: string) => void;
  onAddUniversityRoom?: (templateId: string) => void;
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
  | "specialties"
  | "accessibility"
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
  accessibilitySummary,
  universityFields,
  universityCoverage,
  onToggleUniversityProgram,
  onAddUniversityRoom,
  idPrefix = "summary",
}: PlannerSummaryProps) {
  const [activeTab, setActiveTab] = useState<SummaryTab>("capacity");
  const features = getVerticalFeatures(vertical);
  const tabs: Array<{ id: SummaryTab; label: string; icon: IconName }> = [
    { id: "capacity", label: "Capacity", icon: "gauge" },
    { id: "costs", label: "Costs", icon: "budget" },
    ...(serviceSummary
      ? [{ id: "services" as const, label: "Services", icon: "stethoscope" as const }]
      : []),
    ...(staffing
      ? [{ id: "hr" as const, label: "HR", icon: "users" as const }]
      : []),
    ...(designRequirementSummary
      ? [{ id: "design" as const, label: "Design", icon: "blueprint" as const }]
      : []),
    ...(infectionControlSummary
      ? [{ id: "ipc" as const, label: "IPC", icon: "shield" as const }]
      : []),
    ...(universityCoverage && universityFields && onToggleUniversityProgram
      ? [
          {
            id: "specialties" as const,
            label: "Specialties & labs",
            icon: "graduation-cap" as const,
          },
        ]
      : []),
    ...(accessibilitySummary
      ? [
          {
            id: "accessibility" as const,
            label: "Accessibility",
            icon: "accessibility" as const,
          },
        ]
      : []),
    { id: "glossary", label: "Glossary", icon: "book-open" },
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

        {selectedTab === "specialties" &&
        universityCoverage &&
        universityFields &&
        onToggleUniversityProgram ? (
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
            includeDesignRequirements={Boolean(designRequirementSummary)}
          />
        ) : null}
      </div>
    </div>
  );
}
