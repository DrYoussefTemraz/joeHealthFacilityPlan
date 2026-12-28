"use client";

import { Button } from "@/components/ui/button";
import type { StaffingSummary } from "@/lib/planner";

import { StaffingOverviewContent } from "../staffing/staffing-overview-content";
import { SummaryCard } from "./summary-card";

type StaffingOverviewCardProps = {
  summary: StaffingSummary;
  onEditStaffing?: () => void;
};

/**
 * Read-only staffing section for Review and the summary drawer. Staff counts
 * and department linkage are edited in the dedicated Staffing & HR step.
 */
export function StaffingOverviewCard({
  summary,
  onEditStaffing,
}: StaffingOverviewCardProps) {
  return (
    <SummaryCard
      title="Staffing (HR)"
      icon="users"
      action={
        onEditStaffing ? (
          <Button variant="secondary" size="sm" onClick={onEditStaffing}>
            Edit staffing
          </Button>
        ) : undefined
      }
    >
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        Read-only overview of the departments selected by your rooms, the rooms
        included in each department and the staff counted in them.
        {onEditStaffing ? (
          <>
            {" "}
            Use{" "}
            <span className="font-medium text-foreground">Edit staffing</span>{" "}
            to change assignments or staff counts.
          </>
        ) : (
          " Changing staffing requires the Staffing & HR edit permission."
        )}
      </p>
      <StaffingOverviewContent
        summary={summary}
        unassignedAction={
          onEditStaffing ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={onEditStaffing}
            >
              Open Staffing &amp; HR
            </Button>
          ) : undefined
        }
        emptyAction={
          onEditStaffing ? (
            <Button size="sm" onClick={onEditStaffing}>
              Open Staffing &amp; HR
            </Button>
          ) : undefined
        }
      />
    </SummaryCard>
  );
}
