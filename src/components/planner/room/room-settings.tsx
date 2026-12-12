"use client";

import { Badge } from "@/components/badge";
import {
  roomAreaStatusLabels,
  roomAreaStatusVariants,
} from "@/components/labels";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatArea } from "@/lib/format";
import type { PlacedRoom, RoomAreaAssessment, RoomTemplate } from "@/lib/types";

type RoomSettingsProps = {
  room: PlacedRoom;
  template: RoomTemplate;
  onChangeArea: (areaSqm: number) => void;
  /** Healthcare-only live area compliance hint. */
  areaAssessment?: RoomAreaAssessment;
};

function toNonNegativeNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export function RoomSettings({
  room,
  template,
  onChangeArea,
  areaAssessment,
}: RoomSettingsProps) {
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
    </Disclosure>
  );
}
