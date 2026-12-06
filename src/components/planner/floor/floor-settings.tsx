"use client";

import { Badge } from "@/components/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { GlossaryTerm } from "@/components/ui/glossary-term";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatArea } from "@/lib/format";
import { cn } from "@/lib/cn";
import { calculateFloorNonRoomSummary } from "@/lib/planner";
import type { Floor, FloorKind, FloorPatch } from "@/lib/types";

type FloorSettingsProps = {
  floor: Floor;
  netRoomAreaSqm: number;
  footprintAreaSqm: number;
  isFootprintConfigured: boolean;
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
  footprintAreaSqm,
  isFootprintConfigured,
  onChange,
}: FloorSettingsProps) {
  const isLayoutConfigured = floor.grossAreaSqm > 0;
  const unallocatedAreaSqm = isLayoutConfigured
    ? Math.max(floor.grossAreaSqm - netRoomAreaSqm, 0)
    : null;
  const overAllocatedAreaSqm = isLayoutConfigured
    ? Math.max(netRoomAreaSqm - floor.grossAreaSqm, 0)
    : 0;
  const floorOverFootprintAreaSqm =
    isFootprintConfigured &&
    floor.grossAreaSqm > footprintAreaSqm + 0.5
      ? floor.grossAreaSqm - footprintAreaSqm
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
          <Select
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
          <Input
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
            isFootprintConfigured
              ? `Fingerprint limit: ${formatArea(footprintAreaSqm)}`
              : "Set land area and fingerprint % to check the limit."
          }
        >
          <Input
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
            <Input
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

        {floorOverFootprintAreaSqm > 0 ? (
          <Badge variant="crit">
            Over fingerprint by {formatArea(floorOverFootprintAreaSqm)}
          </Badge>
        ) : null}

        {overAllocatedAreaSqm > 0.5 ? (
          <Badge variant="warn">
            Over-allocated by {formatArea(overAllocatedAreaSqm)}
          </Badge>
        ) : null}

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
      </div>

      {isLayoutConfigured &&
      unallocatedAreaSqm !== null &&
      unallocatedAreaSqm <= 0.5 &&
      overAllocatedAreaSqm <= 0.5 &&
      netRoomAreaSqm > 0 ? (
        <p
          className={cn(
            "mt-2 text-[11px]",
            nonRoomSummary.totalPercent > 0
              ? "text-warn"
              : "text-muted-foreground",
          )}
        >
          {nonRoomSummary.totalPercent > 0
            ? "The layout area equals net room area, so there is no space left for non-room areas. Increase the layout area or use the suggested layout."
            : "The layout area equals net room area. Increase it if you need space for corridors, walls, MEP, or other non-room areas."}
        </p>
      ) : null}
    </div>
  );
}
