"use client";

import { Badge } from "@/components/badge";
import { Icon } from "@/components/icons";
import {
  bathroomTypeLabels,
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
  BATHROOM_TYPE_ORDER,
  BED_CLASS_GROUPS,
  formatBedCount,
  getOxygenStorageRule,
  getRoomBathroomType,
  getRoomMaxBedCount,
  getVerticalFeatures,
  hasAccessibleBathroom,
  isRoomAccessible,
  OXYGEN_TANK_TEMPLATE_ID,
} from "@/lib/planner";
import type {
  BathroomType,
  BedClass,
  FloorKind,
  PlacedRoom,
  PlannerVertical,
  RoomAreaAssessment,
  RoomTemplate,
  StaffingDepartment,
} from "@/lib/types";

import { EgyCodeAreaSummary } from "./egy-code-area-summary";
import { RoomStaffingField } from "./room-staffing-field";
import type { RoomEgyCodeView } from "./types";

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
  studentSeats: number;
  onChangeStudentSeats: (studentSeats: number) => void;
  onResetStudentSeats: () => void;
  onChangeBathroomType: (bathroomType?: BathroomType) => void;
  onChangeAccessibleBathroom: (accessibleBathroom?: boolean) => void;
  onChangeAccessible: (accessible?: boolean) => void;
  /** Departments available to this vertical's staffing summary. */
  staffingDepartments: StaffingDepartment[];
  onChangeStaffingDepartment: (departmentId?: string) => void;
  /** Open the disclosure by default in the focused Rooms step. */
  openSettings?: boolean;
  /** Healthcare-only live area compliance hint. */
  areaAssessment?: RoomAreaAssessment;
  /** Healthcare-only GAHAR-EgyCode room specification and area check. */
  egyCode?: RoomEgyCodeView;
  /** Viewer can see room settings but cannot change them. */
  readOnly?: boolean;
};

function toNonNegativeNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function toNonNegativeInteger(value: string): number {
  return Math.floor(toNonNegativeNumber(value));
}

