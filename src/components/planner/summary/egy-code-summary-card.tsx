import { Badge } from "@/components/badge";
import {
  egyCodeAreaStatusLabels,
  egyCodeAreaStatusVariants,
  egyCodeMatchTypeLabels,
  egyCodeMatchTypeVariants,
  roomCategoryLabels,
} from "@/components/labels";
import { formatArea } from "@/lib/format";
import type { EgyCodeRoomSpec, EgyCodeSummary } from "@/lib/types";

import { SummaryCard } from "./summary-card";
import { SummaryStat } from "./summary-stat";

type EgyCodeSummaryCardProps = {
  summary: EgyCodeSummary;
  disclaimer: string;
};

function codeKitSummary(spec: EgyCodeRoomSpec): string {
  const parts: string[] = [];
  if (spec.codeMinAreaSqm !== undefined) {
    parts.push(`${spec.codeMinAreaSqm} m²`);
    if (spec.areaBasis) {
      parts.push(spec.areaBasis);
    }
  } else {
    parts.push("No area stated");
  }
  if (spec.codeMinSideM !== undefined) {
    parts.push(`side ≥ ${spec.codeMinSideM} m`);
  }
  const reference = [
    spec.codeClause ? `cl. ${spec.codeClause}` : null,
    spec.codePage ? `p. ${spec.codePage}` : null,
  ].filter(Boolean);
  if (reference.length > 0) {
    parts.push(reference.join(", "));
  }
  return parts.join(" · ");
}

