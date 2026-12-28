"use client";

import { plannerBedLabels } from "@/components/labels";
import { Icon } from "@/components/icons";
import { AssetPrice } from "@/components/ui/price";
import { Button } from "@/components/ui/button";
import { formatArea } from "@/lib/format";
import { getVerticalFeatures } from "@/lib/planner";
import type { BuildingSummary, SiteSummary } from "@/lib/planner";
import type { PlannerVertical } from "@/lib/types";

import { formatRemainingSteps } from "./planner-steps";

type PlannerPulseProps = {
  summary: BuildingSummary;
  siteSummary: SiteSummary;
  vertical: PlannerVertical;
  remainingCount: number;
  canOpenSummary?: boolean;
  canContinue?: boolean;
  onOpenSummary: () => void;
  onContinue: () => void;
};

export function PlannerPulse({
  summary,
  siteSummary,
  vertical,
  remainingCount,
  canOpenSummary = true,
  canContinue = true,
  onOpenSummary,
  onContinue,
}: PlannerPulseProps) {
  const bedLabels = plannerBedLabels[vertical];
  const features = getVerticalFeatures(vertical);
  const headlineCapacity = features.studentSeats
    ? summary.studentSeats
    : summary.includedBeds;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
      <div className="min-w-16">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <Icon
            name={features.studentSeats ? "graduation-cap" : "bed"}
            className="size-3.5 text-brand"
          />
          {bedLabels.included}
        </p>
        <p className="mt-0.5 text-lg font-semibold tabular-nums">
          {headlineCapacity}
        </p>
      </div>
      <div className="min-w-24">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <Icon name="grid" className="size-3.5 text-brand" />
          Net room area
        </p>
        <p className="mt-0.5 text-sm font-semibold tabular-nums">
          {formatArea(summary.areaSqm)}
        </p>
      </div>
      <div className="min-w-24">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <Icon name="budget" className="size-3.5 text-brand" />
          Estimated asset cost
        </p>
        <p className="mt-0.5 text-sm font-semibold tabular-nums">
          <AssetPrice cents={summary.assetCostCents} />
        </p>
      </div>
      <div className="min-w-20">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <Icon name="map" className="size-3.5 text-brand" />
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
            {canContinue ? (
              <Button variant="ghost" size="sm" onClick={onContinue}>
                Continue
              </Button>
            ) : null}
          </>
        ) : (
          <span className="rounded-full bg-good-soft px-2.5 py-1 text-xs font-semibold text-good">
            All steps complete
          </span>
        )}
        {canOpenSummary ? (
          <Button variant="secondary" size="sm" onClick={onOpenSummary}>
            Plan summary
          </Button>
        ) : null}
      </div>
    </div>
  );
}
