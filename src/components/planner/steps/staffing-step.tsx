import type { StaffingSummary } from "@/lib/planner";
import type { PlannerCatalog } from "@/lib/types";

import type { BuildingPlanActions } from "../hooks/use-building-plan";
import { StaffingWorkspace } from "../staffing/staffing-workspace";

type StaffingStepProps = {
  summary: StaffingSummary;
  catalog: PlannerCatalog;
  actions: BuildingPlanActions;
  canEdit?: boolean;
  canGoToRooms?: boolean;
  onOpenRoom: (roomId: string) => void;
  onGoToRooms: () => void;
};

/** Step 4: room-driven staffing departments, room linkage and staff counts. */
export function StaffingStep({
  summary,
  catalog,
  actions,
  canEdit = true,
  canGoToRooms = true,
  onOpenRoom,
  onGoToRooms,
}: StaffingStepProps) {
  return (
    <StaffingWorkspace
      summary={summary}
      catalog={catalog}
      actions={actions}
      canEdit={canEdit}
      canGoToRooms={canGoToRooms}
      onOpenRoom={onOpenRoom}
      onGoToRooms={onGoToRooms}
    />
  );
}
