import { GlossaryTerm } from "@/components/ui/glossary-term";
import { AssetPrice } from "@/components/ui/price";
import { formatArea } from "@/lib/format";
import type { BuildingSummary } from "@/lib/planner";

import { SummaryCard } from "./summary-card";
import { SummaryStat } from "./summary-stat";

type BuildingSummaryCardProps = {
  summary: BuildingSummary;
};

export function BuildingSummaryCard({ summary }: BuildingSummaryCardProps) {
  return (
    <SummaryCard title="Building summary">
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <SummaryStat label="Floors" value={summary.floorCount} />
        <SummaryStat label="Rooms" value={summary.roomCount} />
        <SummaryStat label="Beds" value={summary.patientBeds} />
        <SummaryStat
          label={<GlossaryTerm term="netRoomArea">Net room area</GlossaryTerm>}
          value={formatArea(summary.areaSqm)}
        />
      </dl>

      <div className="mt-4 rounded-xl bg-brand-soft p-3">
        <p className="text-xs font-medium text-muted-foreground">
          Estimated asset cost
        </p>
        <p className="mt-1 text-xl font-semibold">
          <AssetPrice cents={summary.assetCostCents} />
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {summary.assetQuantity}{" "}
          {summary.assetQuantity === 1 ? "item" : "items"} across all rooms
        </p>
      </div>
    </SummaryCard>
  );
}
