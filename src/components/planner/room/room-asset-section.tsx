"use client";

import { useState } from "react";

import { Icon } from "@/components/icons";
import { assetCategoryLabels } from "@/components/labels";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { GlossaryTerm } from "@/components/ui/glossary-term";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { cn } from "@/lib/cn";
import { formatCurrency } from "@/lib/format";
import type { AssetCategory, AssetPriority } from "@/lib/types";

import { AssetPicker } from "../assets/asset-picker";
import { AssetPriorityBadge } from "../assets/priority-badge";
import { AssetPrioritySelect } from "../assets/priority-select";
import { assetCategoryIcons } from "../planner-icons";
import type { RoomAssetRow, RoomAssetView } from "./types";

type RoomAssetSectionProps = {
  roomName: string;
  view: RoomAssetView;
  assetCategoryOrder: AssetCategory[];
  onAddAsset: (assetId: string) => void;
  onChangeQuantity: (placedAssetId: string, delta: number) => void;
  onRemoveAsset: (placedAssetId: string) => void;
  onSetAssetPriority: (
    placedAssetId: string,
    priority: AssetPriority,
  ) => void;
  onResetAssetPriority: (placedAssetId: string) => void;
  onSetCategoryPriority: (
    category: AssetCategory,
    priority: AssetPriority,
  ) => void;
  onApplyCategoryPriorityToAll: (
    category: AssetCategory,
    priority: AssetPriority,
    placedAssetIds: string[],
  ) => void;
  onAddRecommended: () => void;
  onAddRecommendedItem: (assetId: string, quantity: number) => void;
  readOnly?: boolean;
};

type AssetRowProps = {
  roomName: string;
  row: RoomAssetRow;
  showCategory: boolean;
  onChangeQuantity: (placedAssetId: string, delta: number) => void;
  onRemoveAsset: (placedAssetId: string) => void;
  onSetAssetPriority: (
    placedAssetId: string,
    priority: AssetPriority,
  ) => void;
  onResetAssetPriority: (placedAssetId: string) => void;
  readOnly?: boolean;
};

function AssetRow({
  roomName,
  row,
  showCategory,
  onChangeQuantity,
  onRemoveAsset,
  onSetAssetPriority,
  onResetAssetPriority,
  readOnly = false,
}: AssetRowProps) {
  const { placed, asset, priority, isPriorityOverride } = row;

  return (
    <li className="grid gap-2 rounded-lg px-2 py-2 text-xs transition-colors hover:bg-muted sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <p className="truncate font-medium">{asset.name}</p>
          {isPriorityOverride ? (
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              Custom
            </span>
          ) : null}
        </div>
        <p className="text-muted-foreground">
          {formatCurrency(asset.unitCostCents)} each
          {showCategory ? ` · ${assetCategoryLabels[asset.category]}` : ""}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
        {readOnly ? (
          <>
            <AssetPriorityBadge priority={priority} />
            <span className="text-xs font-medium tabular-nums">
              × {placed.quantity}
            </span>
          </>
        ) : (
          <>
            <AssetPrioritySelect
              value={priority}
              label={`Setup priority for ${asset.name} in ${roomName}`}
              onChange={(nextPriority) =>
                onSetAssetPriority(placed.id, nextPriority)
              }
              onInherit={() => onResetAssetPriority(placed.id)}
            />
            <QuantityStepper
              value={placed.quantity}
              onDecrease={() => onChangeQuantity(placed.id, -1)}
              onIncrease={() => onChangeQuantity(placed.id, 1)}
              onRemove={() => onRemoveAsset(placed.id)}
              decreaseLabel={`Decrease ${asset.name} in ${roomName}`}
              increaseLabel={`Increase ${asset.name} in ${roomName}`}
              removeLabel={`Remove ${asset.name} from ${roomName}`}
            />
          </>
        )}
      </div>
    </li>
  );
}

