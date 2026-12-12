"use client";

import { Button } from "@/components/ui/button";
import type { RecommendedAssetView } from "@/lib/planner";

type RecommendedAssetsProps = {
  items: RecommendedAssetView[];
  onAddRecommended: () => void;
  onAddRecommendedItem: (assetId: string, quantity: number) => void;
};

export function RecommendedAssets({
  items,
  onAddRecommended,
  onAddRecommendedItem,
}: RecommendedAssetsProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold">Recommended for this room</p>
        <Button size="sm" onClick={onAddRecommended}>
          Add full setup
        </Button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {items.map((item) => (
          <button
            key={item.asset.id}
            type="button"
            onClick={() => onAddRecommendedItem(item.asset.id, item.quantity)}
            className="rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            title={item.asset.description}
          >
            + {item.asset.name}
            {item.quantity > 1 ? ` ×${item.quantity}` : ""}
          </button>
        ))}
      </div>
    </div>
  );
}
