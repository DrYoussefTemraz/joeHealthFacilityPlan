"use client";

import { useState } from "react";

import { Badge } from "@/components/badge";
import { Icon } from "@/components/icons";
import { staffingDepartmentTypeLabels } from "@/components/labels";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/cn";
import type {
  StaffingDepartmentSummary,
  StaffingRoomRef,
  StaffingSummary,
} from "@/lib/planner";
import type { PlannerCatalog } from "@/lib/types";

import type { BuildingPlanActions } from "../hooks/use-building-plan";
import { StaffingDepartmentDetail } from "./staffing-department-detail";
import { formatFte, formatHours } from "./staffing-utils";

type StaffingWorkspaceProps = {
  summary: StaffingSummary;
  catalog: PlannerCatalog;
  actions: BuildingPlanActions;
  canEdit?: boolean;
  canGoToRooms?: boolean;
  onOpenRoom: (roomId: string) => void;
  onGoToRooms: () => void;
};

type DepartmentGroupProps = {
  title: string;
  hint: string;
  departments: StaffingDepartmentSummary[];
  selectedDepartmentId: string | null;
  onSelect: (departmentId: string) => void;
};

function StaffingStat({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div>
      <dt className="text-[11px] font-medium text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function DepartmentGroup({
  title,
  hint,
  departments,
  selectedDepartmentId,
  onSelect,
}: DepartmentGroupProps) {
  if (departments.length === 0) {
    return null;
  }

  return (
    <section>
      <div className="px-1">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {title}
        </h3>
        <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
          {hint}
        </p>
      </div>
      <ul className="mt-2 space-y-1.5">
        {departments.map((department) => {
          const selected =
            department.departmentId === selectedDepartmentId;

          return (
            <li key={department.departmentId}>
              <button
                type="button"
                onClick={() => onSelect(department.departmentId)}
                aria-current={selected ? "true" : undefined}
                className={cn(
                  "w-full rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                  selected
                    ? "border-brand/30 bg-brand-soft"
                    : "border-border bg-card hover:bg-muted/60",
                )}
              >
                <span className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-lg",
                      selected
                        ? "bg-brand text-brand-foreground"
                        : "bg-brand-soft text-brand",
                    )}
                  >
                    <Icon
                      name={
                        department.roomCount > 0 ? "users" : "briefcase"
                      }
                      className="size-4"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {department.departmentName}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                      {staffingDepartmentTypeLabels[department.departmentType]}{" "}
                      · {department.roomCount}{" "}
                      {department.roomCount === 1 ? "room" : "rooms"}
                    </span>
                    <span className="mt-1 block text-[11px] tabular-nums text-muted-foreground">
                      {department.headcount} staff · {formatFte(department.fte)}{" "}
                      FTE
                    </span>
                    {department.isManuallyIncluded ||
                    department.hasOverrides ? (
                      <span className="mt-1.5 flex flex-wrap gap-1">
                        {department.isManuallyIncluded ? (
                          <Badge variant="brand">Manual</Badge>
                        ) : null}
                        {department.hasOverrides ? (
                          <Badge variant="warn">Edited</Badge>
                        ) : null}
                      </span>
                    ) : null}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function StaffingWorkspace({
  summary,
  catalog,
  actions,
  canEdit = true,
  canGoToRooms = true,
  onOpenRoom,
  onGoToRooms,
}: StaffingWorkspaceProps) {
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<
    string | null
  >(null);
  const [departmentToAdd, setDepartmentToAdd] = useState("");

  const departments = summary.departments;
  const selectedDepartmentExists =
    selectedDepartmentId !== null &&
    departments.some(
      (department) => department.departmentId === selectedDepartmentId,
    );
  const effectiveSelectedDepartment =
    departments.find(
      (department) => department.departmentId === selectedDepartmentId,
    ) ??
    departments[0] ??
    null;
  const showList = !selectedDepartmentExists;
  const fromRooms = departments.filter(
    (department) => department.roomCount > 0,
  );
  const manualOnly = departments.filter(
    (department) => department.roomCount === 0,
  );
  const hasOverrides = departments.some(
    (department) => department.hasOverrides,
  );
  const departmentOptions = catalog.staffingDepartments.map((department) => ({
    value: department.id,
    label: department.name,
  }));

  function addDepartment() {
    if (!canEdit || !departmentToAdd) {
      return;
    }
    actions.includeStaffingDepartment(departmentToAdd);
    setSelectedDepartmentId(departmentToAdd);
    setDepartmentToAdd("");
  }

  function changeRoomDepartment(room: StaffingRoomRef, departmentId?: string) {
    if (!canEdit) {
      return;
    }
    const roomId = room.roomId;
    actions.setStaffingDepartment(roomId, departmentId);
    if (departmentId) {
      setSelectedDepartmentId(departmentId);
    }
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <dl
          className={cn(
            "grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3",
            summary.vertical === "healthcare"
              ? "xl:grid-cols-7"
              : "xl:grid-cols-5",
          )}
        >
          <StaffingStat label="Departments" value={summary.departmentCount} />
          <StaffingStat label="Rooms included" value={summary.roomCount} />
          <StaffingStat label="Headcount" value={summary.totalHeadcount} />
          <StaffingStat label="FTE" value={formatFte(summary.totalFte)} />
          <StaffingStat
            label="Weekly hours"
            value={formatHours(summary.totalWeeklyHours)}
          />
          {summary.vertical === "healthcare" ? (
            <>
              <StaffingStat
                label="Medical staff"
                value={summary.medicalHeadcount}
              />
              <StaffingStat
                label="Non-medical staff"
                value={summary.nonMedicalHeadcount}
              />
            </>
          ) : null}
        </dl>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          Departments are selected automatically by your rooms. Manual
          inclusions cover departments without rooms. FTE is calculated from
          the admin shift lines; this is contractual workforce planning, not
          payroll or rostering.
        </p>
        {!canEdit ? (
          <p className="mt-2 rounded-lg bg-muted/50 p-2.5 text-xs text-muted-foreground">
            View only: changing departments, room assignments or staff counts
            requires the Staffing &amp; HR edit permission.
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-4">
          <Field
            label="Add a department without rooms"
            hint="For HR, finance, IT and other support functions that do not occupy a planned room."
            className="min-w-0 flex-1 basis-56"
          >
            <Select
              value={departmentToAdd}
              options={summary.availableDepartments.map((department) => ({
                value: department.id,
                label: `${department.name} · ${
                  staffingDepartmentTypeLabels[department.departmentType]
                }`,
              }))}
              placeholder={
                summary.availableDepartments.length === 0
                  ? "All departments are already included"
                  : "Select a department"
              }
              disabled={
                !canEdit || summary.availableDepartments.length === 0
              }
              onChange={(event) =>
                setDepartmentToAdd(event.currentTarget.value)
              }
              aria-label="Department to add to the staffing plan"
            />
          </Field>
          {canEdit ? (
            <Button
              size="sm"
              disabled={!departmentToAdd}
              onClick={addDepartment}
            >
              Add department
            </Button>
          ) : null}
          {canEdit && (hasOverrides || summary.includedDepartmentCount > 0) ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                actions.resetStaffing();
                setSelectedDepartmentId(null);
              }}
            >
              Reset staffing overrides
            </Button>
          ) : null}
        </div>
      </section>

      {summary.unassignedRooms.length > 0 ? (
        <section className="rounded-2xl border border-warn/40 bg-warn-soft p-4">
          <h3 className="text-sm font-semibold text-warn">
            {summary.unassignedRoomCount}{" "}
            {summary.unassignedRoomCount === 1 ? "room has" : "rooms have"} no
            staffing department
          </h3>
          <p className="mt-1 text-xs leading-5 text-warn">
            Choose a department for each room so it is counted in the staffing
            plan.
          </p>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {summary.unassignedRooms.map((room) => (
              <li
                key={room.roomId}
                className="rounded-xl border border-warn/30 bg-card p-3"
              >
                <p className="truncate text-sm font-medium">{room.roomName}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {room.floorName}
                </p>
                <Select
                  className="mt-2"
                  disabled={!canEdit}
                  value=""
                  options={departmentOptions}
                  placeholder="Choose department"
                  onChange={(event) =>
                    changeRoomDepartment(
                      room,
                      event.currentTarget.value || undefined,
                    )
                  }
                  aria-label={`Staffing department for ${room.roomName}`}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {departments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-center shadow-sm">
          <span
            aria-hidden="true"
            className="mx-auto grid size-10 place-items-center rounded-xl bg-brand-soft text-brand"
          >
            <Icon name="users" className="size-5" />
          </span>
          <h3 className="mt-3 text-sm font-semibold">
            No staffing departments yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-muted-foreground">
            Departments appear here automatically when you add rooms. You can
            also include a department without rooms above.
          </p>
          {canGoToRooms ? (
            <div className="mt-3">
              <Button variant="secondary" size="sm" onClick={onGoToRooms}>
                Go to Rooms &amp; beds
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[19rem_minmax(0,1fr)] xl:items-start">
          <div className={cn("space-y-4", !showList && "hidden xl:block")}>
            <DepartmentGroup
              title="From your rooms"
              hint="Selected automatically by the rooms placed in this plan."
              departments={fromRooms}
              selectedDepartmentId={effectiveSelectedDepartment?.departmentId ?? null}
              onSelect={setSelectedDepartmentId}
            />
            <DepartmentGroup
              title="Included without rooms"
              hint="Added manually for support functions such as HR, finance or IT."
              departments={manualOnly}
              selectedDepartmentId={effectiveSelectedDepartment?.departmentId ?? null}
              onSelect={setSelectedDepartmentId}
            />
          </div>

          <div className={cn(showList && "hidden xl:block")}>
            {effectiveSelectedDepartment ? (
              <div className="space-y-3">
                <Button
                  variant="ghost"
                  size="sm"
                  className="xl:hidden"
                  onClick={() => setSelectedDepartmentId(null)}
                >
                  ← All departments
                </Button>
                <StaffingDepartmentDetail
                  department={effectiveSelectedDepartment}
                  catalog={catalog}
                  readOnly={!canEdit}
                  canOpenRoom={canGoToRooms}
                  onChangeRoomDepartment={(roomId, departmentId) => {
                    actions.setStaffingDepartment(roomId, departmentId);
                    if (departmentId) {
                      setSelectedDepartmentId(departmentId);
                    }
                  }}
                  onOpenRoom={onOpenRoom}
                  onSetLineCount={actions.setStaffingLineCount}
                  onResetLine={actions.resetStaffingLine}
                  onResetDepartment={actions.resetStaffingDepartment}
                  onRemoveDepartment={(departmentId, lineIds) => {
                    actions.removeStaffingDepartment(departmentId, lineIds);
                    setSelectedDepartmentId(null);
                  }}
                />
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
