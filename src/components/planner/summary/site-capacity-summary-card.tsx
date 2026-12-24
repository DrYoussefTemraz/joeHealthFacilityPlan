import { Badge } from "@/components/badge";
import { GlossaryTerm } from "@/components/ui/glossary-term";
import { formatArea } from "@/lib/format";
import type { SiteSummary } from "@/lib/planner";

import { SummaryCard } from "./summary-card";
import { SummaryStat } from "./summary-stat";

type SiteCapacitySummaryCardProps = {
  summary: SiteSummary;
};

function formatPercentValue(value: number): string {
  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
  }).format(value)}%`;
}

export function SiteCapacitySummaryCard({
  summary,
}: SiteCapacitySummaryCardProps) {
  const status = !summary.isConfigured
    ? { variant: "warn" as const, label: "Set site limits" }
    : summary.isOverLimit
      ? { variant: "crit" as const, label: "Over limits" }
      : { variant: "good" as const, label: "Within limits" };
  const isBuildingAreaConfigured = summary.allowedBuildingAreaSqm > 0;
  const barWidth = isBuildingAreaConfigured
    ? Math.min(summary.utilizationPct, 100)
    : 0;
  const capacityLabel = !isBuildingAreaConfigured ? (
    "Remaining"
  ) : summary.isOverBuildingArea ? (
    "Over by"
  ) : (
    <GlossaryTerm term="remainingBuildingArea">Remaining</GlossaryTerm>
  );
  const capacityValue = !isBuildingAreaConfigured
    ? "—"
    : formatArea(
        summary.isOverBuildingArea
          ? summary.overBuildingAreaSqm
          : summary.remainingBuildingAreaSqm,
      );

  return (
    <SummaryCard title="Site capacity" icon="map">
      <div className="mt-3 flex items-center justify-between gap-2">
        <Badge variant={status.variant}>{status.label}</Badge>
        <span className="text-xs text-muted-foreground">
          {isBuildingAreaConfigured
            ? summary.isOverBuildingArea
              ? `${summary.utilizationPct.toFixed(0)}% of allowance · over`
              : `${summary.utilizationPct.toFixed(0)}% of allowance used`
            : "Set allowed floors to check capacity"}
        </span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full ${
            isBuildingAreaConfigured && summary.isOverBuildingArea
              ? "bg-crit"
              : "bg-brand"
          }`}
          style={{ width: `${barWidth}%` }}
        />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <SummaryStat
          label={<GlossaryTerm term="landArea">Land</GlossaryTerm>}
          value={formatArea(summary.landAreaSqm)}
        />
        <SummaryStat
          label={
            <GlossaryTerm term="footprintPercent">Foot Print</GlossaryTerm>
          }
          value={formatPercentValue(summary.footprintPercent)}
        />
        <SummaryStat
          label={
            <GlossaryTerm term="footprintArea">Foot Print area</GlossaryTerm>
          }
          value={formatArea(summary.footprintAreaSqm)}
        />
        <SummaryStat
          label={
            <GlossaryTerm term="allowedFloorCount">Allowed floors</GlossaryTerm>
          }
          value={summary.allowedFloorCount}
        />
        <SummaryStat
          label={
            <GlossaryTerm term="governmentTotalBuildingArea">
              Government total
            </GlossaryTerm>
          }
          value={formatArea(summary.allowedBuildingAreaSqm)}
        />
        <SummaryStat
          label={
            <GlossaryTerm term="futureExtension">Extension</GlossaryTerm>
          }
          value={formatArea(summary.futureExtensionAreaSqm)}
        />
        <SummaryStat
          label={
            <GlossaryTerm term="totalAllowedBuildingArea">
              Total allowed
            </GlossaryTerm>
          }
          value={formatArea(summary.totalAllowedBuildingAreaSqm)}
        />
        <SummaryStat
          label={
            <GlossaryTerm term="deductibleBuildingArea">
              Counted area
            </GlossaryTerm>
          }
          value={formatArea(summary.deductibleBuildingAreaSqm)}
        />
        <SummaryStat
          label={
            <GlossaryTerm term="excludedBuildingArea">
              Parking + basement
            </GlossaryTerm>
          }
          value={formatArea(summary.excludedBuildingAreaSqm)}
        />
        <SummaryStat
          label={
            <GlossaryTerm term="totalBuildingArea">
              Total building area
            </GlossaryTerm>
          }
          value={formatArea(summary.totalBuildingAreaSqm)}
        />
        {summary.externalOxygenAreaSqm > 0 ? (
          <SummaryStat
            label="External oxygen compound"
            value={formatArea(summary.externalOxygenAreaSqm)}
          />
        ) : null}
        <SummaryStat label={capacityLabel} value={capacityValue} />
      </dl>

      <div className="mt-4 space-y-1 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
        <p>
          <GlossaryTerm term="netRoomArea">Net room area</GlossaryTerm>:{" "}
          <span className="font-semibold text-foreground">
            {formatArea(summary.netRoomAreaSqm)}
          </span>
        </p>
        <p>
          <GlossaryTerm term="unallocatedArea">Unallocated area</GlossaryTerm>:{" "}
          <span className="font-semibold tabular-nums text-foreground">
            {summary.unallocatedAreaSqm === null
              ? "—"
              : formatArea(summary.unallocatedAreaSqm)}
          </span>
        </p>
        {summary.unallocatedAreaSqm === null ? (
          <p>Set floor layout areas to calculate unallocated area.</p>
        ) : null}
        {summary.unallocatedAreaSqm !== null &&
        summary.unallocatedAreaSqm <= 0.5 &&
        summary.overAllocatedAreaSqm <= 0.5 &&
        summary.netRoomAreaSqm > 0 ? (
          <p>
            The total building area equals net room area. Increase it to include
            non-room and unplanned space.
          </p>
        ) : null}
        {summary.overAllocatedAreaSqm > 0.5 ? (
          <p className="font-medium text-warn">
            Room area exceeds total building area by{" "}
            {formatArea(summary.overAllocatedAreaSqm)}.
          </p>
        ) : null}
        <p>
          <GlossaryTerm term="governmentTotalBuildingArea">
            Base allowance
          </GlossaryTerm>
          : {formatArea(summary.baseUsedAreaSqm)} used ·{" "}
          {formatArea(summary.remainingBaseAreaSqm)} left
        </p>
        <p>
          <GlossaryTerm term="futureExtension">Extension</GlossaryTerm>:{" "}
          {formatArea(summary.extensionUsedAreaSqm)} used ·{" "}
          {formatArea(summary.remainingExtensionAreaSqm)} left
        </p>
        <p>
          Floors:{" "}
          <span className="font-semibold text-foreground">
            {summary.floorCount}
          </span>{" "}
          · Parking: {summary.parkingFloorCount}
          {summary.basementFloorCount > 0
            ? ` · Basement: ${summary.basementFloorCount}`
            : ""}
        </p>
        <p
          className={
            summary.isOverFootprint ? "font-medium text-crit" : undefined
          }
        >
          <GlossaryTerm term="footprintArea">
            Floors over Foot Print
          </GlossaryTerm>
          :{" "}
          <span className="font-semibold">
            {summary.floorsOverFootprintCount}
          </span>{" "}
          of {summary.countedFloorCount} ground/upper floors
        </p>
        {summary.isOverLandArea ? (
          <p className="font-medium text-crit">
            Parking or basement floors exceed the land area by{" "}
            {formatArea(summary.overLandAreaSqm)} on{" "}
            {summary.floorsOverLandAreaCount}{" "}
            {summary.floorsOverLandAreaCount === 1 ? "floor" : "floors"}.
          </p>
        ) : null}
        <p>
          Parking and basement floors are not deducted from the government
          allowance and may use the full land area.
        </p>
        {summary.externalOxygenAreaSqm > 0 ? (
          <p>
            The external oxygen compound ({formatArea(summary.externalOxygenAreaSqm)}) is
            included in total building area but is not deducted from the
            government allowance.
          </p>
        ) : null}
        <p>
          Largest floor layout:{" "}
          <span className="font-semibold text-foreground">
            {formatArea(summary.maxFloorLayoutAreaSqm)}
          </span>
        </p>
      </div>
    </SummaryCard>
  );
}
