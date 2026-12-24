import { Badge } from "@/components/badge";
import {
  bedClassGroupLabels,
  plannerBedLabels,
} from "@/components/labels";
import {
  BED_CLASS_GROUPS,
  formatBedCount,
  type BedSummary,
} from "@/lib/planner";
import type { BedClassGroup, PlannerVertical } from "@/lib/types";

import { SummaryCard } from "./summary-card";
import { SummaryStat } from "./summary-stat";

type BedClassificationSummaryCardProps = {
  summary: BedSummary;
  vertical: PlannerVertical;
};

export function BedClassificationSummaryCard({
  summary,
  vertical,
}: BedClassificationSummaryCardProps) {
  const bedLabels = plannerBedLabels[vertical];
  const includedGroups = BED_CLASS_GROUPS.map((group) => ({
    group,
    rows: summary.byClass.filter(
      (row) => row.group === group && row.included,
    ),
  })).filter((entry) => entry.rows.length > 0);
  const excludedGroups = BED_CLASS_GROUPS.map((group) => ({
    group,
    rows: summary.byClass.filter(
      (row) =>
        row.group === group && !row.included && row.bedClassId !== null,
    ),
  })).filter((entry) => entry.rows.length > 0);

  return (
    <SummaryCard title="Bed classification" icon="bed">
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <SummaryStat label={bedLabels.included} value={summary.includedBeds} />
        <SummaryStat label={bedLabels.all} value={summary.allBedSpaces} />
      </dl>

      {summary.allBedSpaces === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          No beds or bed spaces have been added to the plan yet.
        </p>
      ) : null}

      {includedGroups.length > 0 ? (
        <div className="mt-4 space-y-3">
          {includedGroups.map((entry) => (
            <BedGroup
              key={entry.group}
              group={entry.group}
              rows={entry.rows}
            />
          ))}
        </div>
      ) : null}

      {excludedGroups.length > 0 || summary.unclassifiedBeds > 0 ? (
        <div className="mt-5 border-t border-border pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Shown separately
            </h3>
            <Badge variant="neutral">Not in the headline bed total</Badge>
          </div>
          <div className="mt-3 space-y-3">
            {excludedGroups.map((entry) => (
              <BedGroup
                key={entry.group}
                group={entry.group}
                rows={entry.rows}
              />
            ))}
            {summary.unclassifiedBeds > 0 ? (
              <div className="rounded-xl border border-warn/40 bg-warn-soft px-3 py-2 text-xs text-foreground">
                <p className="font-medium">
                  {summary.unclassifiedBeds} unclassified{" "}
                  {summary.unclassifiedBeds === 1 ? "bed" : "beds"}
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  Choose a bed class in the room settings so these beds appear
                  in the classification.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <p className="mt-4 text-xs leading-5 text-muted-foreground">
        Bed classes and inclusion follow the admin catalogue. Counts are
        preliminary planning figures, not licensed-bed or clinical guidance.
      </p>
    </SummaryCard>
  );
}

function BedGroup({
  group,
  rows,
}: {
  group: BedClassGroup;
  rows: BedSummary["byClass"];
}) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {bedClassGroupLabels[group]}
        </h3>
        <span className="text-xs font-medium tabular-nums text-muted-foreground">
          {total}
        </span>
      </div>
      <dl className="mt-1.5 space-y-1">
        {rows.map((row) => (
          <div
            key={row.bedClassId ?? row.name}
            className="flex items-baseline justify-between gap-3 text-sm"
          >
            <dt className="min-w-0 text-foreground">{row.name}</dt>
            <dd className="shrink-0 font-medium tabular-nums text-foreground">
              {formatBedCount(row.count, row.unitLabel)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
