"use client";

import { Badge } from "@/components/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { GlossaryTerm } from "@/components/ui/glossary-term";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatArea } from "@/lib/format";
import { cn } from "@/lib/cn";
import {
  calculateFloorNonRoomSummary,
  isAllowanceExcludedFloor,
} from "@/lib/planner";
import type { Floor, FloorKind, FloorPatch } from "@/lib/types";

type FloorSettingsProps = {
  floor: Floor;
  netRoomAreaSqm: number;
  landAreaSqm: number;
  footprintAreaSqm: number;
  isFootprintConfigured: boolean;
  readOnly?: boolean;
  onChange: (patch: FloorPatch) => void;
};

const floorKindOptions: Array<{ value: FloorKind; label: string }> = [
  { value: "parking", label: "Parking" },
  { value: "basement", label: "Basement" },
  { value: "ground", label: "Ground" },
  { value: "upper", label: "Upper floor" },
];

function toNonNegativeNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export function FloorSettings({
  floor,
  netRoomAreaSqm,
  landAreaSqm,
  footprintAreaSqm,
  isFootprintConfigured,
  readOnly = false,
  onChange,
}: FloorSettingsProps) {
  const isLayoutConfigured = floor.grossAreaSqm > 0;
  const unallocatedAreaSqm = isLayoutConfigured
    ? Math.max(floor.grossAreaSqm - netRoomAreaSqm, 0)
    : null;
  const overAllocatedAreaSqm = isLayoutConfigured
    ? Math.max(netRoomAreaSqm - floor.grossAreaSqm, 0)
    : 0;
  const isExcludedFloor = isAllowanceExcludedFloor(floor);
  const limitAreaSqm = isExcludedFloor ? landAreaSqm : footprintAreaSqm;
  const isLimitConfigured = isExcludedFloor
    ? landAreaSqm > 0
    : isFootprintConfigured;
  const overLimitAreaSqm =
    isLimitConfigured && floor.grossAreaSqm > limitAreaSqm + 0.5
      ? floor.grossAreaSqm - limitAreaSqm
      : 0;
  const nonRoomSummary = calculateFloorNonRoomSummary(
    floor,
    netRoomAreaSqm,
  );
  const suggestedGrossAreaSqm =
    nonRoomSummary.suggestedGrossAreaSqm === null
      ? null
      : Math.round(nonRoomSummary.suggestedGrossAreaSqm * 100) / 100;
  const canUseSuggestedLayout =
    suggestedGrossAreaSqm !== null &&
    suggestedGrossAreaSqm > netRoomAreaSqm + 0.5 &&
    Math.abs(suggestedGrossAreaSqm - floor.grossAreaSqm) > 0.5;

  return (
    <div className="mt-4 rounded-xl border border-border bg-muted/30 p-3">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Field
          label={<GlossaryTerm term="floorType">Floor type</GlossaryTerm>}
        >
          <Select disabled={readOnly}
            value={floor.kind}
            onChange={(event) =>
              onChange({ kind: event.currentTarget.value as FloorKind })
            }
            options={floorKindOptions}
            aria-label={`Floor type for ${floor.name}`}
          />
        </Field>

        <Field
          label={<GlossaryTerm term="floorLevel">Level</GlossaryTerm>}
        >
          <Input disabled={readOnly}
            type="number"
            step={1}
            inputMode="numeric"
            value={floor.level}
            onChange={(event) =>
              onChange({
                level: Number(event.currentTarget.value) || 0,
              })
            }
            aria-label={`Level for ${floor.name}`}
          />
        </Field>

        <Field
          label={
            <GlossaryTerm term="floorLayoutArea">
              Floor layout area (m²)
            </GlossaryTerm>
          }
          hint={
            isLimitConfigured
              ? isExcludedFloor
                ? `Land area limit: ${formatArea(landAreaSqm)} · not deducted from the government allowance`
                : `Foot Print limit: ${formatArea(footprintAreaSqm)} · counted against the government allowance`
              : isExcludedFloor
                ? "Set land area to check the limit."
                : "Set land area and Foot Print % to check the limit."
          }
        >
          <Input disabled={readOnly}
            type="number"
            min={0}
            step={1}
            inputMode="decimal"
            value={floor.grossAreaSqm}
            onChange={(event) =>
              onChange({
                grossAreaSqm: toNonNegativeNumber(
                  event.currentTarget.value,
                ),
              })
            }
            aria-label={`Floor layout area for ${floor.name}`}
          />
        </Field>

        {floor.kind === "parking" ? (
          <Field
            label={
              <GlossaryTerm term="parkingSpaces">
                Parking spaces
              </GlossaryTerm>
            }
          >
            <Input disabled={readOnly}
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={floor.parkingSpaces ?? 0}
              onChange={(event) =>
                onChange({
                  parkingSpaces: toNonNegativeNumber(
                    event.currentTarget.value,
                  ),
                })
              }
              aria-label={`Parking spaces on ${floor.name}`}
            />
          </Field>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span>
          <GlossaryTerm term="netRoomArea">Net room area</GlossaryTerm>:{" "}
          <span className="font-semibold text-foreground">
            {formatArea(netRoomAreaSqm)}
          </span>
        </span>
        <span>
          <GlossaryTerm term="unallocatedArea">Unallocated</GlossaryTerm>:{" "}
          <span className="font-semibold tabular-nums text-foreground">
            {unallocatedAreaSqm === null
              ? "—"
              : formatArea(unallocatedAreaSqm)}
          </span>
        </span>

        {isExcludedFloor ? (
          <span>Not deducted from the government allowance.</span>
        ) : null}

        {overLimitAreaSqm > 0 ? (
          <Badge variant="crit">
            {isExcludedFloor ? "Over land area by" : "Over Foot Print by"}{" "}
            {formatArea(overLimitAreaSqm)}
          </Badge>
        ) : null}

        {overAllocatedAreaSqm > 0.5 ? (
          <Badge variant="warn">
            Over-allocated by {formatArea(overAllocatedAreaSqm)}
          </Badge>
        ) : null}

        {!readOnly ? (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={netRoomAreaSqm <= 0}
              onClick={() => onChange({ grossAreaSqm: netRoomAreaSqm })}
            >
              Use room area
            </Button>
            {canUseSuggestedLayout && suggestedGrossAreaSqm !== null ? (
              <Button
                size="sm"
                onClick={() =>
                  onChange({ grossAreaSqm: suggestedGrossAreaSqm })
                }
              >
                Use suggested ({formatArea(suggestedGrossAreaSqm)})
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {isLayoutConfigured &&
      unallocatedAreaSqm !== null &&
      unallocatedAreaSqm <= 0.5 &&
      overAllocatedAreaSqm <= 0.5 &&
      netRoomAreaSqm > 0 ? (
        <p
          className={cn(
            "mt-2 text-[11px]",
            nonRoomSummary.totalPercent !== null &&
            nonRoomSummary.totalPercent > 0
              ? "text-warn"
              : "text-muted-foreground",
          )}
        >
          {nonRoomSummary.totalPercent !== null &&
          nonRoomSummary.totalPercent > 0
            ? "The layout area equals net room area, so there is no space left for non-room areas. Increase the layout area or use the suggested layout."
            : "The layout area equals net room area. Increase it if you need space for corridors, walls, MEP, or other non-room areas."}
        </p>
      ) : null}
    </div>
  );
}
