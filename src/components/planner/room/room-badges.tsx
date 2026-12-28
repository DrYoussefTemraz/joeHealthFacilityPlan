import { Badge } from "@/components/badge";
import {
  bathroomTypeLabels,
  egyCodeAreaStatusLabels,
  egyCodeAreaStatusVariants,
  egyCodeMatchTypeLabels,
  egyCodeMatchTypeVariants,
  roomAreaStatusLabels,
  roomAreaStatusVariants,
  roomCategoryLabels,
} from "@/components/labels";
import { Icon } from "@/components/icons";
import { formatArea } from "@/lib/format";
import {
  formatBedClassCount,
  formatBedCount,
  getVerticalFeatures,
} from "@/lib/planner";
import type {
  BathroomType,
  BedClass,
  PlannerVertical,
  RoomAreaAssessment,
  RoomTemplate,
} from "@/lib/types";

import { roomCategoryIcons } from "../planner-icons";
import type { RoomEgyCodeView } from "./types";

type RoomBadgesProps = {
  template: RoomTemplate;
  vertical: PlannerVertical;
  bedCount: number;
  bedClass?: BedClass;
  studentSeats: number;
  bathroomType: BathroomType;
  accessibleBathroom: boolean;
  accessible: boolean;
  areaSqm: number;
  serviceCount: number;
  showServices: boolean;
  areaAssessment?: RoomAreaAssessment;
  egyCode?: RoomEgyCodeView;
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
  studentSeats,
  bathroomType,
  accessibleBathroom,
  accessible,
  areaSqm,
  serviceCount,
  showServices,
  areaAssessment,
  egyCode,
  oxygenPlacement,
}: RoomBadgesProps) {
  const features = getVerticalFeatures(vertical);
  const noBedLabel =
    vertical === "hospitality" ? "No guest beds" : "No patient beds";
  const bedLabel = bedClass
    ? formatBedClassCount(bedCount, bedClass)
    : formatBedCount(bedCount);
  const seatsLabel = `${studentSeats} student ${
    studentSeats === 1 ? "seat" : "seats"
  }`;
  const egyCodeBadge =
    egyCode && (egyCode.spec || egyCode.area.status !== "not-specified")
      ? egyCode.area.status === "not-specified" && egyCode.spec
        ? {
            label: `GAHAR: ${egyCodeMatchTypeLabels[egyCode.spec.matchType]}`,
            variant: egyCodeMatchTypeVariants[egyCode.spec.matchType],
          }
        : {
            label: `GAHAR: ${egyCodeAreaStatusLabels[egyCode.area.status]}`,
            variant: egyCodeAreaStatusVariants[egyCode.area.status],
          }
      : null;

  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      <Badge variant="neutral">
        <span className="inline-flex items-center gap-1">
          <Icon
            name={roomCategoryIcons[template.category]}
            className="size-3.5"
          />
          {roomCategoryLabels[template.category]}
        </span>
      </Badge>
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
      {egyCodeBadge ? (
        <Badge variant={egyCodeBadge.variant}>{egyCodeBadge.label}</Badge>
      ) : null}
      {features.studentSeats ? (
        <Badge variant={studentSeats === 0 ? "neutral" : "brand"}>
          <span className="inline-flex items-center gap-1">
            <Icon name="graduation-cap" className="size-3.5" />
            {studentSeats === 0 ? "No student seats" : seatsLabel}
          </span>
        </Badge>
      ) : bedCount === 0 ? (
        <Badge variant="neutral">
          <span className="inline-flex items-center gap-1">
            <Icon name="bed" className="size-3.5" />
            {noBedLabel}
          </span>
        </Badge>
      ) : bedClass ? (
        <Badge variant={bedClass.includeInBedCount ? "neutral" : "warn"}>
          <span className="inline-flex items-center gap-1">
            <Icon name="bed" className="size-3.5" />
            {bedLabel}
          </span>
        </Badge>
      ) : (
        <Badge variant="warn">
          <span className="inline-flex items-center gap-1">
            <Icon name="bed" className="size-3.5" />
            {bedLabel} · unclassified
          </span>
        </Badge>
      )}
      {bathroomType !== "none" ? (
        <Badge variant="neutral">
          <span className="inline-flex items-center gap-1">
            <Icon
              name={
                bathroomType === "accessible-ensuite"
                  ? "accessibility"
                  : "bath"
              }
              className="size-3.5"
            />
            {bathroomTypeLabels[bathroomType]}
          </span>
        </Badge>
      ) : null}
      {accessibleBathroom && bathroomType !== "accessible-ensuite" ? (
        <Badge variant="good">
          <span className="inline-flex items-center gap-1">
            <Icon name="accessibility" className="size-3.5" />
            Accessible bathroom
          </span>
        </Badge>
      ) : null}
      {accessible ? (
        <Badge variant="good">
          <span className="inline-flex items-center gap-1">
            <Icon name="accessibility" className="size-3.5" />
            Accessible
          </span>
        </Badge>
      ) : null}
      {showServices && serviceCount > 0 ? (
        <Badge variant="brand">
          {serviceCount} {serviceCount === 1 ? "service" : "services"}
        </Badge>
      ) : null}
    </div>
  );
}
