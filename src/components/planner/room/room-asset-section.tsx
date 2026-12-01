"use client";

import { assetCategoryLabels } from "@/components/labels";
import { EmptyState } from "@/components/ui/empty-state";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { formatCurrency } from "@/lib/format";
import type { AssetCategory } from "@/lib/types";

import { AssetPicker } from "../assets/asset-picker";
import type { RoomAssetView } from "./types";

type RoomAssetSectionProps = {
  roomName: string;
  view: RoomAssetView;
  assetCategoryOrder: AssetCategory[];
  onAddAsset: (assetId: string) => void;
  onChangeQuantity: (placedAssetId: string, delta: number) => void;
  onRemoveAsset: (placedAssetId: string) => void;
  onAddRecommended: () => void;
  onAddRecommendedItem: (assetId: string, quantity: number) => void;
};

export function RoomAssetSection({
  roomName,
  view,
  assetCategoryOrder,
  onAddAsset,
  onChangeQuantity,
  onRemoveAsset,
  onAddRecommended,
  onAddRecommendedItem,
}: RoomAssetSectionProps) {
  return (
    <div className="mt-4 flex-1 space-y-2">
      {view.groups.length === 0 ? (
        <EmptyState>
          No items yet. Add the recommended setup or choose individual items
          below.
        </EmptyState>
      ) : (
        view.groups.map((group) => (
          <details
            key={group.category}
            open
            className="rounded-xl border border-border bg-background"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-semibold [&::-webkit-details-marker]:hidden">
              <span>
                {assetCategoryLabels[group.category]}{" "}
                <span className="font-normal text-muted-foreground">
                  ({group.quantity})
                </span>
              </span>
              <span className="font-normal text-muted-foreground">
                {formatCurrency(group.costCents)}
              </span>
            </summary>
            <ul className="border-t border-border p-1.5">
              {group.rows.map(({ placed, asset }) => (
                <li
                  key={placed.id}
                  className="flex items-start justify-between gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors hover:bg-muted"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{asset.name}</p>
                    <p className="text-muted-foreground">
                      {formatCurrency(asset.unitCostCents)} each
                    </p>
                  </div>
                  <QuantityStepper
                    value={placed.quantity}
                    onDecrease={() => onChangeQuantity(placed.id, -1)}
                    onIncrease={() => onChangeQuantity(placed.id, 1)}
                    onRemove={() => onRemoveAsset(placed.id)}
                    decreaseLabel={`Decrease ${asset.name} in ${roomName}`}
                    increaseLabel={`Increase ${asset.name} in ${roomName}`}
                    removeLabel={`Remove ${asset.name} from ${roomName}`}
                  />
                </li>
              ))}
            </ul>
          </details>
        ))
      )}

      <AssetPicker
        roomName={roomName}
        compatibleAssets={view.compatibleAssets}
        assetCategoryOrder={assetCategoryOrder}
        placedAssetIds={view.placedAssetIds}
        recommended={view.recommended}
        onAddAsset={onAddAsset}
        onAddRecommended={onAddRecommended}
        onAddRecommendedItem={onAddRecommendedItem}
      />
    </div>
  );
}