function limitBedCount(value: number, max: number | undefined): number {
  return max === undefined ? value : Math.min(value, max);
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
  studentSeats,
  onChangeStudentSeats,
  onResetStudentSeats,
  onChangeBathroomType,
  onChangeAccessibleBathroom,
  onChangeAccessible,
  staffingDepartments,
  onChangeStaffingDepartment,
  openSettings = false,
  areaAssessment,
  egyCode,
  readOnly = false,
}: RoomSettingsProps) {
  const features = getVerticalFeatures(vertical);
  const bathroomType = getRoomBathroomType(room, template);
  const accessible = isRoomAccessible(room, template);
  const accessibleBathroom = hasAccessibleBathroom(room, template);
  const hasBathroomOverride =
    room.bathroomType !== undefined ||
    room.accessibleBathroom !== undefined ||
    room.accessible !== undefined;
  const templateBathroomType = template.bathroomType ?? "none";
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
  const maxBedCount = getRoomMaxBedCount(template.id);
  const savedBedCount = room.bedCount ?? bedCount;
  const editableBedCount =
    maxBedCount === undefined
      ? savedBedCount
      : Math.min(savedBedCount, maxBedCount);
  const bedHint = `Template default: ${formatBedCount(
    template.patientBeds,
    bedUnit,
  )}. A count of 0 is valid.${
    maxBedCount !== undefined
      ? ` This is a single-patient room, so the count cannot exceed ${formatBedCount(
          maxBedCount,
          bedUnit,
        )}.`
      : ""
  }`;
  const oxygenRule = isOxygenTank
    ? getOxygenStorageRule(template.id, room.oxygenTankVolumeL)
    : null;
  const isOxygenTankAllowedOnFloor =
    oxygenRule !== null && oxygenRule.allowedFloorKinds.includes(floorKind);
  const baseAreaHint = areaAssessment
    ? areaAssessment.basis === "bed" &&
      areaAssessment.perBedAreaSqm !== undefined
      ? areaAssessment.minimumAreaSqm ===
        areaAssessment.bedCount * areaAssessment.perBedAreaSqm
        ? `Minimum for ${areaAssessment.bedCount} ${bedUnit}${
            areaAssessment.bedCount === 1 ? "" : "s"
          }: ${formatArea(areaAssessment.minimumAreaSqm)} · ${
            areaAssessment.perBedAreaSqm
          } m² per ${bedUnit}`
        : `Minimum: ${formatArea(
            areaAssessment.minimumAreaSqm,
          )} · ${areaAssessment.perBedAreaSqm} m² per ${bedUnit} for ${
            areaAssessment.bedCount
          } ${bedUnit}${areaAssessment.bedCount === 1 ? "" : "s"}`
      : areaAssessment.source === "ihfg"
        ? `iHFG minimum: ${formatArea(areaAssessment.minimumAreaSqm)} · template target: ${formatArea(areaAssessment.recommendedAreaSqm)}`
        : `Template target: ${formatArea(areaAssessment.recommendedAreaSqm)} · no verified room-level iHFG minimum`
    : `Template default: ${formatArea(template.defaultAreaSqm)}`;
  const egyCodeMinimum =
    egyCode &&
    egyCode.area.basisType !== "other" &&
    egyCode.area.status !== "not-specified"
      ? egyCode.area.minimumAreaSqm
      : undefined;
  const egyCodeHint = egyCode
    ? egyCode.area.basisType === "other" &&
      egyCode.area.minimumAreaSqm !== undefined
      ? `GAHAR-EgyCode reference minimum: ${formatArea(egyCode.area.minimumAreaSqm)} (basis not modelled)`
      : egyCodeMinimum !== undefined
        ? `GAHAR-EgyCode minimum: ${formatArea(egyCodeMinimum)}`
        : "GAHAR-EgyCode: no room-level minimum"
    : null;
  const hint = egyCodeHint
    ? `${baseAreaHint} · ${egyCodeHint}`
    : baseAreaHint;
  const effectiveMinimumAreaSqm = Math.max(
    areaAssessment?.minimumAreaSqm ?? 0,
    egyCodeMinimum ?? 0,
  );
  const showMinimumAction =
    effectiveMinimumAreaSqm > 0 && effectiveMinimumAreaSqm !== room.areaSqm;

  return (
    <Disclosure
      summary="Room settings"
      className="mt-3"
      open={openSettings ? true : undefined}
    >
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Room area (m²)" hint={hint}>
          <Input disabled={readOnly}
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
        {!readOnly ? (
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                onChangeArea(
                  areaAssessment?.recommendedAreaSqm ?? template.defaultAreaSqm,
                )
              }
            >
              Reset to template
            </Button>
            {showMinimumAction ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onChangeArea(effectiveMinimumAreaSqm)}
              >
                Use minimum
              </Button>
            ) : null}
          </>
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
              <Input disabled={readOnly}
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
      {areaAssessment || egyCode ? (
        <div role="status" aria-live="polite" className="mt-3 space-y-2">
          {areaAssessment ? (
            <div
              className={`rounded-xl border px-3 py-2 text-xs ${
                areaAssessment.status === "below-minimum"
                  ? "border-crit/40 bg-crit-soft text-crit"
                  : "border-border bg-muted/60 text-muted-foreground"
              }`}
            >
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide">
                iHFG / template area check
              </p>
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
                    : areaAssessment.source === "local-rule"
                      ? `local bed minimum ${formatArea(areaAssessment.minimumAreaSqm)}`
                      : `template target ${formatArea(areaAssessment.minimumAreaSqm)}`}
                </span>
              </div>
              <p className="mt-1 leading-5">{areaAssessment.message}</p>
            </div>
          ) : null}
          {egyCode ? (
            <EgyCodeAreaSummary
              area={egyCode.area}
              spec={egyCode.spec}
              showHeading
              showMatch
            />
          ) : null}
        </div>
      ) : null}
      {showMinimumAction && areaAssessment && egyCode && egyCodeMinimum !== undefined ? (
        <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
          “Use minimum” applies the higher of the iHFG/template minimum and the
          GAHAR-EgyCode room minimum; the iHFG status stays the planner&apos;s
          area of record.
        </p>
      ) : null}

      {features.beds ? (
        <div className="mt-4 border-t border-border pt-3">
          <div className="flex flex-wrap items-end gap-3">
            <Field label={bedLabel} hint={bedHint}>
              <Input disabled={readOnly}
                type="number"
                min={0}
                max={maxBedCount}
                step={1}
                inputMode="numeric"
                value={editableBedCount}
                onChange={(event) =>
                  onChangeBedCount(
                    limitBedCount(
                      toNonNegativeInteger(event.currentTarget.value),
                      maxBedCount,
                    ),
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
              <Select disabled={readOnly}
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
            {!readOnly ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={onResetBeds}
                disabled={!hasBedOverride}
              >
                Reset to template
              </Button>
            ) : null}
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
          {maxBedCount !== undefined && savedBedCount > maxBedCount ? (
            <p className="mt-2 text-xs font-medium text-warn">
              This room is single-patient. The saved count was limited to{" "}
              {formatBedCount(maxBedCount, bedUnit)}.
            </p>
          ) : null}
          {bedCount === 0 ? (
            <p className="mt-2 text-xs text-muted-foreground">
              This room currently contributes no{" "}
              {vertical === "hospitality" ? "guest beds" : "patient beds"} to
              the plan.
            </p>
          ) : null}
        </div>
      ) : null}

      {features.studentSeats ? (
        <div className="mt-4 border-t border-border pt-3">
          <div className="flex flex-wrap items-end gap-3">
            <Field
              label="Student seats"
              hint={`Template default: ${template.defaultStudentSeats ?? 0}. A count of 0 is valid.`}
            >
              <Input disabled={readOnly}
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={studentSeats}
                onChange={(event) =>
                  onChangeStudentSeats(
                    toNonNegativeInteger(event.currentTarget.value),
                  )
                }
                className="w-24"
                aria-label={`Student seats for ${room.name}`}
              />
            </Field>
            {!readOnly ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={onResetStudentSeats}
                disabled={room.studentSeats === undefined}
              >
                Reset to template
              </Button>
            ) : null}
          </div>
          {studentSeats === 0 ? (
            <p className="mt-2 text-xs text-muted-foreground">
              This room currently contributes no student seats to the plan.
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 border-t border-border pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Icon name="bath" className="size-4 text-brand" />
            Bathroom &amp; accessibility
          </p>
          {!readOnly && hasBathroomOverride ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onChangeBathroomType(undefined);
                onChangeAccessibleBathroom(undefined);
                onChangeAccessible(undefined);
              }}
            >
              Reset to template
            </Button>
          ) : null}
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <Field
            label="Bathroom"
            hint={`Template default: ${bathroomTypeLabels[templateBathroomType]}.`}
          >
            <Select disabled={readOnly}
              value={room.bathroomType ?? ""}
              placeholder={`Use template default (${bathroomTypeLabels[templateBathroomType]})`}
              options={BATHROOM_TYPE_ORDER.map((type) => ({
                value: type,
                label: bathroomTypeLabels[type],
              }))}
              onChange={(event) => {
                const value = event.currentTarget.value;
                onChangeBathroomType(
                  BATHROOM_TYPE_ORDER.includes(value as BathroomType)
                    ? (value as BathroomType)
                    : undefined,
                );
              }}
              aria-label={`Bathroom type for ${room.name}`}
              className="max-w-sm"
            />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <label className="flex cursor-pointer items-center gap-2 focus-within:ring-2 focus-within:ring-brand">
            <input
              type="checkbox"
              disabled={readOnly}
              checked={accessibleBathroom}
              onChange={(event) =>
                onChangeAccessibleBathroom(event.currentTarget.checked)
              }
              className="h-4 w-4 accent-brand"
            />
            <span>Accessible bathroom</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 focus-within:ring-2 focus-within:ring-brand">
            <input
              type="checkbox"
              disabled={readOnly}
              checked={accessible}
              onChange={(event) =>
                onChangeAccessible(event.currentTarget.checked)
              }
              className="h-4 w-4 accent-brand"
            />
            <span>Step-free / wheelchair accessible room</span>
          </label>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Current: {bathroomTypeLabels[bathroomType]}
          {accessibleBathroom ? " · accessible bathroom" : ""}
          {accessible ? " · accessible room" : ""}. Shared restroom blocks on
          each floor cover rooms without an ensuite.
        </p>
      </div>

      <RoomStaffingField
        room={room}
        template={template}
        staffingDepartments={staffingDepartments}
        readOnly={readOnly}
        onChangeStaffingDepartment={onChangeStaffingDepartment}
      />
    </Disclosure>
  );
}
