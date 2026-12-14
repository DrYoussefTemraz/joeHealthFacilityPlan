import { Badge } from "@/components/badge";
import {
  roomAreaStatusLabels,
  roomAreaStatusVariants,
  roomCategoryLabels,
} from "@/components/labels";
import { formatArea } from "@/lib/format";
import type { RoomAreaAssessment, RoomTemplate } from "@/lib/types";

type RoomBadgesProps = {
  template: RoomTemplate;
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
  areaSqm,
  serviceCount,
  showServices,
  areaAssessment,
  oxygenPlacement,
}: RoomBadgesProps) {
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
      <Badge variant="neutral">
        {template.patientBeds === 0
          ? "No beds"
          : `${template.patientBeds} ${template.patientBeds === 1 ? "bed" : "beds"}`}
      </Badge>
      {showServices && serviceCount > 0 ? (
        <Badge variant="brand">
          {serviceCount} {serviceCount === 1 ? "service" : "services"}
        </Badge>
      ) : null}
    </div>
  );
}
