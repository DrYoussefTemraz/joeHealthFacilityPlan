import type {
  BuildingSummary,
  ServiceSummary,
  SiteSummary,
} from "@/lib/planner";

import { AssetCategorySummaryCard } from "./asset-category-summary-card";
import { BuildingSummaryCard } from "./building-summary-card";
import { GlossaryCard } from "./glossary-card";
import { ServiceSummaryCard } from "./service-summary-card";
import { SiteCapacitySummaryCard } from "./site-capacity-summary-card";
import { UtilitySummaryCard } from "./utility-summary-card";

type PlannerSummaryProps = {
  summary: BuildingSummary;
  siteSummary: SiteSummary;
  serviceSummary?: ServiceSummary;
};

export function PlannerSummary({
  summary,
  siteSummary,
  serviceSummary,
}: PlannerSummaryProps) {
  return (
    <div className="space-y-4">
      <SiteCapacitySummaryCard summary={siteSummary} />
      <BuildingSummaryCard summary={summary} />
      {serviceSummary ? <ServiceSummaryCard summary={serviceSummary} /> : null}
      <AssetCategorySummaryCard categories={summary.categories} />
      <UtilitySummaryCard utilities={summary.utilities} />
      <GlossaryCard />
    </div>
  );
}
