"use client";

import { Badge } from "@/components/badge";
import {
  bedClassGroupLabels,
  roomAreaStatusLabels,
  roomAreaStatusVariants,
} from "@/components/labels";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { Field } from "@/components/ui/field";
import { GlossaryTerm } from "@/components/ui/glossary-term";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatArea } from "@/lib/format";
import {
  BED_CLASS_GROUPS,
  formatBedCount,
  getOxygenStorageRule,
  OXYGEN_TANK_TEMPLATE_ID,
} from "@/lib/planner";
import type {
  BedClass,
  FloorKind,
  PlacedRoom,
  PlannerVertical,
  RoomAreaAssessment,
  RoomTemplate,
  StaffingDepartment,
} from "@/lib/types";

type RoomSettingsProps = {
  room: PlacedRoom;
  template: RoomTemplate;
  vertical: PlannerVertical;
  floorKind: FloorKind;
  onChangeArea: (areaSqm: number) => void;
  onChangeOxygenTankVolume: (volumeL: number) => void;
  bedClasses: BedClass[];
  bedCount: number;
  onChangeBedCount: (bedCount: number) => void;
  onChangeBedClass: (bedClassId?: string) => void;
  onResetBeds: () => void;
  /** Departments available to this vertical's staffing summary. */
  staffingDepartments: StaffingDepartment[];
  onChangeStaffingDepartment: (departmentId?: string) => void;
  /** Healthcare-only live area compliance hint. */
  areaAssessment?: RoomAreaAssessment;
};

function toNonNegativeNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function toNonNegativeInteger(value: string): number {
  return Math.floor(toNonNegativeNumber(value));
}

