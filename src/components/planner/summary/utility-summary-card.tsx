import { Badge } from "@/components/badge";
import { medicalUtilityLabels } from "@/components/labels";
import type { MedicalUtility } from "@/lib/types";

import { SummaryCard } from "./summary-card";

type UtilitySummaryCardProps = {
  utilities: MedicalUtility[];
};

export function UtilitySummaryCard({ utilities }: UtilitySummaryCardProps) {
  return (
    <SummaryCard title="Utility requirements" icon="droplet">
      {utilities.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">
          Add rooms or items to see the building services this plan needs.
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {utilities.map((utility) => (
            <Badge key={utility} variant="neutral">
              {medicalUtilityLabels[utility]}
            </Badge>
          ))}
        </div>
      )}
    </SummaryCard>
  );
}
