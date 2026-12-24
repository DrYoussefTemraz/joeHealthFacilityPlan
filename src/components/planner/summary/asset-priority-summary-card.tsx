import { GlossaryTerm } from "@/components/ui/glossary-term";
import { AssetPrice } from "@/components/ui/price";
import type { AssetPriorityBreakdown } from "@/lib/planner";

import { AssetPriorityBadge } from "../assets/priority-badge";
import { SummaryCard } from "./summary-card";

type AssetPrioritySummaryCardProps = {
  priorities: AssetPriorityBreakdown[];
};

export function AssetPrioritySummaryCard({
  priorities,
}: AssetPrioritySummaryCardProps) {
  return (
    <SummaryCard title="By setup priority" icon="list">
      <p className="mt-1 text-xs text-muted-foreground">
        <GlossaryTerm term="setupPriority">Setup priority</GlossaryTerm>{" "}
        shows delivery order. Category defaults and item overrides resolve to
        one effective priority per item.
      </p>
      <ul className="mt-3 space-y-2.5 text-xs">
        {priorities.map((priority) => (
          <li
            key={priority.priority}
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2">
              <AssetPriorityBadge priority={priority.priority} />
              <span className="text-muted-foreground">
                {priority.quantity} unit{priority.quantity === 1 ? "" : "s"}
              </span>
            </span>
            <AssetPrice
              cents={priority.costCents}
              className="shrink-0 font-medium"
            />
          </li>
        ))}
      </ul>
    </SummaryCard>
  );
}
