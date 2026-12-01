import type { BuildingSummary, ServiceSummary } from "@/lib/planner";

import { AssetCategorySummaryCard } from "./asset-category-summary-card";
import { BuildingSummaryCard } from "./building-summary-card";
import { ServiceSummaryCard } from "./service-summary-card";
import { UtilitySummaryCard } from "./utility-summary-card";

type PlannerSummaryProps = {
  summary: BuildingSummary;
  serviceSummary?: ServiceSummary;
};

export function PlannerSummary({
  summary,
  serviceSummary,
}: PlannerSummaryProps) {
  return (
    <div className="space-y-4">
      <BuildingSummaryCard summary={summary} />
      {serviceSummary ? <ServiceSummaryCard summary={serviceSummary} /> : null}
      <AssetCategorySummaryCard categories={summary.categories} />
      <UtilitySummaryCard utilities={summary.utilities} />
    </div>
  );
}
