"use client";

import { useState } from "react";

import { Badge } from "@/components/badge";
import { medicalUtilityLabels } from "@/components/labels";
import type { MedicalUtility } from "@/lib/types";

type RoomUtilitiesProps = {
  utilities: MedicalUtility[];
};

export function RoomUtilities({ utilities }: RoomUtilitiesProps) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? utilities : utilities.slice(0, 3);
  const hiddenCount = Math.max(utilities.length - 3, 0);
  const hiddenLabels = utilities
    .slice(3)
    .map((utility) => medicalUtilityLabels[utility])
    .join(", ");

  if (utilities.length === 0) {
    return null;
  }

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {visible.map((utility) => (
        <Badge key={utility} variant="neutral">
          {medicalUtilityLabels[utility]}
        </Badge>
      ))}
      {hiddenCount > 0 ? (
        <button
          type="button"
          onClick={() => setShowAll((current) => !current)}
          aria-expanded={showAll}
          title={
            showAll
              ? "Show fewer utilities"
              : `Also requires: ${hiddenLabels}`
          }
          className="inline-flex items-center whitespace-nowrap rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          {showAll ? "Show fewer" : `+${hiddenCount} more`}
        </button>
      ) : null}
    </div>
  );
}
