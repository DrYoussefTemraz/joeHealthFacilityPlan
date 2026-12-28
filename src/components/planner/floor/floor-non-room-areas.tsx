"use client";

import { Badge } from "@/components/badge";
import { Button } from "@/components/ui/button";
import { GlossaryTerm } from "@/components/ui/glossary-term";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/cn";
import { formatArea } from "@/lib/format";
import {
  calculateFloorNonRoomSummary,
  getNonRoomAreaSqm,
} from "@/lib/planner";
import type {
  Floor,
  NonRoomAreaLinePatch,
} from "@/lib/types";

type FloorNonRoomAreasProps = {
  floor: Floor;
  netRoomAreaSqm: number;
  readOnly?: boolean;
  onAdd: (label?: string) => void;
  onUpdate: (lineId: string, patch: NonRoomAreaLinePatch) => void;
  onRemove: (lineId: string) => void;
  onUseRoomArea: (grossAreaSqm: number) => void;
  onUseSuggestedGross: (grossAreaSqm: number) => void;
};

const generalSuggestions = [
  "Corridors",
  "Stairs and lifts",
  "Lobby / reception",
  "Walls and structure",
  "MEP and shafts",
  "Storage / support",
  "Other",
];

const parkingSuggestions = [
  "Parking circulation",
  "Ramps",
  "Parking structure",
  "MEP and shafts",
  "Other",
];

function toNonNegativeNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function formatPercentValue(value: number): string {
  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
  }).format(value)}%`;
}

function formatPercentOrDash(value: number | null): string {
  return value === null ? "—" : formatPercentValue(value);
}

function formatAreaOrDash(value: number | null): string {
  return value === null ? "—" : formatArea(value);
}

export function FloorNonRoomAreas({
  floor,
  netRoomAreaSqm,
  readOnly = false,
  onAdd,
  onUpdate,
  onRemove,
  onUseRoomArea,
  onUseSuggestedGross,
}: FloorNonRoomAreasProps) {
  const lines = floor.nonRoomAreas ?? [];
  const suggestions =
    floor.kind === "parking" ? parkingSuggestions : generalSuggestions;
  const {
    totalPercent,
    isLayoutConfigured,
    definedAreaSqm,
    actualUnallocatedAreaSqm,
    actualNonRoomPercent,
    overAllocatedAreaSqm,
    differenceAreaSqm,
    suggestedGrossAreaSqm,
  } = calculateFloorNonRoomSummary(floor, netRoomAreaSqm);
  const suggestedGross = suggestedGrossAreaSqm ?? 0;
  const suggestedGrossRounded = Math.round(suggestedGross * 100) / 100;
  const canEstimate = suggestedGrossAreaSqm !== null;

  const status =
    totalPercent !== null && totalPercent > 100
      ? {
          variant: "crit" as const,
          label: "Over 100%",
          detail:
            "Defined non-room area exceeds the floor's layout area.",
        }
      : !isLayoutConfigured
        ? {
            variant: "warn" as const,
            label: "Set layout area",
            detail:
              netRoomAreaSqm > 0
                ? "Enter the floor layout area, use the room area, or use the suggested layout area."
                : "Enter the floor layout area or add rooms or non-room areas to estimate it.",
          }
        : overAllocatedAreaSqm > 0.5
          ? {
              variant: "warn" as const,
              label: "Rooms exceed layout",
              detail: `Net room area is ${formatArea(
                overAllocatedAreaSqm,
              )} larger than the floor's layout area.`,
            }
          : actualUnallocatedAreaSqm !== null &&
              actualUnallocatedAreaSqm <= 0.5 &&
              definedAreaSqm > 0.5
            ? {
                variant: "warn" as const,
                label: "No unallocated area",
                detail:
                  "The layout area is fully occupied by rooms. Increase the floor layout area or reduce the non-room areas.",
              }
            : differenceAreaSqm !== null && differenceAreaSqm > 0.5
              ? {
                  variant: "warn" as const,
                  label: "Breakdown exceeds unallocated",
                  detail: `Defined non-room area is ${formatArea(
                    differenceAreaSqm,
                  )} above the actual unallocated area.`,
                }
              : differenceAreaSqm !== null && differenceAreaSqm < -0.5
                ? {
                    variant: "neutral" as const,
                    label: "Unassigned area",
                    detail: `${formatArea(
                      Math.abs(differenceAreaSqm),
                    )} of unallocated area is not assigned to a non-room type.`,
                  }
                : {
                    variant: "good" as const,
                    label: "Breakdown matches",
                    detail:
                      "Defined non-room area matches the unallocated area.",
                  };

  const detailClass =
    status.variant === "crit"
      ? "text-crit"
      : status.variant === "warn"
        ? "text-warn"
        : "text-muted-foreground";

  return (
    <div className="mt-3 rounded-xl border border-border bg-background p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold">
            <GlossaryTerm term="nonRoomBreakdown">
              Non-room area breakdown
            </GlossaryTerm>
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Enter each area in m². Its percentage of the layout area is
            calculated automatically.
          </p>
        </div>
        <Badge variant={status.variant}>{status.label}</Badge>
      </div>

      {!isLayoutConfigured ? (
        <div className="mt-3 rounded-lg border border-warn/30 bg-warn-soft p-3 text-xs">
          <p className="font-medium text-foreground">
            Set the floor layout area to calculate non-room percentages.
          </p>
          <p className="mt-0.5 text-muted-foreground">
            Areas are saved; percentages appear once a layout area is set.
          </p>
          {!readOnly ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {netRoomAreaSqm > 0 ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onUseRoomArea(netRoomAreaSqm)}
                >
                  Use room area ({formatArea(netRoomAreaSqm)})
                </Button>
              ) : null}
              {canEstimate ? (
                <Button
                  size="sm"
                  onClick={() => onUseSuggestedGross(suggestedGrossRounded)}
                >
                  Use suggested layout ({formatArea(suggestedGrossRounded)})
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {lines.length === 0 ? (
        <p className="mt-3 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
          No non-room types yet. Add corridors, stairs, walls, MEP or other
          space to explain the unallocated area.
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          <div className="hidden grid-cols-[minmax(0,1fr)_6rem_6rem_2rem] gap-2 text-[11px] font-medium text-muted-foreground sm:grid">
            <span>Type</span>
            <span>Area (m²)</span>
            <span className="text-right">% of layout</span>
            <span />
          </div>
          {lines.map((line) => {
            const lineAreaSqm = getNonRoomAreaSqm(
              line,
              floor.grossAreaSqm,
            );

            return (
              <div
                key={line.id}
                className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_6rem_6rem_2rem] sm:items-center"
              >
                <Input disabled={readOnly}
                  value={line.label}
                  onChange={(event) =>
                    onUpdate(line.id, {
                      label: event.currentTarget.value,
                    })
                  }
                  className="py-1.5 text-xs"
                  aria-label="Non-room area type"
                  placeholder="e.g. Corridors"
                />
                <Input disabled={readOnly}
                  type="number"
                  min={0}
                  step={0.5}
                  inputMode="decimal"
                  value={lineAreaSqm}
                  onChange={(event) =>
                    onUpdate(line.id, {
                      areaSqm: toNonNegativeNumber(
                        event.currentTarget.value,
                      ),
                      legacyPercentOfGross: undefined,
                    })
                  }
                  className="py-1.5 text-xs"
                  aria-label={`Area in square metres for ${line.label || "non-room area"}`}
                />
                <span className="text-xs tabular-nums text-muted-foreground sm:text-right">
                  {isLayoutConfigured
                    ? formatPercentValue(
                        (lineAreaSqm / floor.grossAreaSqm) * 100,
                      )
                    : "—"}
                </span>
                {!readOnly ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="justify-self-start sm:justify-self-end"
                    onClick={() => onRemove(line.id)}
                    aria-label={`Remove ${line.label || "non-room area"}`}
                  >
                    ×
                  </Button>
                ) : (
                  <span />
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!readOnly ? (
          <Select
            value=""
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value) {
                onAdd(value === "__custom" ? "Custom non-room area" : value);
              }
            }}
          placeholder="+ Add non-room type…"
          options={[
            ...suggestions.map((suggestion) => ({
              value: suggestion,
              label: suggestion,
            })),
            { value: "__custom", label: "Custom type" },
          ]}
          fullWidth={false}
          className="rounded-full py-2 text-xs font-semibold"
          aria-label={`Add non-room type to ${floor.name}`}
        />
        ) : null}
        <span className="text-xs text-muted-foreground">
          Total:{" "}
          <span className="font-semibold text-foreground">
            {formatArea(definedAreaSqm)}
          </span>{" "}
          · {formatPercentOrDash(totalPercent)}
        </span>
      </div>

      <div className="mt-3 grid gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground sm:grid-cols-3">
        <div>
          <p>
            <GlossaryTerm term="actualNonRoom">
              Actual non-room
            </GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold tabular-nums text-foreground">
            {formatAreaOrDash(actualUnallocatedAreaSqm)} ·{" "}
            {formatPercentOrDash(actualNonRoomPercent)}
          </p>
        </div>
        <div>
          <p>
            <GlossaryTerm term="nonRoomAllowance">
              Defined non-room
            </GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold tabular-nums text-foreground">
            {formatArea(definedAreaSqm)} ·{" "}
            {formatPercentOrDash(totalPercent)}
          </p>
        </div>
        <div>
          <p>
            <GlossaryTerm term="suggestedFloorLayoutArea">
              Suggested layout
            </GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold tabular-nums text-foreground">
            {canEstimate ? formatArea(suggestedGrossRounded) : "—"}
          </p>
        </div>
      </div>

      <p className={cn("mt-2 text-xs", detailClass)}>{status.detail}</p>

      {!readOnly &&
      isLayoutConfigured &&
      canEstimate &&
      Math.abs(suggestedGrossRounded - floor.grossAreaSqm) > 0.5 ? (
        <Button
          variant="secondary"
          size="sm"
          className="mt-2"
          onClick={() => onUseSuggestedGross(suggestedGrossRounded)}
        >
          Use suggested layout area ({formatArea(suggestedGrossRounded)})
        </Button>
      ) : null}
    </div>
  );
}
