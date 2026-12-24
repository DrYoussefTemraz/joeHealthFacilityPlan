import { plannerBedLabels } from "@/components/labels";
import { GlossaryTerm } from "@/components/ui/glossary-term";
import { AssetPrice } from "@/components/ui/price";
import { formatArea } from "@/lib/format";
import { getVerticalFeatures } from "@/lib/planner";
import type { BuildingSummary } from "@/lib/planner";
import type { PlannerVertical } from "@/lib/types";

import { SummaryCard } from "./summary-card";
import { SummaryStat } from "./summary-stat";

type BuildingSummaryCardProps = {
  summary: BuildingSummary;
  vertical: PlannerVertical;
};

export function BuildingSummaryCard({
  summary,
  vertical,
}: BuildingSummaryCardProps) {
  const bedLabels = plannerBedLabels[vertical];
  const features = getVerticalFeatures(vertical);

  return (
    <SummaryCard title="Building summary" icon="building">
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <SummaryStat label="Floors" value={summary.floorCount} />
        <SummaryStat label="Rooms" value={summary.roomCount} />
        <SummaryStat
          label={bedLabels.included}
          value={features.studentSeats ? summary.studentSeats : summary.includedBeds}
        />
        <SummaryStat
          label={<GlossaryTerm term="netRoomArea">Net room area</GlossaryTerm>}
          value={formatArea(summary.areaSqm)}
        />
      </dl>
      {features.studentSeats ? (
        <p className="mt-3 text-xs text-muted-foreground">
          {summary.roomsWithSeats}{" "}
          {summary.roomsWithSeats === 1 ? "room has" : "rooms have"} student
          seats
        </p>
      ) : summary.allBedSpaces !== summary.includedBeds ? (
        <p className="mt-3 text-xs text-muted-foreground">
          {bedLabels.all}: {summary.allBedSpaces} ·{" "}
          {summary.allBedSpaces - summary.includedBeds} shown separately
        </p>
      ) : null}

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
