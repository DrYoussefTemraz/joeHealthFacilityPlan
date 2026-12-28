"use client";

import { useState, type ReactNode } from "react";

import { Icon } from "@/components/icons";
import type { IconName } from "@/lib/types";

type ReviewTab = "summary" | "bom" | "services" | "action-plan";

type ReviewStepProps = {
  summaryPanel: ReactNode;
  billOfMaterialsPanel: ReactNode;
  serviceSchedulePanel?: ReactNode;
  actionPlanPanel: ReactNode;
  /** Viewer has at least one allowed summary tab. */
  showSummary?: boolean;
  /** Viewer may view or export the action plan. */
  showActionPlan?: boolean;
};

export function ReviewStep({
  summaryPanel,
  billOfMaterialsPanel,
  serviceSchedulePanel,
  actionPlanPanel,
  showSummary = true,
  showActionPlan = true,
}: ReviewStepProps) {
  const tabs: Array<{ id: ReviewTab; label: string; icon: IconName }> = [
    ...(showSummary
      ? [{ id: "summary" as const, label: "Summary", icon: "clipboard" as const }]
      : []),
    { id: "bom", label: "Bill of materials", icon: "package" },
    ...(serviceSchedulePanel
      ? [{ id: "services" as const, label: "Service schedule", icon: "calendar" as const }]
      : []),
    ...(showActionPlan
      ? [{ id: "action-plan" as const, label: "Action plan", icon: "flow" as const }]
      : []),
  ];
  const [activeTab, setActiveTab] = useState<ReviewTab>(
    tabs[0]?.id ?? "bom",
  );
  const selectedTab = tabs.some((tab) => tab.id === activeTab)
    ? activeTab
    : (tabs[0]?.id ?? "bom");

  return (
    <div>
      <div
        role="tablist"
        aria-label="Plan review sections"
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
              aria-controls="review-panel"
              id={`review-tab-${tab.id}`}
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
                  ? "inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1.5 text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                  : "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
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
        id="review-panel"
        aria-labelledby={`review-tab-${selectedTab}`}
        tabIndex={0}
        className="mt-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        {selectedTab === "summary" ? (
          <div id="summary" className="scroll-mt-48">
            {summaryPanel}
          </div>
        ) : null}
        {selectedTab === "bom" ? (
          <div className="[&>section]:mt-0">{billOfMaterialsPanel}</div>
        ) : null}
        {selectedTab === "services" ? (
          <div className="[&>section]:mt-0">{serviceSchedulePanel}</div>
        ) : null}
        {selectedTab === "action-plan" ? (
          <div className="[&>section]:mt-0">{actionPlanPanel}</div>
        ) : null}
      </div>
    </div>
  );
}
