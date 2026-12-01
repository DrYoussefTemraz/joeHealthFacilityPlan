"use client";

import { useMemo, useState } from "react";

import { assetCategoryLabels } from "@/components/labels";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { formatCurrency } from "@/lib/format";
import {
  groupAssetsByCategory,
  type RecommendedAssetView,
} from "@/lib/planner";
import type { AssetCategory, AssetTemplate } from "@/lib/types";

import { RecommendedAssets } from "./recommended-assets";

type AssetPickerProps = {
  roomName: string;
  compatibleAssets: AssetTemplate[];
  assetCategoryOrder: AssetCategory[];
  placedAssetIds: ReadonlySet<string>;
  recommended: RecommendedAssetView[];
  onAddAsset: (assetId: string) => void;
  onAddRecommended: () => void;
  onAddRecommendedItem: (assetId: string, quantity: number) => void;
};

export function AssetPicker({
  roomName,
  compatibleAssets,
  assetCategoryOrder,
  placedAssetIds,
  recommended,
  onAddAsset,
  onAddRecommended,
  onAddRecommendedItem,
}: AssetPickerProps) {
  const [query, setQuery] = useState("");
  const [selectedAssetId, setSelectedAssetId] = useState("");

  const filteredAssets = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return compatibleAssets;
    }
    return compatibleAssets.filter((asset) =>
      `${asset.name} ${asset.description}`.toLowerCase().includes(needle),
    );
  }, [compatibleAssets, query]);

  const groups = useMemo(
    () => groupAssetsByCategory(filteredAssets, assetCategoryOrder),
    [assetCategoryOrder, filteredAssets],
  );

  const missingRecommended = recommended.filter(
    (item) => !placedAssetIds.has(item.asset.id),
  );

  return (
    <div className="mt-4 space-y-3">
      <RecommendedAssets
        items={missingRecommended}
        onAddRecommended={onAddRecommended}
        onAddRecommendedItem={onAddRecommendedItem}
      />

      <Disclosure summary={`+ Add item to ${roomName}`}>
        <div className="space-y-2">
          <Field label="Search compatible items" srOnly>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSelectedAssetId("");
              }}
              placeholder="Search devices, equipment, furniture, machines..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand"
            />
          </Field>

          <Field label="Choose an item" srOnly>
            <Select
              value={selectedAssetId}
              onChange={(event) =>
                setSelectedAssetId(event.currentTarget.value)
              }
              placeholder={
                filteredAssets.length === 0
                  ? "No matching items"
                  : `Choose from ${filteredAssets.length} compatible items…`
              }
              groups={groups.map((group) => ({
                label: assetCategoryLabels[group.category],
                options: group.assets.map((asset) => ({
                  value: asset.id,
                  label: `${asset.name} · ${formatCurrency(asset.unitCostCents)}`,
                })),
              }))}
            />
          </Field>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Only items compatible with this room type are listed.
            </p>
            <Button
              size="sm"
              disabled={!selectedAssetId}
              onClick={() => {
                if (!selectedAssetId) {
                  return;
                }
                onAddAsset(selectedAssetId);
                setSelectedAssetId("");
              }}
            >
              Add to room
            </Button>
          </div>
        </div>
      </Disclosure>
    </div>
  );
}