export function RoomSettings({
  room,
  template,
  vertical,
  floorKind,
  onChangeArea,
  onChangeOxygenTankVolume,
  bedClasses,
  bedCount,
  onChangeBedCount,
  onChangeBedClass,
  onResetBeds,
  staffingDepartments,
  onChangeStaffingDepartment,
  areaAssessment,
}: RoomSettingsProps) {
  const isOxygenTank = template.id === OXYGEN_TANK_TEMPLATE_ID;
  const templateBedClass = bedClasses.find(
    (bedClass) => bedClass.id === template.defaultBedClassId,
  );
  const selectedBedClass = bedClasses.find(
    (bedClass) =>
      bedClass.id === (room.bedClassId ?? template.defaultBedClassId),
  );
  const savedBedClassExists =
    !room.bedClassId ||
    bedClasses.some((bedClass) => bedClass.id === room.bedClassId);
  const hasBedOverride =
    room.bedCount !== undefined || room.bedClassId !== undefined;
  const bedClassGroups = BED_CLASS_GROUPS.map((group) => ({
    label: bedClassGroupLabels[group],
    options: bedClasses
      .filter((bedClass) => bedClass.group === group)
      .map((bedClass) => ({
        value: bedClass.id,
        label: `${bedClass.name}${
          bedClass.includeInBedCount ? "" : " (not in bed total)"
        }`,
      })),
  })).filter((group) => group.options.length > 0);
  const bedLabel =
    vertical === "hospitality" ? "Guest beds" : "Patient beds";
  const bedUnit = templateBedClass?.unitLabel ?? "bed";
  const oxygenRule = isOxygenTank
    ? getOxygenStorageRule(template.id, room.oxygenTankVolumeL)
    : null;
  const isOxygenTankAllowedOnFloor =
    oxygenRule !== null && oxygenRule.allowedFloorKinds.includes(floorKind);
  const defaultDepartment = staffingDepartments.find(
    (department) => department.id === template.defaultStaffingDepartmentId,
  );
  const hint = areaAssessment
    ? areaAssessment.source === "ihfg"
      ? `iHFG minimum: ${formatArea(areaAssessment.minimumAreaSqm)} · template target: ${formatArea(areaAssessment.recommendedAreaSqm)}`
      : `Template target: ${formatArea(areaAssessment.recommendedAreaSqm)} · no verified room-level iHFG minimum`
    : `Template default: ${formatArea(template.defaultAreaSqm)}`;
  const showIhfgMinimumAction =
    areaAssessment?.source === "ihfg" &&
    areaAssessment.minimumAreaSqm !== room.areaSqm;

  return (
    <Disclosure summary="Room settings" className="mt-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Room area (m²)" hint={hint}>
          <Input
            type="number"
            min={0}
            step={1}
            inputMode="decimal"
            value={room.areaSqm}
            onChange={(event) =>
              onChangeArea(toNonNegativeNumber(event.currentTarget.value))
            }
            className="w-28"
            aria-label={`Room area for ${room.name}`}
          />
        </Field>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onChangeArea(template.defaultAreaSqm)}
        >
          Reset to template
        </Button>
        {showIhfgMinimumAction && areaAssessment ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChangeArea(areaAssessment.minimumAreaSqm)}
          >
            Use iHFG minimum
          </Button>
        ) : null}
      </div>
      {oxygenRule ? (
        <div className="mt-3 rounded-xl border border-border bg-muted/40 p-3">
          <div className="flex flex-wrap items-end gap-3">
            <Field
              label={
                <GlossaryTerm term="oxygenStoragePlacement">
                  Tank volume (L)
                </GlossaryTerm>
              }
              hint={oxygenRule.detail}
            >
              <Input
                type="number"
                min={0}
                step={100}
                inputMode="decimal"
                value={room.oxygenTankVolumeL ?? ""}
                onChange={(event) =>
                  onChangeOxygenTankVolume(
                    toNonNegativeNumber(event.currentTarget.value),
                  )
                }
                className="w-32"
                aria-label={`Oxygen tank volume for ${room.name}`}
              />
            </Field>
            <Badge
              variant={
                oxygenRule.placement === "unset"
                  ? "warn"
                  : isOxygenTankAllowedOnFloor
                    ? "good"
                    : "crit"
              }
            >
              {oxygenRule.label}
            </Badge>
          </div>
          {!isOxygenTankAllowedOnFloor ? (
            <p className="mt-2 text-xs font-medium text-crit">
              {oxygenRule.placement === "external"
                ? "Tanks above 5,000 L must be placed in the external oxygen compound. This room cannot remain indoors."
                : "This tank volume is not allowed on the current floor. Choose a permitted floor or change the volume."}
            </p>
          ) : null}
        </div>
      ) : null}
      {areaAssessment ? (
        <div
          role="status"
          aria-live="polite"
          className={`mt-3 rounded-xl border px-3 py-2 text-xs ${
            areaAssessment.status === "below-minimum"
              ? "border-crit/40 bg-crit-soft text-crit"
              : "border-border bg-muted/60 text-muted-foreground"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={roomAreaStatusVariants[areaAssessment.status]}>
              {roomAreaStatusLabels[areaAssessment.status]}
            </Badge>
            <span className="font-medium">
              {formatArea(areaAssessment.areaSqm)}
            </span>
            <span>
              {areaAssessment.source === "ihfg"
                ? `iHFG minimum ${formatArea(areaAssessment.minimumAreaSqm)}`
                : `template target ${formatArea(areaAssessment.minimumAreaSqm)}`}
            </span>
          </div>
          <p className="mt-1 leading-5">{areaAssessment.message}</p>
        </div>
      ) : null}

      <div className="mt-4 border-t border-border pt-3">
        <div className="flex flex-wrap items-end gap-3">
          <Field
            label={bedLabel}
            hint={`Template default: ${formatBedCount(template.patientBeds, bedUnit)}. A count of 0 is valid.`}
          >
            <Input
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={room.bedCount ?? bedCount}
              onChange={(event) =>
                onChangeBedCount(
                  toNonNegativeInteger(event.currentTarget.value),
                )
              }
              className="w-24"
              aria-label={`${bedLabel} for ${room.name}`}
            />
          </Field>
          <Field
            label="Bed class"
            hint={
              templateBedClass
                ? `Template default: ${templateBedClass.name}.`
                : "This template has no default bed class; choose one."
            }
          >
            <Select
              value={savedBedClassExists ? (room.bedClassId ?? "") : ""}
              groups={bedClassGroups}
              placeholder={
                templateBedClass
                  ? `Use template default (${templateBedClass.name})`
                  : "Use template default (none)"
              }
              onChange={(event) =>
                onChangeBedClass(event.currentTarget.value || undefined)
              }
              aria-label={`Bed class for ${room.name}`}
              className="max-w-sm"
            />
          </Field>
          <Button
            variant="ghost"
            size="sm"
            onClick={onResetBeds}
            disabled={!hasBedOverride}
          >
            Reset to template
          </Button>
        </div>
        {selectedBedClass && !selectedBedClass.includeInBedCount ? (
          <p className="mt-2 text-xs font-medium text-muted-foreground">
            {selectedBedClass.name} is shown separately and is not included in
            the headline bed total.
          </p>
        ) : null}
        {!savedBedClassExists ? (
          <p className="mt-2 text-xs font-medium text-warn">
            The saved bed class no longer exists in the catalogue. Choose a
            class or reset the room to its template default.
          </p>
        ) : null}
        {bedCount === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">
            This room currently contributes no{" "}
            {vertical === "hospitality" ? "guest beds" : "patient beds"} to the
            plan.
          </p>
        ) : null}
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <Field
          label="Staffing department"
          hint={
            defaultDepartment
              ? `Template default: ${defaultDepartment.name}. The HR tab groups this room under the selected department.`
              : "This room template has no default staffing department."
          }
        >
          <Select
            value={room.staffingDepartmentId ?? ""}
            options={staffingDepartments.map((department) => ({
              value: department.id,
              label: department.name,
            }))}
            placeholder={
              defaultDepartment
                ? `Use template default (${defaultDepartment.name})`
                : "Use template default (none)"
            }
            onChange={(event) =>
              onChangeStaffingDepartment(
                event.currentTarget.value || undefined,
              )
            }
            aria-label={`Staffing department for ${room.name}`}
            className="max-w-md"
          />
        </Field>
        {room.staffingDepartmentId ? (
          <Button
            variant="ghost"
            size="sm"
            className="mt-2"
            onClick={() => onChangeStaffingDepartment(undefined)}
          >
            Use template default
          </Button>
        ) : null}
      </div>
    </Disclosure>
  );
}
