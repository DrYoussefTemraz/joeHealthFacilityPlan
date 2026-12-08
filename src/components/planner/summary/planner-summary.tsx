"use client";

import { useState } from "react";

import type {
  BuildingSummary,
  ServiceSummary,
  SiteSummary,
} from "@/lib/planner";
import type { InfectionControlSummary } from "@/lib/types";

import { AssetCategorySummaryCard } from "./asset-category-summary-card";
import { AssetPrioritySummaryCard } from "./asset-priority-summary-card";
import { BuildingSummaryCard } from "./building-summary-card";
import { GlossaryCard } from "./glossary-card";
import { InfectionControlSummaryCard } from "./infection-control-summary-card";
import { ServiceSummaryCard } from "./service-summary-card";
import { SiteCapacitySummaryCard } from "./site-capacity-summary-card";
import { UtilitySummaryCard } from "./utility-summary-card";

type PlannerSummaryProps = {
  summary: BuildingSummary;
  siteSummary: SiteSummary;
  serviceSummary?: ServiceSummary;
  infectionControlSummary?: InfectionControlSummary;
  infectionControlDisclaimer?: string;
};

type SummaryTab = "capacity" | "costs" | "services" | "ipc" | "glossary";

export function PlannerSummary({
  summary,
  siteSummary,
  serviceSummary,
  infectionControlSummary,
  infectionControlDisclaimer = "",
}: PlannerSummaryProps) {
  const [activeTab, setActiveTab] = useState<SummaryTab>("capacity");
  const tabs: Array<{ id: SummaryTab; label: string }> = [
    { id: "capacity", label: "Capacity" },
    { id: "costs", label: "Costs" },
    ...(serviceSummary
      ? [{ id: "services" as const, label: "Services" }]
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
              aria-controls={`summary-panel-${tab.id}`}
              id={`summary-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={
                selected
                  ? "rounded-full bg-brand px-3 py-1.5 text-brand-foreground"
                  : "rounded-full px-3 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              }
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`summary-panel-${selectedTab}`}
        aria-labelledby={`summary-tab-${selectedTab}`}
        className="space-y-4"
      >
        {selectedTab === "capacity" ? (
          <>
            <SiteCapacitySummaryCard summary={siteSummary} />
            <BuildingSummaryCard summary={summary} />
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

        {selectedTab === "ipc" && infectionControlSummary ? (
          <InfectionControlSummaryCard
            summary={infectionControlSummary}
            disclaimer={infectionControlDisclaimer}
          />
        ) : null}

        {selectedTab === "glossary" ? <GlossaryCard /> : null}
      </div>
    </div>
  );
}
