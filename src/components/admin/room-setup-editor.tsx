"use client";

import { assetCategoryLabels } from "@/components/labels";
import { getAssetCategoryOrder } from "@/lib/planner/catalog";
import type { SetupAsset, SetupRow } from "@/lib/admin/types";

import { cn } from "@/lib/cn";

type Props = {
  name: string;
  rows: SetupRow[];
  assets: SetupAsset[];
  vertical: string;
  roomCategory: string;
  error?: string;
  onChange: (rows: SetupRow[]) => void;
};

const controlClassName =
  "rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand";

export function RoomSetupEditor({
  name,
  rows,
  assets,
  vertical,
  roomCategory,
  error,
  onChange,
}: Props) {
  const verticalAssets = assets.filter((asset) => asset.vertical === vertical);
  const order = getAssetCategoryOrder(
    vertical === "hospitality" ? "hospitality" : "healthcare",
  );

  const groups = order
    .map((category) => ({
      category,
      assets: verticalAssets.filter((asset) => asset.category === category),
    }))
    .filter((group) => group.assets.length > 0);

  const compatible = verticalAssets.filter(
    (asset) =>
      asset.appliesToAllRooms ||
      (roomCategory !== "" && asset.roomCategories.includes(roomCategory)),
  );

  const compatibleGroups = order
    .map((category) => ({
      category,
      assets: compatible.filter((asset) => asset.category === category),
    }))
    .filter((group) => group.assets.length > 0);

  function addAsset(assetId: string) {
    if (!assetId || rows.some((row) => row.assetId === assetId)) {
      return;
    }
    onChange([...rows, { assetId, quantity: 1 }]);
  }

  function updateRow(index: number, patch: Partial<SetupRow>) {
    onChange(
      rows.map((row, rowIndex) =>
        rowIndex === index ? { ...row, ...patch } : row,
      ),
    );
  }

  function removeRow(index: number) {
    onChange(rows.filter((_, rowIndex) => rowIndex !== index));
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={JSON.stringify(rows)} />

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          No recommended items yet. Add the items a typical room of this type
          should start with.
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row, index) => {
            const selected = verticalAssets.find(
              (asset) => asset.id === row.assetId,
            );

            return (
              <li
                key={`${row.assetId}-${index}`}
                className="grid gap-2 rounded-xl border border-border bg-muted/30 p-2 sm:grid-cols-[minmax(0,1fr)_110px_auto] sm:items-center"
              >
                <select
                  aria-label={`Item ${index + 1}`}
                  className={controlClassName}
                  value={row.assetId}
                  onChange={(event) =>
                    updateRow(index, { assetId: event.target.value })
                  }
                >
                  {!selected ? (
                    <option value={row.assetId}>
                      Unavailable item ({row.assetId})
                    </option>
                  ) : null}
                  {groups.map((group) => (
                    <optgroup
                      key={group.category}
                      label={
                        assetCategoryLabels[
                          group.category as keyof typeof assetCategoryLabels
                        ]
                      }
                    >
                      {group.assets
                        .filter(
                          (asset) =>
                            asset.id === row.assetId ||
                            !rows.some(
                              (otherRow) => otherRow.assetId === asset.id,
                            ),
                        )
                        .map((asset) => (
                          <option key={asset.id} value={asset.id}>
                            {asset.name}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>

                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  Qty
                  <input
                    type="number"
                    min={1}
                    max={100_000}
                    step={1}
                    className={cn(controlClassName, "w-full")}
                    value={row.quantity}
                    onChange={(event) =>
                      updateRow(index, {
                        quantity: Math.max(1, Number(event.target.value) || 1),
                      })
                    }
                  />
                </label>

                <button
                  type="button"
                  onClick={() => removeRow(index)}
                  className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-crit hover:text-crit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Add a recommended item"
          className={cn(controlClassName, "max-w-full")}
          value=""
          onChange={(event) => {
            addAsset(event.target.value);
            event.target.value = "";
          }}
        >
          <option value="">Add item…</option>
          {compatibleGroups.map((group) => (
            <optgroup
              key={group.category}
              label={
                assetCategoryLabels[
                  group.category as keyof typeof assetCategoryLabels
                ]
              }
            >
              {group.assets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <p className="text-xs text-muted-foreground">
          {roomCategory === ""
            ? "Choose a room category to see compatible items."
            : compatible.length === 0
              ? "No compatible items were found for this room category."
              : `${compatible.length} compatible items.`}
        </p>
      </div>

      {error ? (
        <p className="text-xs text-crit" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
