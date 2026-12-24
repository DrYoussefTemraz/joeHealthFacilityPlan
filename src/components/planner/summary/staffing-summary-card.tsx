"use client";

import { useState } from "react";

import { Badge } from "@/components/badge";
import {
  staffDisciplineLabels,
  staffEmploymentTypeLabels,
  staffingDepartmentTypeLabels,
  staffTypeLabels,
} from "@/components/labels";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FULL_TIME_WEEK_HOURS, type StaffingSummary } from "@/lib/planner";

import { SummaryCard } from "./summary-card";
import { SummaryStat } from "./summary-stat";

type StaffingSummaryCardProps = {
  summary: StaffingSummary;
  onIncludeDepartment: (departmentId: string) => void;
  onRemoveDepartment: (departmentId: string, lineIds: string[]) => void;
  onSetLineCount: (lineId: string, staffCount: number) => void;
  onResetLine: (lineId: string) => void;
  onResetDepartment: (departmentId: string, lineIds: string[]) => void;
  onResetAll: () => void;
};

function formatFte(value: number): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

function formatHours(value: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

function parseStaffCount(value: string): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export function StaffingSummaryCard({
  summary,
  onIncludeDepartment,
  onRemoveDepartment,
  onSetLineCount,
  onResetLine,
  onResetDepartment,
  onResetAll,
}: StaffingSummaryCardProps) {
  const [departmentToAdd, setDepartmentToAdd] = useState("");
  const hasOverrides = summary.departments.some(
    (department) => department.hasOverrides,
  );

  return (
    <SummaryCard title="Staffing (HR)" icon="users">
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        Contractual hours only. FTE is calculated from the admin shift lines;
        this is not payroll or rostering. A full-time week is{" "}
        {FULL_TIME_WEEK_HOURS} hours.
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
        <SummaryStat label="Headcount" value={summary.totalHeadcount} />
        <SummaryStat label="FTE" value={formatFte(summary.totalFte)} />
        <SummaryStat
          label="Weekly hours"
          value={formatHours(summary.totalWeeklyHours)}
        />
        {summary.vertical === "healthcare" ? (
          <>
            <SummaryStat
              label="Medical staff"
              value={summary.medicalHeadcount}
            />
            <SummaryStat
              label="Non-medical staff"
              value={summary.nonMedicalHeadcount}
            />
          </>
        ) : null}
        <SummaryStat label="Departments" value={summary.departmentCount} />
        <SummaryStat label="Roles" value={summary.roleCount} />
        <SummaryStat label="Shift lines" value={summary.lineCount} />
        <SummaryStat label="Rooms assigned" value={summary.roomCount} />
      </dl>

      {summary.unassignedRoomCount > 0 ? (
        <p
          role="status"
          className="mt-4 rounded-xl border border-warn/40 bg-warn-soft px-3 py-2 text-xs leading-5 text-warn"
        >
          {summary.unassignedRoomCount} room
          {summary.unassignedRoomCount === 1 ? "" : "s"} have no staffing
          department. Open the room settings to choose one.
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-4">
        <Field
          label="Add a department without rooms"
          hint="Use this for HR, finance, IT and other departments that do not occupy a planned room."
          className="min-w-[16rem] flex-1"
        >
          <Select
            value={departmentToAdd}
            options={summary.availableDepartments.map((department) => ({
              value: department.id,
              label: `${department.name} · ${staffingDepartmentTypeLabels[department.departmentType]}`,
            }))}
            placeholder={
              summary.availableDepartments.length === 0
                ? "All departments are already included"
                : "Select a department"
            }
            disabled={summary.availableDepartments.length === 0}
            onChange={(event) => setDepartmentToAdd(event.currentTarget.value)}
            aria-label="Department to add to the staffing plan"
          />
        </Field>
        <Button
          size="sm"
          disabled={!departmentToAdd}
          onClick={() => {
            if (!departmentToAdd) {
              return;
            }
            onIncludeDepartment(departmentToAdd);
            setDepartmentToAdd("");
          }}
        >
          Add department
        </Button>
        {hasOverrides || summary.includedDepartmentCount > 0 ? (
          <Button variant="secondary" size="sm" onClick={onResetAll}>
            Reset staffing overrides
          </Button>
        ) : null}
      </div>

      {summary.departments.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border bg-muted/40 p-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">No staffing departments yet.</p>
          <p className="mt-1 text-xs leading-5">
            Add a room to the plan, or include a department without rooms above.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {summary.departments.map((department) => (
            <section
              key={department.departmentId}
              className="rounded-2xl border border-border bg-background"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-4">
                <div>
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
                    {department.roomCount > 0 ? (
                      <Badge>
                        {department.roomCount} room
                        {department.roomCount === 1 ? "" : "s"}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {department.headcount} staff ·{" "}
                    {formatFte(department.fte)} FTE ·{" "}
                    {formatHours(department.weeklyHours)} h/week
                    {department.medicalHeadcount > 0
                      ? ` · ${department.medicalHeadcount} medical / ${department.nonMedicalHeadcount} non-medical`
                      : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {department.hasOverrides ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        onResetDepartment(
                          department.departmentId,
                          department.lineIds,
                        )
                      }
                    >
                      Reset to baseline
                    </Button>
                  ) : null}
                  {department.isManuallyIncluded &&
                  department.roomCount === 0 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        onRemoveDepartment(
                          department.departmentId,
                          department.lineIds,
                        )
                      }
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2 p-3">
                {department.roles.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border bg-muted/40 p-3 text-xs leading-5 text-muted-foreground">
                    This department has no baseline shift lines yet. Add roles
                    and lines in the admin dashboard.
                  </p>
                ) : (
                  department.roles.map((role) => (
                    <div
                      key={role.roleId}
                      className="rounded-xl border border-border bg-card"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 p-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-medium">{role.roleName}</p>
                            <Badge
                              variant={
                                role.staffType === "medical"
                                  ? "good"
                                  : "neutral"
                              }
                            >
                              {staffTypeLabels[role.staffType]}
                            </Badge>
                            <span className="text-[11px] text-muted-foreground">
                              {staffDisciplineLabels[role.discipline]}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {role.headcount} staff · {formatFte(role.fte)} FTE ·{" "}
                            {formatHours(role.weeklyHours)} h/week
                          </p>
                        </div>
                      </div>

                      <Disclosure
                        summary={`Shift lines (${role.lines.length})`}
                        className="rounded-none border-0 border-t border-border"
                        summaryClassName="text-xs"
                        contentClassName="space-y-2"
                      >
                        {role.lines.map((line) => (
                          <div
                            key={line.lineId}
                            className="rounded-xl border border-border bg-background p-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="text-xs font-semibold">
                                  {line.shiftLabel} ·{" "}
                                  {staffEmploymentTypeLabels[
                                    line.employmentType
                                  ]}
                                </p>
                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                  {line.staffCount} ×{" "}
                                  {formatHours(line.hoursPerShift)}h ×{" "}
                                  {formatHours(line.shiftsPerWeek)} shifts/week
                                  = {formatHours(line.weeklyHours)} h
                                </p>
                                {line.isOverridden ? (
                                  <p className="mt-0.5 text-[11px] text-warn">
                                    Admin baseline: {line.baselineStaffCount}{" "}
                                    staff
                                  </p>
                                ) : null}
                                {line.notes ? (
                                  <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
                                    {line.notes}
                                  </p>
                                ) : null}
                              </div>
                              <div className="flex items-end gap-2">
                                <Field
                                  label="Staff"
                                  className="w-20"
                                  labelClassName="text-[10px]"
                                >
                                  <Input
                                    type="number"
                                    min={0}
                                    max={10_000}
                                    step={1}
                                    inputMode="numeric"
                                    value={line.staffCount}
                                    onChange={(event) =>
                                      onSetLineCount(
                                        line.lineId,
                                        parseStaffCount(
                                          event.currentTarget.value,
                                        ),
                                      )
                                    }
                                    aria-label={`Staff count for ${role.roleName}, ${line.shiftLabel}`}
                                  />
                                </Field>
                                <span className="pb-2 text-xs font-semibold tabular-nums">
                                  {formatFte(line.fte)} FTE
                                </span>
                                {line.isOverridden ? (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="mb-0.5"
                                    onClick={() => onResetLine(line.lineId)}
                                  >
                                    Reset
                                  </Button>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        ))}
                      </Disclosure>
                    </div>
                  ))
                )}
              </div>
            </section>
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
            <span className="font-medium text-foreground">
              Weekly hours
            </span>{" "}
            = staff × hours per shift × shifts per week.{" "}
            <span className="font-medium text-foreground">FTE</span> = weekly
            hours ÷ {FULL_TIME_WEEK_HOURS}.
          </p>
          <p>
            Example: 4 staff × 8h × 6 shifts = 192h; 2 staff × 8h × 3 shifts =
            48h; 1 staff × 12h × 2 shifts = 24h. Total 264h ÷{" "}
            {FULL_TIME_WEEK_HOURS}h = 5.5 FTE.
          </p>
          <p>
            Headcount counts people; FTE counts contracted hours. A part-time
            line can therefore raise headcount without adding a full FTE.
          </p>
          <p>
            The plan overrides the staff count per line only. Shift length,
            shifts per week, roles and departments come from the admin
            baseline. Annual leave, sickness, training and relief staff are not
            modelled.
          </p>
        </div>
      </Disclosure>
    </SummaryCard>
  );
}
