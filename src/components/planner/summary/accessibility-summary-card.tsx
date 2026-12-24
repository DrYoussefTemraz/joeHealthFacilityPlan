import { Badge } from "@/components/badge";
import type {
  AccessibilityCheckStatus,
  AccessibilitySummary,
} from "@/lib/types";

import { SummaryCard } from "./summary-card";
import { SummaryStat } from "./summary-stat";

const checkVariants: Record<
  AccessibilityCheckStatus,
  { variant: "good" | "neutral" | "warn" | "crit"; label: string }
> = {
  ok: { variant: "good", label: "OK" },
  recommend: { variant: "neutral", label: "Recommend" },
  attention: { variant: "warn", label: "Attention" },
};

type AccessibilitySummaryCardProps = {
  summary: AccessibilitySummary;
};

export function AccessibilitySummaryCard({
  summary,
}: AccessibilitySummaryCardProps) {
  return (
    <SummaryCard title="Bathrooms & accessibility" icon="accessibility">
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <SummaryStat label="Rooms" value={summary.roomCount} />
        <SummaryStat
          label="Rooms with a bathroom"
          value={summary.roomsWithBathroomCount}
        />
        <SummaryStat label="Ensuite rooms" value={summary.ensuiteRoomCount} />
        <SummaryStat
          label="Rooms without a bathroom"
          value={summary.roomsWithoutBathroomCount}
        />
        <SummaryStat
          label="Accessible rooms"
          value={summary.accessibleRoomCount}
        />
        <SummaryStat
          label="Accessible bathrooms"
          value={summary.accessibleBathroomCount}
        />
        <SummaryStat
          label="Accessible restroom blocks"
          value={summary.accessibleRestroomBlockCount}
        />
        <SummaryStat
          label="Accessible parking bays"
          value={`${summary.accessibleParkingSpaces} / ${summary.recommendedAccessibleParkingSpaces}`}
        />
      </dl>

      <ul className="mt-4 space-y-2">
        {summary.checks.map((check) => {
          const display = checkVariants[check.status];
          return (
            <li
              key={check.id}
              className="rounded-xl border border-border bg-background p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">{check.label}</p>
                <Badge variant={display.variant}>{display.label}</Badge>
              </div>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {check.detail}
              </p>
            </li>
          );
        })}
      </ul>
    </SummaryCard>
  );
}
