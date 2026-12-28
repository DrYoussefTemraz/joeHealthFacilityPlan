"use client";

import { Badge } from "@/components/badge";
import { Icon } from "@/components/icons";

/**
 * Single read-only indicator shown in a step header and the action plan panel
 * when the current account can view but not edit the content.
 */
export function ViewOnlyBadge() {
  return (
    <Badge variant="neutral">
      <Icon name="eye" className="mr-1 size-3.5" />
      View only
    </Badge>
  );
}
