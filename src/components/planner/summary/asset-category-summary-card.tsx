import { Icon } from "@/components/icons";
import { assetCategoryLabels } from "@/components/labels";
import { AssetPrice } from "@/components/ui/price";
import type { AssetCategoryBreakdown } from "@/lib/planner";

import { assetCategoryIcons } from "../planner-icons";
import { SummaryCard } from "./summary-card";

type AssetCategorySummaryCardProps = {
  categories: AssetCategoryBreakdown[];
};

export function AssetCategorySummaryCard({
  categories,
}: AssetCategorySummaryCardProps) {
  return (
    <SummaryCard title="By category" icon="grid">
      <ul className="mt-3 space-y-2.5 text-xs">
        {categories.map((category) => (
          <li
            key={category.category}
            className="flex items-baseline justify-between gap-3"
          >
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="grid size-6 shrink-0 place-items-center rounded-md bg-muted">
                <Icon
                  name={assetCategoryIcons[category.category]}
                  className="size-3.5"
                />
              </span>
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
