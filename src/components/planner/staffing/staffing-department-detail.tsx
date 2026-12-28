"use client";

import { Badge } from "@/components/badge";
import { Icon } from "@/components/icons";
import {
  staffDisciplineLabels,
  staffEmploymentTypeLabels,
  staffTypeLabels,
  staffingDepartmentTypeLabels,
} from "@/components/labels";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { StaffingDepartmentSummary } from "@/lib/planner";
import type { PlannerCatalog } from "@/lib/types";

import {
  formatFte,
  formatHours,
  parseStaffCount,
} from "./staffing-utils";

type StaffingDepartmentDetailProps = {
  department: StaffingDepartmentSummary;
  catalog: PlannerCatalog;
  readOnly?: boolean;
  canOpenRoom?: boolean;
  onChangeRoomDepartment: (roomId: string, departmentId?: string) => void;
  onOpenRoom: (roomId: string) => void;
  onSetLineCount: (lineId: string, staffCount: number) => void;
  onResetLine: (lineId: string) => void;
  onResetDepartment: (departmentId: string, lineIds: string[]) => void;
  onRemoveDepartment: (departmentId: string, lineIds: string[]) => void;
};

export function StaffingDepartmentDetail({
  department,
  catalog,
  readOnly = false,
  canOpenRoom = true,
  onChangeRoomDepartment,
  onOpenRoom,
  onSetLineCount,
  onResetLine,
  onResetDepartment,
  onRemoveDepartment,
}: StaffingDepartmentDetailProps) {
  const departmentOptions = catalog.staffingDepartments.map((candidate) => ({
    value: candidate.id,
    label: candidate.name,
  }));

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-4 sm:p-5">
        <div className="min-w-0">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"
            >
              <Icon name="users" className="size-5" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-semibold tracking-tight">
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
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {department.roomCount}{" "}
                {department.roomCount === 1 ? "room" : "rooms"} ·{" "}
                {department.headcount} staff · {formatFte(department.fte)} FTE
                · {formatHours(department.weeklyHours)} h/week
                {department.medicalHeadcount > 0
                  ? ` · ${department.medicalHeadcount} medical / ${department.nonMedicalHeadcount} non-medical`
                  : ""}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!readOnly && department.hasOverrides ? (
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
          {!readOnly &&
          department.isManuallyIncluded &&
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
              Remove department
            </Button>
          ) : null}
        </div>
      </div>

      <div className="space-y-6 p-4 sm:p-5">
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">Included rooms</h4>
            <span className="text-xs tabular-nums text-muted-foreground">
              {department.roomCount}
            </span>
          </div>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            These rooms select this department. Change a room&apos;s department
            to move it to another team.
          </p>

          {department.rooms.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-border bg-muted/40 p-3 text-xs leading-5 text-muted-foreground">
              No rooms are assigned. This department was included manually for
              support functions such as HR, finance or IT.
            </p>
          ) : (
            <ul className="mt-3 grid gap-2 md:grid-cols-2">
              {department.rooms.map((room) => (
                <li
                  key={room.roomId}
                  className="rounded-xl border border-border bg-background p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {room.roomName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {room.floorName}
                      </p>
                    </div>
                    {canOpenRoom ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onOpenRoom(room.roomId)}
                      >
                        Open room
                      </Button>
                    ) : null}
                  </div>
                  <Select
                    className="mt-2"
                    disabled={readOnly}
                    value={room.usesTemplateDefault ? "" : department.departmentId}
                    options={departmentOptions}
                    placeholder={
                      room.templateDefaultDepartmentName
                        ? `Template default (${room.templateDefaultDepartmentName})`
                        : "Choose department"
                    }
                    onChange={(event) =>
                      onChangeRoomDepartment(
                        room.roomId,
                        event.currentTarget.value || undefined,
                      )
                    }
                    aria-label={`Staffing department for ${room.roomName}`}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">Included staff</h4>
            <span className="text-xs tabular-nums text-muted-foreground">
              {department.roles.length}{" "}
              {department.roles.length === 1 ? "role" : "roles"}
            </span>
          </div>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Staff counts start from the admin baseline. Changing a count
            recalculates hours and FTE for that shift line immediately.
          </p>

          {department.roles.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-border bg-muted/40 p-3 text-xs leading-5 text-muted-foreground">
              This department has no baseline shift lines yet. Add roles and
              lines in the admin dashboard under Staffing.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {department.roles.map((role) => (
                <div
                  key={role.roleId}
                  className="overflow-hidden rounded-xl border border-border bg-background"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border p-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h5 className="text-sm font-medium">
                          {role.roleName}
                        </h5>
                        <Badge
                          variant={
                            role.staffType === "medical" ? "good" : "neutral"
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

                  <div className="space-y-2 p-3">
                    {role.lines.map((line) => (
                      <div
                        key={line.lineId}
                        className="rounded-xl border border-border bg-card p-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold">
                              {line.shiftLabel} ·{" "}
                              {staffEmploymentTypeLabels[
                                line.employmentType
                              ]}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {line.staffCount} ×{" "}
                              {formatHours(line.hoursPerShift)}h ×{" "}
                              {formatHours(line.shiftsPerWeek)} shifts/week ={" "}
                              {formatHours(line.weeklyHours)} h
                            </p>
                            {line.isOverridden ? (
                              <p className="mt-0.5 text-[11px] text-warn">
                                Admin baseline: {line.baselineStaffCount} staff
                              </p>
                            ) : null}
                            {line.notes ? (
                              <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
                                {line.notes}
                              </p>
                            ) : null}
                          </div>
                          <div className="flex flex-wrap items-end gap-2">
                            <Field
                              label="Staff"
                              className="w-20"
                              labelClassName="text-[10px]"
                            >
                              <Input
                                type="number"
                                disabled={readOnly}
                                min={0}
                                max={10_000}
                                step={1}
                                inputMode="numeric"
                                value={line.staffCount}
                                onChange={(event) =>
                                  onSetLineCount(
                                    line.lineId,
                                    parseStaffCount(event.currentTarget.value),
                                  )
                                }
                                aria-label={`Staff count for ${role.roleName}, ${line.shiftLabel}`}
                              />
                            </Field>
                            <span className="min-w-14 pb-2 text-right text-xs font-semibold tabular-nums">
                              {formatFte(line.fte)} FTE
                            </span>
                            {!readOnly && line.isOverridden ? (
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
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
