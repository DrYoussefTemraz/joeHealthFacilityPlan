"use client";

import { Badge } from "@/components/badge";
import {
  infectionControlAppliesToLabels,
  infectionControlConfidenceLabels,
  infectionControlConfidenceVariants,
  infectionControlDomainLabels,
  infectionControlGuidanceTypeLabels,
  infectionControlLifecycleStageLabels,
  infectionControlPrecautionLabels,
  infectionControlQuantityBasisLabels,
  infectionControlRequirementLabels,
  infectionControlRequirementVariants,
  infectionControlSourceRoleLabels,
} from "@/components/labels";
import type { InfectionControlMeasure } from "@/lib/types";

import type { RoomInfectionControlView } from "./types";

type RoomInfectionControlProps = {
  roomName: string;
  view: RoomInfectionControlView;
  disclaimer: string;
};

function MeasureDetails({ measure }: { measure: InfectionControlMeasure }) {
  const quantity =
    measure.quantityPerRoom === null
      ? null
      : `${measure.quantityPerRoom}${
          measure.quantityBasis
            ? ` ${infectionControlQuantityBasisLabels[measure.quantityBasis]}`
            : ""
        }`;

  return (
    <details className="group rounded-xl border border-border bg-background/40">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">{measure.title}</span>
        <Badge
          variant={infectionControlRequirementVariants[measure.requirement]}
        >
          {infectionControlRequirementLabels[measure.requirement]}
        </Badge>
        <Badge
          variant={infectionControlConfidenceVariants[measure.confidence]}
        >
          {infectionControlConfidenceLabels[measure.confidence]}
        </Badge>
        <span className="text-[10px] font-normal text-muted-foreground">
          Checked {measure.lastVerifiedAt}
        </span>
      </summary>

      <div className="space-y-2 border-t border-border px-3 py-2 text-xs">
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="neutral">
            {infectionControlLifecycleStageLabels[measure.lifecycleStage]}
          </Badge>
          {measure.precautionTypes.map((precaution) => (
            <Badge key={precaution} variant="neutral">
              {infectionControlPrecautionLabels[precaution]}
            </Badge>
          ))}
          {measure.appliesTo.map((appliesTo) => (
            <Badge key={appliesTo} variant="neutral">
              {infectionControlAppliesToLabels[appliesTo]}
            </Badge>
          ))}
        </div>

        <dl className="grid gap-1 sm:grid-cols-2">
          <div>
            <dt className="inline font-medium">Frequency: </dt>
            <dd className="inline text-muted-foreground">
              {measure.frequency ?? "Not specified"}
            </dd>
          </div>
          <div>
            <dt className="inline font-medium">Quantity: </dt>
            <dd className="inline text-muted-foreground">
              {quantity ?? "Not quantified"}
            </dd>
          </div>
        </dl>

        {measure.designRequirement ? (
          <p>
            <span className="font-medium">Design: </span>
            <span className="text-muted-foreground">
              {measure.designRequirement}
            </span>
          </p>
        ) : null}
        {measure.operationalRequirement ? (
          <p>
            <span className="font-medium">Operations: </span>
            <span className="text-muted-foreground">
              {measure.operationalRequirement}
            </span>
          </p>
        ) : null}
        {measure.verification ? (
          <p>
            <span className="font-medium">Verification: </span>
            <span className="text-muted-foreground">
              {measure.verification}
            </span>
          </p>
        ) : null}
        {measure.notes ? (
          <p className="rounded-lg bg-muted px-2 py-1.5 text-[11px] text-muted-foreground">
            {measure.notes}
          </p>
        ) : null}

        <div className="space-y-1.5 border-t border-border pt-2">
          <p className="text-[11px] font-semibold">
            Sources ({measure.sources.length})
          </p>
          {measure.sources.map((source) => (
            <div
              key={`${source.sourceId}-${source.role}`}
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
                {infectionControlSourceRoleLabels[source.role]}
              </p>
              {source.sectionOrQuote ? (
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  “{source.sectionOrQuote}”
                </p>
              ) : null}
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Citation checked {source.verifiedOn}
                {source.verificationNote
                  ? ` — ${source.verificationNote}`
                  : ""}
              </p>
            </div>
          ))}
        </div>
      </div>
    </details>
  );
}

export function RoomInfectionControl({
  roomName,
  view,
  disclaimer,
}: RoomInfectionControlProps) {
  return (
    <details className="mt-4 border-t border-border pt-3">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 rounded-lg py-1 text-xs font-semibold transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
        <span>Infection prevention and control</span>
        <Badge variant={view.isHighRisk ? "crit" : "neutral"}>
          {view.isHighRisk ? "High-risk room" : "Standard room"}
        </Badge>
        <Badge variant="neutral">
          {view.count} {view.count === 1 ? "measure" : "measures"}
        </Badge>
        <Badge variant="neutral">{view.domainCount} domains</Badge>
        {view.lowestConfidence ? (
          <Badge
            variant={infectionControlConfidenceVariants[view.lowestConfidence]}
          >
            {infectionControlConfidenceLabels[view.lowestConfidence]}
          </Badge>
        ) : null}
      </summary>

      <div className="mt-2 space-y-3">
        <p className="text-[11px] text-muted-foreground">{disclaimer}</p>

        {view.count === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
            No infection-control measures are mapped to this room yet. Do not
            treat the absence of a measure as evidence that none is required.
          </p>
        ) : (
          <>
            <p className="text-[11px] text-muted-foreground">
              {view.mandatoryCount} mandatory · {view.count - view.mandatoryCount}{" "}
              recommended or conditional
              {view.oldestVerification
                ? ` · oldest verification ${view.oldestVerification}`
                : ""}
            </p>

            <div className="space-y-2">
              {view.groups.map((group) => (
                <section key={group.domain}>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {infectionControlDomainLabels[group.domain]}
                    </h4>
                    <span className="text-[10px] text-muted-foreground">
                      {group.measures.length}
                    </span>
                  </div>
                  <ul className="mt-1 space-y-1.5">
                    {group.measures.map((measure) => (
                      <li key={measure.measureId}>
                        <MeasureDetails measure={measure} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <p className="text-[11px] text-muted-foreground">
              Measures apply to <span className="font-medium">{roomName}</span>.
              Quantities are planning prompts, not a procurement schedule.
            </p>
          </>
        )}
      </div>
    </details>
  );
}
