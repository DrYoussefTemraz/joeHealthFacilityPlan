"use client";

import { Badge } from "@/components/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { GlossaryTerm } from "@/components/ui/glossary-term";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatArea } from "@/lib/format";
import { cn } from "@/lib/cn";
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
  const unallocatedAreaSqm = floor.grossAreaSqm - netRoomAreaSqm;
  const layoutAreaBelowRoomArea =
    netRoomAreaSqm > 0 && floor.grossAreaSqm < netRoomAreaSqm;
  const floorOverFootprintAreaSqm =
    isFootprintConfigured &&
    floor.grossAreaSqm > footprintAreaSqm + 0.5
      ? floor.grossAreaSqm - footprintAreaSqm
      : 0;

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
          <span
            className={cn(
              "font-semibold",
              unallocatedAreaSqm < 0 ? "text-crit" : "text-foreground",
            )}
          >
            {formatArea(unallocatedAreaSqm)}
          </span>
        </span>

        {floorOverFootprintAreaSqm > 0 ? (
          <Badge variant="crit">
            Over fingerprint by {formatArea(floorOverFootprintAreaSqm)}
          </Badge>
        ) : null}

        {layoutAreaBelowRoomArea ? (
          <Badge variant="warn">
            Floor layout area is below room area
          </Badge>
        ) : null}

        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          disabled={netRoomAreaSqm <= 0}
          onClick={() => onChange({ grossAreaSqm: netRoomAreaSqm })}
        >
          Use room area
        </Button>
      </div>
    </div>
  );
}
