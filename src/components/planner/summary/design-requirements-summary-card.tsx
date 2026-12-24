import { Badge } from "@/components/badge";
import {
  designRequirementConfidenceLabels,
  designRequirementGuidanceTypeLabels,
  designRequirementPriorityLabels,
  designRequirementPriorityVariants,
  designRequirementSectionLabels,
  roomAreaStatusLabels,
  roomAreaStatusVariants,
} from "@/components/labels";
import { formatArea } from "@/lib/format";
import type { DesignRequirementSummary } from "@/lib/types";

import { SummaryCard } from "./summary-card";
import { SummaryStat } from "./summary-stat";

type DesignRequirementSummaryCardProps = {
  summary: DesignRequirementSummary;
  disclaimer: string;
};

export function DesignRequirementSummaryCard({
  summary,
  disclaimer,
}: DesignRequirementSummaryCardProps) {
  const hasRooms = summary.roomCount > 0;
  const belowMinimum = summary.rooms.filter(
    (room) => room.areaStatus === "below-minimum",
  );

  return (
    <SummaryCard title="iHFG design requirements" icon="blueprint">
      <p className="mt-1 text-xs text-muted-foreground">{disclaimer}</p>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <SummaryStat
          label="Rooms with requirements"
          value={`${summary.coveredRoomCount}/${summary.roomCount}`}
        />
        <SummaryStat
          label="Resolved requirement lines"
          value={summary.resolvedRequirementCount}
        />
        <SummaryStat
          label="Distinct requirements"
          value={summary.distinctRequirementCount}
        />
        <SummaryStat
          label="Critical / P1 / P2"
          value={`${summary.criticalCount} / ${summary.priority1Count} / ${summary.priority2Count}`}
        />
        <SummaryStat
          label="iHFG RDS mapped rooms"
          value={summary.roomCount - summary.unmappedRoomCount}
        />
        <SummaryStat
          label="General-only rooms"
          value={summary.unmappedRoomCount}
        />
        <SummaryStat
          label="Rooms below minimum"
          value={summary.areaBelowMinimumCount}
        />
        <SummaryStat
          label="Rooms above typical"
          value={summary.areaAboveRecommendedCount}
        />
      </dl>

      {!hasRooms ? (
        <p className="mt-4 rounded-xl border border-dashed border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
          Add a room to see the iHFG design requirements and area status it
          resolves to.
        </p>
      ) : (
        <>
          {belowMinimum.length > 0 ? (
            <div className="mt-4 rounded-xl bg-crit-soft px-3 py-2 text-xs text-crit">
              <p className="font-semibold">
                {belowMinimum.length}{" "}
                {belowMinimum.length === 1 ? "room is" : "rooms are"} below the
                applicable minimum area.
              </p>
              <p className="mt-1">
                Increase the room area or confirm a documented local variation.
                The planner does not clamp saved areas.
              </p>
              <ul className="mt-1 list-inside list-disc">
                {belowMinimum.slice(0, 8).map((room) => (
                  <li key={room.roomId}>
                    <a
                      href={`#room-${room.roomId}`}
                      className="font-medium underline decoration-dotted underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      {room.roomName}
                    </a>
                    : {formatArea(room.areaSqm)} of{" "}
                    {formatArea(room.minimumAreaSqm)}
                  </li>
                ))}
              </ul>
              {belowMinimum.length > 8 ? (
                <p className="mt-1">
                  +{belowMinimum.length - 8} more not listed.
                </p>
              ) : null}
            </div>
          ) : null}

          {summary.areaAboveRecommendedCount > 0 ? (
            <p className="mt-3 rounded-xl bg-muted px-3 py-2 text-xs leading-5 text-muted-foreground">
              {summary.areaAboveRecommendedCount}{" "}
              {summary.areaAboveRecommendedCount === 1 ? "room is" : "rooms are"}{" "}
              above the template typical area. This is informational only and
              is not treated as a compliance failure.
            </p>
          ) : null}

          <div className="mt-4">
            <p className="text-xs font-semibold">By priority</p>
            <ul className="mt-2 space-y-1.5 text-xs">
              {(
                [
                  ["critical", summary.criticalCount],
                  ["priority-1", summary.priority1Count],
                  ["priority-2", summary.priority2Count],
                ] as const
              ).map(([priority, count]) => (
                <li
                  key={priority}
                  className="flex items-center justify-between gap-2"
                >
                  <Badge variant={designRequirementPriorityVariants[priority]}>
                    {designRequirementPriorityLabels[priority]}
                  </Badge>
                  <span className="tabular-nums text-muted-foreground">
                    {count}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4">
            <p className="text-xs font-semibold">By RDS section</p>
            <ul className="mt-2 space-y-1.5 text-xs">
              {summary.sections.map((section) => (
                <li
                  key={section.section}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="text-muted-foreground">
                    {designRequirementSectionLabels[section.section]}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {section.requirementCount} lines · {section.roomCount}{" "}
                    {section.roomCount === 1 ? "room" : "rooms"}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <details className="mt-4 rounded-xl border border-border px-3 py-2">
            <summary className="cursor-pointer text-xs font-semibold">
              Room coverage ({summary.rooms.length})
            </summary>
            <ul className="mt-2 max-h-80 space-y-1.5 overflow-y-auto pr-1 text-xs">
              {summary.rooms.map((room) => (
                <li
                  key={room.roomId}
                  className="rounded-lg border border-border px-2 py-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-medium">{room.roomName}</span>
                    <Badge
                      variant={roomAreaStatusVariants[room.areaStatus]}
                    >
                      {roomAreaStatusLabels[room.areaStatus]}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {room.requirementCount} requirements · {room.criticalCount}{" "}
                    critical · {room.priority1Count} P1 ·{" "}
                    {room.priority2Count} P2
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {formatArea(room.areaSqm)} · minimum{" "}
                    {formatArea(room.minimumAreaSqm)}
                    {room.minimumAreaBasis === "bed" &&
                    room.minimumAreaPerBedSqm !== undefined
                      ? room.minimumAreaSqm ===
                        room.bedCount * room.minimumAreaPerBedSqm
                        ? ` (${room.bedCount} × ${room.minimumAreaPerBedSqm} m²)`
                        : ` (${room.minimumAreaPerBedSqm} m² per bed)`
                      : ""}{" "}
                    · typical {formatArea(room.recommendedAreaSqm)}
                    {room.ihfgCode ? ` · ${room.ihfgCode}` : ""}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Badge variant={room.isMapped ? "brand" : "neutral"}>
                      {room.isMapped ? "iHFG RDS" : "General only"}
                    </Badge>
                    {room.areaSource === "local-rule" ? (
                      <Badge variant="brand">Local bed rule</Badge>
                    ) : null}
                    {room.areaSource === "template" ? (
                      <Badge variant="warn">Template area</Badge>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </details>

          <div className="mt-4">
            <p className="text-xs font-semibold">
              Sources ({summary.sources.length})
            </p>
            <ul className="mt-2 space-y-2 text-xs">
              {summary.sources.map((source) => (
                <li
                  key={source.sourceId}
                  className="rounded-lg border border-border px-2 py-1.5"
                >
                  <p className="font-medium">
                    {source.url ? (
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noreferrer"
                        className="underline decoration-dotted underline-offset-2 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                      >
                        {source.sourceTitle}
                      </a>
                    ) : (
                      source.sourceTitle
                    )}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {source.publisher} · {source.year} ·{" "}
                    {designRequirementGuidanceTypeLabels[source.guidanceType]}
                    {source.region ? ` · ${source.region}` : ""} ·{" "}
                    {source.requirementCount}{" "}
                    {source.requirementCount === 1
                      ? "requirement"
                      : "requirements"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Citation checked {source.verifiedOn}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {designRequirementConfidenceLabels.high} means a direct RDS or
              general-rule match. The lowest confidence in a room is shown on
              its design block.
            </p>
          </div>
        </>
      )}
    </SummaryCard>
  );
}
