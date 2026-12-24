import type { StaffingSummary } from "@/lib/planner";
import type { PlannerCatalog } from "@/lib/types";

import type { BuildingPlanActions } from "../hooks/use-building-plan";
import { StaffingWorkspace } from "../staffing/staffing-workspace";

type StaffingStepProps = {
  summary: StaffingSummary;
  catalog: PlannerCatalog;
  actions: BuildingPlanActions;
  onOpenRoom: (roomId: string) => void;
  onGoToRooms: () => void;
};

/** Step 4: room-driven staffing departments, room linkage and staff counts. */
export function StaffingStep({
  summary,
  catalog,
  actions,
  onOpenRoom,
  onGoToRooms,
}: StaffingStepProps) {
  return (
    <StaffingWorkspace
      summary={summary}
      catalog={catalog}
      actions={actions}
      onOpenRoom={onOpenRoom}
      onGoToRooms={onGoToRooms}
    />
  );
}
