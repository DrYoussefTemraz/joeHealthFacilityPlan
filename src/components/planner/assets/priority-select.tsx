"use client";

import {
  assetPriorityDescriptions,
  assetPriorityLabels,
} from "@/components/labels";
import { Select } from "@/components/ui/select";
import { ASSET_PRIORITY_ORDER } from "@/lib/planner";
import type { AssetPriority } from "@/lib/types";

const INHERIT_VALUE = "__category-priority__";

type AssetPrioritySelectProps = {
  value: AssetPriority;
  label: string;
  onChange: (priority: AssetPriority) => void;
  /** Show a reset option that removes the item-level override. */
  onInherit?: () => void;
  className?: string;
};

export function AssetPrioritySelect({
  value,
  label,
  onChange,
  onInherit,
  className,
}: AssetPrioritySelectProps) {
  return (
    <Select
      aria-label={label}
      title={assetPriorityDescriptions[value]}
      fullWidth={false}
      value={value}
      onChange={(event) => {
        if (event.target.value === INHERIT_VALUE && onInherit) {
          onInherit();
          return;
        }
        onChange(event.target.value as AssetPriority);
      }}
      className={className ?? "min-w-[8.5rem] py-1 text-xs"}
      options={[
        ...ASSET_PRIORITY_ORDER.map((priority) => ({
          value: priority,
          label: assetPriorityLabels[priority],
        })),
        ...(onInherit
          ? [{ value: INHERIT_VALUE, label: "Use category priority" }]
          : []),
      ]}
    />
  );
}