export function EgyCodeSummaryCard({
  summary,
  disclaimer,
}: EgyCodeSummaryCardProps) {
  const hasRooms = summary.roomCount > 0;
  const belowMinimum = summary.rooms.filter(
    (room) => room.area.status === "below-minimum",
  );
  const newRoomsByCategory = new Map<
    string,
    EgyCodeSummary["newRoomSpecs"]
  >();
  for (const spec of summary.newRoomSpecs) {
    const list = newRoomsByCategory.get(spec.category);
    if (list) {
      list.push(spec);
    } else {
      newRoomsByCategory.set(spec.category, [spec]);
    }
  }

  return (
    <SummaryCard title="GAHAR-EgyCode room reference" icon="blueprint">
      <p className="mt-1 text-xs text-muted-foreground">{disclaimer}</p>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <SummaryStat
          label="Rooms with code row"
          value={`${summary.mappedRoomCount}/${summary.roomCount}`}
        />
        <SummaryStat
          label="Direct / Partial / Not found"
          value={`${summary.directCount} / ${summary.partialCount} / ${summary.notFoundCount}`}
        />
        <SummaryStat
          label="Rooms below code minimum"
          value={summary.belowMinimumCount}
        />
        <SummaryStat
          label="Reference-only bases"
          value={summary.referenceOnlyCount}
        />
        <SummaryStat
          label="New code-proposed rooms"
          value={summary.newRoomCount}
        />
        <SummaryStat
          label="General rules / Finish criteria"
          value={`${summary.generalRuleCount} / ${summary.finishCount}`}
        />
      </dl>

      {!hasRooms ? (
        <p className="mt-4 rounded-xl border border-dashed border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
          Add a hospital room to see the GAHAR-EgyCode room specification and
          area comparison it resolves to.
        </p>
      ) : (
        <>
          {belowMinimum.length > 0 ? (
            <div className="mt-4 rounded-xl bg-crit-soft px-3 py-2 text-xs text-crit">
              <p className="font-semibold">
                {belowMinimum.length}{" "}
                {belowMinimum.length === 1 ? "room is" : "rooms are"} below
                the GAHAR-EgyCode minimum area.
              </p>
              <p className="mt-1">
                This is a second reference beside the iHFG area status. Check
                the code basis and the project Schedule of Accommodation before
                changing the room.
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
                    : {formatArea(room.area.areaSqm)} of{" "}
                    {room.area.minimumAreaSqm !== undefined
                      ? formatArea(room.area.minimumAreaSqm)
                      : "—"}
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

          <details className="mt-4 rounded-xl border border-border px-3 py-2" open>
            <summary className="cursor-pointer text-xs font-semibold">
              Room coverage ({summary.rooms.length})
            </summary>
            <ul className="mt-2 max-h-96 space-y-1.5 overflow-y-auto pr-1 text-xs">
              {summary.rooms.map((room) => (
                <li
                  key={room.roomId}
                  className="rounded-lg border border-border px-2 py-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-medium">{room.roomName}</span>
                    <Badge variant={egyCodeAreaStatusVariants[room.area.status]}>
                      {egyCodeAreaStatusLabels[room.area.status]}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {room.nameEn ??
                      roomCategoryLabels[room.category]}
                    {room.nameAr ? ` · ${room.nameAr}` : ""}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {formatArea(room.area.areaSqm)}
                    {room.area.minimumAreaSqm !== undefined
                      ? ` · code minimum ${formatArea(room.area.minimumAreaSqm)}`
                      : ""}
                    {room.area.basisText
                      ? ` · ${room.area.basisText}`
                      : ""}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {room.matchType ? (
                      <Badge
                        variant={egyCodeMatchTypeVariants[room.matchType]}
                      >
                        {egyCodeMatchTypeLabels[room.matchType]}
                      </Badge>
                    ) : (
                      <Badge variant="neutral">No code row</Badge>
                    )}
                    {room.codeClause ? (
                      <span className="text-[10px] text-muted-foreground">
                        Clause {room.codeClause}
                        {room.codePage ? ` · p. ${room.codePage}` : ""}
                      </span>
                    ) : null}
                  </div>
                  {room.area.status !== "meets-minimum" ? (
                    <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
                      {room.area.message}
                    </p>
                  ) : null}
                  {room.reviewNote ? (
                    <p className="mt-1 text-[11px] leading-5 text-warn">
                      Review note: {room.reviewNote}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </details>
        </>
      )}

      <details className="mt-4 rounded-xl border border-border px-3 py-2">
        <summary className="cursor-pointer text-xs font-semibold">
          Code-proposed new rooms ({summary.newRoomCount})
        </summary>
        <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
          Room types in Part 1 that are not yet templates in the hospital
          planner. They are listed for reference; adding them as usable rooms
          needs setups, priced assets, staffing and floor rules.
        </p>
        <div className="mt-2 space-y-3">
          {Array.from(newRoomsByCategory.entries()).map(
            ([category, specs]) => (
              <section key={category}>
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {roomCategoryLabels[
                    category as keyof typeof roomCategoryLabels
                  ] ?? category}{" "}
                  ({specs.length})
                </h4>
                <ul className="mt-1 space-y-1 text-[11px] leading-5">
                  {specs.map((spec) => (
                    <li
                      key={spec.id}
                      className="rounded-lg border border-border px-2 py-1"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-1">
                        <span className="font-medium text-foreground">
                          {spec.nameEn}
                        </span>
                        <Badge variant={egyCodeMatchTypeVariants.new}>
                          {spec.id}
                        </Badge>
                      </div>
                      {spec.nameAr ? (
                        <p
                          dir="rtl"
                          lang="ar"
                          className="text-muted-foreground"
                        >
                          {spec.nameAr}
                        </p>
                      ) : null}
                      <p className="text-muted-foreground">
                        {codeKitSummary(spec)}
                      </p>
                      {spec.codeSpecification ? (
                        <p className="text-muted-foreground">
                          {spec.codeSpecification}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ),
          )}
        </div>
      </details>

      <details className="mt-4 rounded-xl border border-border px-3 py-2">
        <summary className="cursor-pointer text-xs font-semibold">
          General rules ({summary.generalRuleCount})
        </summary>
        {summary.generalRules.length === 0 ? (
          <p className="mt-2 text-[11px] text-muted-foreground">
            No general rules loaded.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5 text-[11px] leading-5">
            {summary.generalRules.map((rule) => (
              <li
                key={rule.id}
                className="rounded-lg border border-border px-2 py-1.5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <span className="font-medium text-foreground">
                    {rule.topic}
                  </span>
                  <span className="text-muted-foreground">
                    {rule.codeClause ? `Cl. ${rule.codeClause}` : ""}
                    {rule.codePage ? ` · p. ${rule.codePage}` : ""}
                  </span>
                </div>
                <p className="text-muted-foreground">{rule.appliesTo}</p>
                <p>{rule.requirement}</p>
              </li>
            ))}
          </ul>
        )}
      </details>

      <details className="mt-4 rounded-xl border border-border px-3 py-2">
        <summary className="cursor-pointer text-xs font-semibold">
          Finish criteria ({summary.finishCount})
        </summary>
        {summary.finishes.length === 0 ? (
          <p className="mt-2 text-[11px] text-muted-foreground">
            No finish criteria loaded.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5 text-[11px] leading-5">
            {summary.finishes.map((finish) => (
              <li
                key={finish.id}
                className="rounded-lg border border-border px-2 py-1.5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <span className="font-medium text-foreground">
                    {finish.spaceType}
                  </span>
                  <span className="text-muted-foreground">
                    {finish.codeClause ? `Cl. ${finish.codeClause}` : ""}
                    {finish.codePage ? ` · p. ${finish.codePage}` : ""}
                  </span>
                </div>
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Floor:</span>{" "}
                  {finish.floorCriteria || "not specified"}
                </p>
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Wall:</span>{" "}
                  {finish.wallCriteria || "not specified"}
                </p>
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Ceiling:</span>{" "}
                  {finish.ceilingCriteria || "not specified"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </details>
    </SummaryCard>
  );
}
