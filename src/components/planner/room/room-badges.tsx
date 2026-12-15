import { Badge } from "@/components/badge";
import {
  roomAreaStatusLabels,
  roomAreaStatusVariants,
  roomCategoryLabels,
} from "@/components/labels";
import { formatArea } from "@/lib/format";
import { formatBedClassCount, formatBedCount } from "@/lib/planner";
import type {
  BedClass,
  PlannerVertical,
  RoomAreaAssessment,
  RoomTemplate,
} from "@/lib/types";

type RoomBadgesProps = {
  template: RoomTemplate;
  vertical: PlannerVertical;
  bedCount: number;
  bedClass?: BedClass;
  areaSqm: number;
  serviceCount: number;
  showServices: boolean;
  areaAssessment?: RoomAreaAssessment;
  oxygenPlacement?: {
    label: string;
    variant: "neutral" | "warn" | "crit";
  };
};

export function RoomBadges({
  template,
  vertical,
  bedCount,
  bedClass,
  areaSqm,
  serviceCount,
  showServices,
  areaAssessment,
  oxygenPlacement,
}: RoomBadgesProps) {
  const noBedLabel =
    vertical === "hospitality" ? "No guest beds" : "No patient beds";
  const bedLabel = bedClass
    ? formatBedClassCount(bedCount, bedClass)
    : formatBedCount(bedCount);

  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      <Badge variant="neutral">{roomCategoryLabels[template.category]}</Badge>
      <Badge variant="neutral">{formatArea(areaSqm)}</Badge>
      {oxygenPlacement ? (
        <Badge variant={oxygenPlacement.variant}>
          {oxygenPlacement.label}
        </Badge>
      ) : null}
      {areaAssessment && areaAssessment.status !== "within-range" ? (
        <Badge variant={roomAreaStatusVariants[areaAssessment.status]}>
          {roomAreaStatusLabels[areaAssessment.status]}
        </Badge>
      ) : null}
      {bedCount === 0 ? (
        <Badge variant="neutral">{noBedLabel}</Badge>
      ) : bedClass ? (
        <Badge variant={bedClass.includeInBedCount ? "neutral" : "warn"}>
          {bedLabel}
        </Badge>
      ) : (
        <Badge variant="warn">{bedLabel} · unclassified</Badge>
      )}
      {showServices && serviceCount > 0 ? (
        <Badge variant="brand">
          {serviceCount} {serviceCount === 1 ? "service" : "services"}
        </Badge>
      ) : null}
    </div>
  );
}
