"use client";

import { Badge } from "@/components/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  getOxygenTankRule,
  OXYGEN_TANK_FIXED_VOLUME_L,
} from "@/lib/planner";
import type { FloorKind } from "@/lib/types";

type OxygenTankAddPromptProps = {
  floorKind: FloorKind;
  volumeInput: string;
  areaInput: string;
  onVolumeChange: (value: string) => void;
  onAreaChange: (value: string) => void;
  onAddIndoor: () => void;
  onAddExternal: () => void;
  onCancel: () => void;
};

function toNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export function OxygenTankAddPrompt({
  floorKind,
  volumeInput,
  areaInput,
  onVolumeChange,
  onAreaChange,
  onAddIndoor,
  onAddExternal,
  onCancel,
}: OxygenTankAddPromptProps) {
  const volumeL = toNumber(volumeInput);
  const compoundAreaSqm = toNumber(areaInput);
  const rule = getOxygenTankRule(volumeL);
  const isIndoor =
    rule.placement === "portable" || rule.placement === "fixed";
  const isAllowedOnFloor = rule.allowedFloorKinds.includes(floorKind);
  const canAddIndoor = isIndoor && isAllowedOnFloor;
  const canAddExternal =
    rule.placement === "external" && compoundAreaSqm > 0;
  const blockedFloorMessage =
    rule.placement === "fixed"
      ? "Fixed 5,000 L tanks are ground-floor only. Add this tank from the ground floor or enter a volume below 5,000 L."
      : "Oxygen storage is limited to ground and basement floors.";
  const statusVariant =
    rule.placement === "unset"
      ? ("warn" as const)
      : isIndoor && !isAllowedOnFloor
        ? ("crit" as const)
        : rule.placement === "external"
          ? ("brand" as const)
          : ("good" as const);
  const statusDetail =
    isIndoor && !isAllowedOnFloor ? blockedFloorMessage : rule.detail;

  return (
    <section
      aria-label="Oxygen tank setup"
      className="mt-4 rounded-2xl border border-brand/30 bg-brand-soft/40 p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">Add oxygen tank storage</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Enter the tank volume before adding it. The planner applies the
            placement rule and keeps the volume with the room.
          </p>
        </div>
        <Badge variant={statusVariant}>{rule.label}</Badge>
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-3">
        <Field
          label="Tank volume (L)"
          hint="Under 5,000 L is portable; exactly 5,000 L is fixed; above 5,000 L is external."
        >
          <Input
            type="number"
            min={0}
            step={100}
            inputMode="decimal"
            value={volumeInput}
            onChange={(event) => onVolumeChange(event.currentTarget.value)}
            className="w-32"
            aria-label="Oxygen tank volume in litres"
          />
        </Field>

        {rule.placement === "external" ? (
          <Field
            label="Compound area (m²)"
            hint="Included in total building area, not deducted from the government allowance."
          >
            <Input
              type="number"
              min={0}
              step={1}
              inputMode="decimal"
              value={areaInput}
              onChange={(event) => onAreaChange(event.currentTarget.value)}
              className="w-32"
              aria-label="External oxygen compound area in square metres"
            />
          </Field>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {rule.placement === "external" ? (
            <Button
              size="sm"
              onClick={onAddExternal}
              disabled={!canAddExternal}
            >
              Add external compound
            </Button>
          ) : (
            <Button size="sm" onClick={onAddIndoor} disabled={!canAddIndoor}>
              Add tank
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>

      <div
        role="status"
        aria-live="polite"
        className={`mt-3 rounded-xl border px-3 py-2 text-xs ${
          statusVariant === "crit"
            ? "border-crit/40 bg-crit-soft text-crit"
            : statusVariant === "warn"
              ? "border-warn/40 bg-warn-soft text-warn"
              : "border-border bg-background text-muted-foreground"
        }`}
      >
        <p className="font-medium">{rule.label}</p>
        <p className="mt-0.5 leading-5">{statusDetail}</p>
        {rule.placement === "fixed" ? (
          <p className="mt-1 text-[11px]">
            The boundary is exactly {OXYGEN_TANK_FIXED_VOLUME_L.toLocaleString("en-US")} L; lower
            volumes use the portable rule.
          </p>
        ) : null}
      </div>
    </section>
  );
}
