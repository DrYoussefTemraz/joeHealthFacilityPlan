import { Badge } from "@/components/badge";
import {
  infectionControlConfidenceLabels,
  infectionControlConfidenceVariants,
  infectionControlDomainLabels,
  infectionControlGuidanceTypeLabels,
  infectionControlRequirementLabels,
  infectionControlRequirementVariants,
} from "@/components/labels";
import type { InfectionControlSummary } from "@/lib/types";

import { SummaryCard } from "./summary-card";
import { SummaryStat } from "./summary-stat";

type InfectionControlSummaryCardProps = {
  summary: InfectionControlSummary;
  disclaimer: string;
};

export function InfectionControlSummaryCard({
  summary,
  disclaimer,
}: InfectionControlSummaryCardProps) {
  const hasRooms = summary.roomCount > 0;
  const missingRooms = summary.missingIpcRooms;

  return (
    <SummaryCard title="Infection prevention and control" icon="shield">
      <p className="mt-1 text-xs text-muted-foreground">{disclaimer}</p>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <SummaryStat
          label="Rooms with IPC data"
          value={`${summary.coveredRoomCount}/${summary.roomCount}`}
        />
        <SummaryStat
          label="Resolved measure lines"
          value={summary.resolvedMeasureCount}
        />
        <SummaryStat
          label="Distinct measures"
          value={summary.distinctMeasureCount}
        />
        <SummaryStat
          label="Domains covered"
          value={`${summary.domainCount}/13`}
        />
        <SummaryStat
          label="High-risk rooms"
          value={summary.highRiskRoomCount}
        />
        <SummaryStat
          label="Rooms missing data"
          value={summary.missingIpcRoomCount}
        />
      </dl>

      {!hasRooms ? (
        <p className="mt-4 rounded-xl border border-dashed border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
          Add a room to see which IPC measures its category resolves to.
        </p>
      ) : (
        <>
          {summary.missingIpcRoomCount > 0 ? (
            <div className="mt-4 rounded-xl bg-crit-soft px-3 py-2 text-xs text-crit">
              <p className="font-semibold">
                {summary.missingIpcRoomCount}{" "}
                {summary.missingIpcRoomCount === 1 ? "room has" : "rooms have"}{" "}
                no mapped IPC measures.
              </p>
              <p className="mt-1">
                Do not treat missing data as a finding that no measures are
                required. Check the room template or catalogue mapping.
              </p>
              <ul className="mt-1 list-inside list-disc">
                {missingRooms.slice(0, 8).map((room) => (
                  <li key={room.roomId}>{room.roomName}</li>
                ))}
              </ul>
              {missingRooms.length > 8 ? (
                <p className="mt-1">
                  +{missingRooms.length - 8} more not listed.
                </p>
              ) : null}
            </div>
          ) : null}

          {summary.highRiskRoomsBelowTarget > 0 ? (
            <div className="mt-3 rounded-xl bg-warn-soft px-3 py-2 text-xs text-warn">
              <p className="font-semibold">
                {summary.highRiskRoomsBelowTarget} high-risk{" "}
                {summary.highRiskRoomsBelowTarget === 1 ? "room is" : "rooms are"}{" "}
                below the planning target.
              </p>
              <p className="mt-1">
                The target is at least 8 measures with design, operations and
                verification content. Review the room cards for the gaps.
              </p>
            </div>
          ) : null}

          <div className="mt-4">
            <p className="text-xs font-semibold">By requirement</p>
            <ul className="mt-2 space-y-1.5 text-xs">
              {summary.requirements.map((requirement) => (
                <li
                  key={requirement.requirement}
                  className="flex items-center justify-between gap-2"
                >
                  <Badge
                    variant={
                      infectionControlRequirementVariants[requirement.requirement]
                    }
                  >
                    {infectionControlRequirementLabels[requirement.requirement]}
                  </Badge>
                  <span className="tabular-nums text-muted-foreground">
                    {requirement.measureCount}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4">
            <p className="text-xs font-semibold">By confidence</p>
            <ul className="mt-2 space-y-1.5 text-xs">
              {summary.confidences.map((confidence) => (
                <li
                  key={confidence.confidence}
                  className="flex items-center justify-between gap-2"
                >
                  <Badge
                    variant={
                      infectionControlConfidenceVariants[confidence.confidence]
                    }
                  >
                    {infectionControlConfidenceLabels[confidence.confidence]}
                  </Badge>
                  <span className="tabular-nums text-muted-foreground">
                    {confidence.measureCount}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Confidence and last-verified dates are shown on every measure;
              they are never inferred from the aggregate counts.
            </p>
          </div>

          <div className="mt-4">
            <p className="text-xs font-semibold">Covered domains</p>
            <ul className="mt-2 space-y-1 text-xs">
              {summary.domains
                .filter((domain) => domain.measureCount > 0)
                .map((domain) => (
                  <li
                    key={domain.domain}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="text-muted-foreground">
                      {infectionControlDomainLabels[domain.domain]}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {domain.measureCount} lines · {domain.roomCount}{" "}
                      {domain.roomCount === 1 ? "room" : "rooms"}
                    </span>
                  </li>
                ))}
            </ul>
          </div>

          <details className="mt-4 rounded-xl border border-border px-3 py-2">
            <summary className="cursor-pointer text-xs font-semibold">
              Room coverage ({summary.rooms.length})
            </summary>
            <ul className="mt-2 max-h-72 space-y-1.5 overflow-y-auto pr-1 text-xs">
              {summary.rooms.map((room) => (
                <li
                  key={room.roomId}
                  className="rounded-lg border border-border px-2 py-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-medium">{room.roomName}</span>
                    <Badge variant={room.isHighRisk ? "crit" : "neutral"}>
                      {room.isHighRisk ? "High risk" : "Standard"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {room.measureCount} measures · {room.domainCount} domains ·{" "}
                    {room.mandatoryCount} mandatory
                    {room.oldestVerification
                      ? ` · oldest check ${room.oldestVerification}`
                      : ""}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {room.lowestConfidence ? (
                      <Badge
                        variant={
                          infectionControlConfidenceVariants[
                            room.lowestConfidence
                          ]
                        }
                      >
                        {infectionControlConfidenceLabels[room.lowestConfidence]}
                      </Badge>
                    ) : (
                      <Badge variant="crit">No IPC data</Badge>
                    )}
                    {room.lacksDesign ? (
                      <Badge variant="warn">No design content</Badge>
                    ) : null}
                    {room.lacksOperations ? (
                      <Badge variant="warn">No operations content</Badge>
                    ) : null}
                    {room.lacksVerification ? (
                      <Badge variant="warn">No verification content</Badge>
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
                    {infectionControlGuidanceTypeLabels[source.guidanceType]}
                    {source.region ? ` · ${source.region}` : ""} ·{" "}
                    {source.measureCount}{" "}
                    {source.measureCount === 1 ? "measure" : "measures"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Citation checked {source.verifiedOn}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </SummaryCard>
  );
}
