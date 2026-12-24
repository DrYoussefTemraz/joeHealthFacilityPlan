import type { ReactNode } from "react";

import { Badge } from "@/components/badge";
import { Icon } from "@/components/icons";
import {
  staffDisciplineLabels,
  staffTypeLabels,
  staffingDepartmentTypeLabels,
} from "@/components/labels";
import { Disclosure } from "@/components/ui/disclosure";
import { FULL_TIME_WEEK_HOURS, type StaffingSummary } from "@/lib/planner";

import { SummaryStat } from "../summary/summary-stat";
import { formatFte, formatHours } from "./staffing-utils";

type StaffingOverviewContentProps = {
  summary: StaffingSummary;
  /** Optional action rendered beside the unassigned-room warning. */
  unassignedAction?: ReactNode;
  /** Optional action rendered in the empty state. */
  emptyAction?: ReactNode;
};

/**
 * Read-only staffing overview shared by the Review tab, the summary drawer
 * and the admin saved-plan page. Editing always lives in the Staffing step.
 */
export function StaffingOverviewContent({
  summary,
  unassignedAction,
  emptyAction,
}: StaffingOverviewContentProps) {
  return (
    <>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
        <SummaryStat label="Headcount" value={summary.totalHeadcount} />
        <SummaryStat label="FTE" value={formatFte(summary.totalFte)} />
        <SummaryStat label="Departments" value={summary.departmentCount} />
        <SummaryStat label="Rooms included" value={summary.roomCount} />
      </dl>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        {summary.roleCount} {summary.roleCount === 1 ? "role" : "roles"} ·{" "}
        {formatHours(summary.totalWeeklyHours)} h/week
        {summary.vertical === "healthcare"
          ? ` · ${summary.medicalHeadcount} medical / ${summary.nonMedicalHeadcount} non-medical`
          : ""}
      </p>

      {summary.unassignedRooms.length > 0 ? (
        <div
          role="status"
          className="mt-4 rounded-xl border border-warn/40 bg-warn-soft px-3 py-3 text-xs leading-5 text-warn"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">
                {summary.unassignedRoomCount}{" "}
                {summary.unassignedRoomCount === 1 ? "room is" : "rooms are"}{" "}
                not linked to a staffing department
              </p>
              <p className="mt-0.5">
                {summary.unassignedRooms
                  .map((room) => `${room.roomName} (${room.floorName})`)
                  .join(" · ")}
              </p>
            </div>
            {unassignedAction}
          </div>
        </div>
      ) : null}

      {summary.departments.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border bg-muted/40 p-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">
            No staffing departments yet.
          </p>
          <p className="mt-1 text-xs leading-5">
            Add rooms to the plan, or include a department without rooms in
            Staffing &amp; HR.
          </p>
          {emptyAction ? <div className="mt-3">{emptyAction}</div> : null}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {summary.departments.map((department) => (
            <article
              key={department.departmentId}
              className="overflow-hidden rounded-2xl border border-border bg-background"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 p-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold">
                      {department.departmentName}
                    </h3>
                    <Badge>
                      {staffingDepartmentTypeLabels[department.departmentType]}
                    </Badge>
                    {department.isManuallyIncluded ? (
                      <Badge variant="brand">Included manually</Badge>
                    ) : null}
                    {department.hasOverrides ? (
                      <Badge variant="warn">Edited</Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {department.headcount} staff · {formatFte(department.fte)}{" "}
                    FTE · {formatHours(department.weeklyHours)} h/week
                    {department.medicalHeadcount > 0
                      ? ` · ${department.medicalHeadcount} medical / ${department.nonMedicalHeadcount} non-medical`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-2">
                <section>
                  <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Included rooms
                  </h4>
                  {department.rooms.length === 0 ? (
                    <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                      Included manually — no rooms assigned.
                    </p>
                  ) : (
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {department.rooms.map((room) => (
                        <li
                          key={room.roomId}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs"
                        >
                          <Icon
                            name="grid"
                            className="size-3 shrink-0 text-brand"
                          />
                          <span className="truncate font-medium">
                            {room.roomName}
                          </span>
                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            · {room.floorName}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section>
                  <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Included staff
                  </h4>
                  {department.roles.length === 0 ? (
                    <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                      No baseline roles for this department yet.
                    </p>
                  ) : (
                    <ul className="mt-1.5 space-y-1.5">
                      {department.roles.map((role) => (
                        <li
                          key={role.roleId}
                          className="flex items-start justify-between gap-2 text-xs"
                        >
                          <span className="min-w-0">
                            <span className="block font-medium text-foreground">
                              {role.roleName}
                            </span>
                            <span className="block text-[11px] text-muted-foreground">
                              {staffTypeLabels[role.staffType]} ·{" "}
                              {staffDisciplineLabels[role.discipline]}
                            </span>
                          </span>
                          <span className="shrink-0 text-right tabular-nums text-muted-foreground">
                            {role.headcount} staff
                            <span className="block text-[11px]">
                              {formatFte(role.fte)} FTE
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </article>
          ))}
        </div>
      )}

      <Disclosure
        summary="How FTE is calculated"
        className="mt-4"
        summaryClassName="text-xs"
      >
        <div className="space-y-2 text-xs leading-5 text-muted-foreground">
          <p>
            <span className="font-medium text-foreground">Weekly hours</span> =
            staff × hours per shift × shifts per week.{" "}
            <span className="font-medium text-foreground">FTE</span> = weekly
            hours ÷ {FULL_TIME_WEEK_HOURS}.
          </p>
          <p>
            Headcount counts people; FTE counts contracted hours. A part-time
            line can therefore raise headcount without adding a full FTE. The
            plan overrides the staff count per line only; shift length, shifts
            per week, roles and departments come from the admin baseline.
          </p>
          <p>
            Contractual hours only. Annual leave, sickness, training and relief
            staff are not modelled; this is not payroll or rostering.
          </p>
        </div>
      </Disclosure>
    </>
  );
}
