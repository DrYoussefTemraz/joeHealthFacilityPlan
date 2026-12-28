import { Badge } from "@/components/badge";
import {
  egyCodeAreaStatusLabels,
  egyCodeAreaStatusVariants,
  egyCodeMatchTypeLabels,
  egyCodeMatchTypeVariants,
} from "@/components/labels";
import { formatArea } from "@/lib/format";
import type { EgyCodeAreaAssessment, EgyCodeRoomSpec } from "@/lib/types";

type EgyCodeAreaSummaryProps = {
  area: EgyCodeAreaAssessment;
  spec?: Pick<EgyCodeRoomSpec, "matchType" | "nameEn" | "areaBasisType"> &
    Partial<
      Pick<
        EgyCodeRoomSpec,
        | "areaRateSqm"
        | "areaFloorSqm"
        | "singleRoomMinAreaSqm"
        | "doubleRoomMinAreaSqm"
      >
    >;
  /** Show an explicit GAHAR-EgyCode area check title above the assessment. */
  showHeading?: boolean;
  /** Include the match badge and code room name beside the heading. */
  showMatch?: boolean;
  className?: string;
};

/**
 * Shared GAHAR-EgyCode area assessment box used in the room settings (Rooms &
 * beds), the fit-out design tab and the summary card. It explains the code
 * basis and how the planner scaled or limited the minimum.
 */
export function EgyCodeAreaSummary({
  area,
  spec,
  showHeading = false,
  showMatch = false,
  className = "",
}: EgyCodeAreaSummaryProps) {
  const basisDetails = spec
    ? [
        spec.areaBasisType === "bed" && spec.areaRateSqm !== undefined
          ? `${spec.areaRateSqm} m² per bed unit`
          : null,
        spec.areaBasisType === "bed" && spec.areaFloorSqm !== undefined
          ? `floor ${spec.areaFloorSqm} m²`
          : null,
        spec.areaBasisType === "bed" && spec.singleRoomMinAreaSqm !== undefined
          ? `single room ${spec.singleRoomMinAreaSqm} m²`
          : null,
        (spec.areaBasisType === "bed" || spec.areaBasisType === "room") &&
        spec.doubleRoomMinAreaSqm !== undefined
          ? `shared room ${spec.doubleRoomMinAreaSqm} m²`
          : null,
      ].filter(Boolean)
    : [];

  return (
    <div
      className={`rounded-xl border px-3 py-2 text-xs ${
        area.status === "below-minimum"
          ? "border-crit/40 bg-crit-soft text-crit"
          : "border-border bg-muted/60 text-muted-foreground"
      } ${className}`}
    >
      {showHeading ? (
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide">
            GAHAR-EgyCode area check
          </p>
          {showMatch && spec ? (
            <Badge variant={egyCodeMatchTypeVariants[spec.matchType]}>
              {egyCodeMatchTypeLabels[spec.matchType]}
            </Badge>
          ) : null}
          {showMatch && spec ? (
            <span className="text-[11px] text-muted-foreground">
              {spec.nameEn}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={egyCodeAreaStatusVariants[area.status]}>
          {egyCodeAreaStatusLabels[area.status]}
        </Badge>
        <span className="font-medium">{formatArea(area.areaSqm)}</span>
        {area.minimumAreaSqm !== undefined ? (
          <span>GAHAR-EgyCode minimum {formatArea(area.minimumAreaSqm)}</span>
        ) : null}
        {area.statedMinimumAreaSqm !== undefined &&
        area.minimumAreaSqm !== undefined &&
        area.statedMinimumAreaSqm !== area.minimumAreaSqm ? (
          <span>· code states {area.statedMinimumAreaSqm} m² for its basis</span>
        ) : null}
      </div>
      <p className="mt-1 leading-5">{area.message}</p>
      {area.basisText ? (
        <p className="mt-1 leading-5">Code basis: {area.basisText}</p>
      ) : null}
      {basisDetails.length > 0 ? (
        <p className="mt-1 leading-5">
          {area.basisType === "room"
            ? "Code basis applied"
            : "Planner calculation"}
          : {basisDetails.join(" · ")}
          {area.basisType === "bed"
            ? ` · ${area.bedCount} planned ${
                area.bedCount === 1 ? "bed" : "beds"
              }`
            : ""}
        </p>
      ) : null}
    </div>
  );
}
