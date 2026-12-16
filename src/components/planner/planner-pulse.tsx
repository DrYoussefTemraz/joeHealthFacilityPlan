"use client";

import { plannerBedLabels } from "@/components/labels";
import { AssetPrice } from "@/components/ui/price";
import { Button } from "@/components/ui/button";
import { formatArea } from "@/lib/format";
import type { BuildingSummary, SiteSummary } from "@/lib/planner";
import type { PlannerVertical } from "@/lib/types";

import { formatRemainingSteps } from "./planner-steps";

type PlannerPulseProps = {
  summary: BuildingSummary;
  siteSummary: SiteSummary;
  vertical: PlannerVertical;
  remainingCount: number;
  onOpenSummary: () => void;
  onContinue: () => void;
};

export function PlannerPulse({
  summary,
  siteSummary,
  vertical,
  remainingCount,
  onOpenSummary,
  onContinue,
}: PlannerPulseProps) {
  const bedLabels = plannerBedLabels[vertical];

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
      <div className="min-w-16">
        <p className="text-[11px] font-medium text-muted-foreground">
          {bedLabels.included}
        </p>
        <p className="mt-0.5 text-lg font-semibold tabular-nums">
          {summary.includedBeds}
        </p>
      </div>
      <div className="min-w-24">
        <p className="text-[11px] font-medium text-muted-foreground">
          Net room area
        </p>
        <p className="mt-0.5 text-sm font-semibold tabular-nums">
          {formatArea(summary.areaSqm)}
        </p>
      </div>
      <div className="min-w-24">
        <p className="text-[11px] font-medium text-muted-foreground">
          Estimated asset cost
        </p>
        <p className="mt-0.5 text-sm font-semibold tabular-nums">
          <AssetPrice cents={summary.assetCostCents} />
        </p>
      </div>
      <div className="min-w-20">
        <p className="text-[11px] font-medium text-muted-foreground">
          Site allowance
        </p>
        <p className="mt-0.5 text-sm font-semibold tabular-nums">
          {siteSummary.isConfigured
            ? formatArea(siteSummary.totalAllowedBuildingAreaSqm)
            : "Not set"}
        </p>
      </div>
      <div className="ml-auto flex items-center gap-2">
        {remainingCount > 0 ? (
          <>
            <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
              {formatRemainingSteps(remainingCount)}
            </span>
            <Button variant="ghost" size="sm" onClick={onContinue}>
              Continue
            </Button>
          </>
        ) : (
          <span className="rounded-full bg-good-soft px-2.5 py-1 text-xs font-semibold text-good">
            All steps complete
          </span>
        )}
        <Button variant="secondary" size="sm" onClick={onOpenSummary}>
          Plan summary
        </Button>
      </div>
    </div>
  );
}
