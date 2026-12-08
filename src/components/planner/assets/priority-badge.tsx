import { Badge } from "@/components/badge";
import {
  assetPriorityLabels,
  assetPriorityVariants,
} from "@/components/labels";
import type { AssetPriority } from "@/lib/types";

type AssetPriorityBadgeProps = {
  priority: AssetPriority;
};

export function AssetPriorityBadge({
  priority,
}: AssetPriorityBadgeProps) {
  return (
    <Badge variant={assetPriorityVariants[priority]}>
      {assetPriorityLabels[priority]}
    </Badge>
  );
}