export function RoomAssetSection({
  roomName,
  view,
  assetCategoryOrder,
  onAddAsset,
  onChangeQuantity,
  onRemoveAsset,
  onSetAssetPriority,
  onResetAssetPriority,
  onSetCategoryPriority,
  onApplyCategoryPriorityToAll,
  onAddRecommended,
  onAddRecommendedItem,
  readOnly = false,
}: RoomAssetSectionProps) {
  const [groupBy, setGroupBy] = useState<"priority" | "category">(
    "priority",
  );

  return (
    <div className="mt-4 flex-1 space-y-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold">
            <GlossaryTerm term="setupPriority">
              Room setup priority
            </GlossaryTerm>
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            P1 comes first. Category priorities apply to every item in the
            group; mark an item Custom only when it is an exception.
          </p>
        </div>
        <div
          className="inline-flex rounded-full border border-border bg-muted p-0.5"
          role="group"
          aria-label="Group room items by"
        >
          <button
            type="button"
            aria-pressed={groupBy === "priority"}
            onClick={() => setGroupBy("priority")}
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
              groupBy === "priority"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Priority
          </button>
          <button
            type="button"
            aria-pressed={groupBy === "category"}
            onClick={() => setGroupBy("category")}
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
              groupBy === "category"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Category
          </button>
        </div>
      </div>

      {view.groups.length === 0 ? (
        <EmptyState>
          No items yet. Add the recommended setup or choose individual items
          below.
        </EmptyState>
      ) : groupBy === "priority" ? (
        view.priorityGroups.map((group) => (
          <details
            key={group.priority}
            open
            className="rounded-xl border border-border bg-background"
          >
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs [&::-webkit-details-marker]:hidden">
              <span className="flex flex-wrap items-center gap-2">
                <AssetPriorityBadge priority={group.priority} />
                <span className="font-normal text-muted-foreground">
                  {group.rows.length} item
                  {group.rows.length === 1 ? "" : "s"} · {group.quantity}{" "}
                  unit{group.quantity === 1 ? "" : "s"}
                </span>
              </span>
              <span className="font-normal text-muted-foreground">
                {formatCurrency(group.costCents)}
              </span>
            </summary>
            <ul className="border-t border-border p-1.5">
              {group.rows.map((row) => (
                <AssetRow
                  key={row.placed.id}
                  roomName={roomName}
                  row={row}
                  showCategory
                  onChangeQuantity={onChangeQuantity}
                  onRemoveAsset={onRemoveAsset}
                  onSetAssetPriority={onSetAssetPriority}
                  onResetAssetPriority={onResetAssetPriority}
                  readOnly={readOnly}
                />
              ))}
            </ul>
          </details>
        ))
      ) : (
        view.groups.map((group) => (
          <details
            key={group.category}
            open
            className="rounded-xl border border-border bg-background"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-semibold [&::-webkit-details-marker]:hidden">
              <span className="inline-flex items-center gap-2">
                <span className="grid size-6 place-items-center rounded-md bg-muted text-muted-foreground">
                  <Icon
                    name={assetCategoryIcons[group.category]}
                    className="size-3.5"
                  />
                </span>
                {assetCategoryLabels[group.category]}{" "}
                <span className="font-normal text-muted-foreground">
                  ({group.quantity})
                </span>
              </span>
              <span className="font-normal text-muted-foreground">
                {formatCurrency(group.costCents)}
              </span>
            </summary>
            <div className="border-t border-border p-2">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/60 px-2 py-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Category priority
                  </span>
                  {readOnly ? (
                    <AssetPriorityBadge priority={group.categoryPriority} />
                  ) : (
                    <AssetPrioritySelect
                      value={group.categoryPriority}
                      label={`Setup priority for ${assetCategoryLabels[group.category]}`}
                      onChange={(priority) =>
                        onSetCategoryPriority(group.category, priority)
                      }
                    />
                  )}
                  <span className="text-[10px] text-muted-foreground">
                    {group.hasPriorityOverrides
                      ? "Custom items keep their own priority."
                      : "Applies to every item in this category."}
                  </span>
                </div>
                {!readOnly && group.hasPriorityOverrides ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      onApplyCategoryPriorityToAll(
                        group.category,
                        group.categoryPriority,
                        group.rows.map((row) => row.placed.id),
                      )
                    }
                  >
                    Apply to all
                  </Button>
                ) : null}
              </div>

              <ul className="mt-1.5">
                {group.rows.map((row) => (
                  <AssetRow
                    key={row.placed.id}
                    roomName={roomName}
                    row={row}
                    showCategory={false}
                    onChangeQuantity={onChangeQuantity}
                    onRemoveAsset={onRemoveAsset}
                    onSetAssetPriority={onSetAssetPriority}
                    onResetAssetPriority={onResetAssetPriority}
                    readOnly={readOnly}
                  />
                ))}
              </ul>
            </div>
          </details>
        ))
      )}

      {readOnly ? (
        <p className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
          View only: changing fit-out items requires Fit-out edit permission.
        </p>
      ) : (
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
      )}
    </div>
  );
}
