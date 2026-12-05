import { Badge } from "@/components/badge";
import { GlossaryTerm } from "@/components/ui/glossary-term";
import { formatArea } from "@/lib/format";
import type { SiteSummary } from "@/lib/planner";

import { SummaryCard } from "./summary-card";
import { SummaryStat } from "./summary-stat";

type SiteCapacitySummaryCardProps = {
  summary: SiteSummary;
};

export function SiteCapacitySummaryCard({
  summary,
}: SiteCapacitySummaryCardProps) {
  const status = summary.isOverLimit
    ? { variant: "crit" as const, label: "Over allowance" }
    : !summary.isConfigured
      ? { variant: "warn" as const, label: "Set site limits" }
      : { variant: "good" as const, label: "Within allowance" };
  const barWidth = Math.min(summary.utilizationPct, 100);

  return (
    <SummaryCard title="Site capacity">
      <div className="mt-3 flex items-center justify-between gap-2">
        <Badge variant={status.variant}>{status.label}</Badge>
        <span className="text-xs text-muted-foreground">
          {summary.utilizationPct.toFixed(0)}% used
        </span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full ${
            summary.isOverLimit ? "bg-crit" : "bg-brand"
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
            <GlossaryTerm term="allowedBuildingArea">Allowed</GlossaryTerm>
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
            <GlossaryTerm term="totalAllowedArea">Total allowed</GlossaryTerm>
          }
          value={formatArea(summary.totalAllowedAreaSqm)}
        />
        <SummaryStat
          label={<GlossaryTerm term="plannedGfa">Planned GFA</GlossaryTerm>}
          value={formatArea(summary.plannedGfaSqm)}
        />
        <SummaryStat
          label={
            summary.isOverLimit ? (
              "Over by"
            ) : (
              <GlossaryTerm term="remainingGfa">Remaining</GlossaryTerm>
            )
          }
          value={formatArea(
            summary.isOverLimit
              ? summary.overLimitAreaSqm
              : summary.remainingGfaSqm,
          )}
        />
      </dl>

      <div className="mt-4 space-y-1 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
        <p>
          <GlossaryTerm term="totalBuiltArea">Total built area</GlossaryTerm>:{" "}
          <span className="font-semibold text-foreground">
            {formatArea(summary.totalBuiltAreaSqm)}
          </span>
        </p>
        <p>
          <GlossaryTerm term="netRoomArea">Net room area</GlossaryTerm>:{" "}
          <span className="font-semibold text-foreground">
            {formatArea(summary.netRoomAreaSqm)}
          </span>
        </p>
        <p>
          <GlossaryTerm term="allowedBuildingArea">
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
          · GFA-counted: {summary.gfaFloorCount} · Parking:{" "}
          {summary.parkingFloorCount}
          {summary.basementFloorCount > 0
            ? ` · Basement: ${summary.basementFloorCount}`
            : ""}
        </p>
      </div>
    </SummaryCard>
  );
}
