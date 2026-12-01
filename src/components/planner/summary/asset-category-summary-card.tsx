import { assetCategoryLabels } from "@/components/labels";
import { AssetPrice } from "@/components/ui/price";
import type { AssetCategoryBreakdown } from "@/lib/planner";

import { SummaryCard } from "./summary-card";

type AssetCategorySummaryCardProps = {
  categories: AssetCategoryBreakdown[];
};

export function AssetCategorySummaryCard({
  categories,
}: AssetCategorySummaryCardProps) {
  return (
    <SummaryCard title="By category">
      <ul className="mt-3 space-y-2.5 text-xs">
        {categories.map((category) => (
          <li
            key={category.category}
            className="flex items-baseline justify-between gap-3"
          >
            <span className="text-muted-foreground">
              {assetCategoryLabels[category.category]}{" "}
              <span className="font-medium text-foreground">
                ({category.quantity})
              </span>
            </span>
            <AssetPrice
              cents={category.costCents}
              className="shrink-0 font-medium"
            />
          </li>
        ))}
      </ul>
    </SummaryCard>
  );
}
