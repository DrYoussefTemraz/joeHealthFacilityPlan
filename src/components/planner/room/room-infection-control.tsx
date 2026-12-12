"use client";

import { Badge } from "@/components/badge";
import {
  infectionControlAppliesToLabels,
  infectionControlConfidenceLabels,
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

import { Icon } from "@/components/icons";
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
    <details className="group [&[open]>summary>svg]:rotate-180">
      <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3 text-xs transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 font-medium leading-5">
          {measure.title}
        </span>
        <Badge
          variant={infectionControlRequirementVariants[measure.requirement]}
        >
          {infectionControlRequirementLabels[measure.requirement]}
        </Badge>
        <Icon
          name="chevron-down"
          className="mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform"
        />
      </summary>

      <div className="space-y-4 border-t border-border bg-background/35 px-4 py-4 text-xs">
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Requirement</dt>
            <dd className="mt-0.5 font-medium">
              {infectionControlRequirementLabels[measure.requirement]}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Confidence</dt>
            <dd className="mt-0.5 font-medium">
              {infectionControlConfidenceLabels[measure.confidence]}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Lifecycle stage</dt>
            <dd className="mt-0.5 font-medium">
              {infectionControlLifecycleStageLabels[measure.lifecycleStage]}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Applies to</dt>
            <dd className="mt-0.5 font-medium">
              {measure.appliesTo.length > 0
                ? measure.appliesTo
                    .map((item) => infectionControlAppliesToLabels[item])
                    .join(", ")
                : "Not specified"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Precaution type</dt>
            <dd className="mt-0.5 font-medium">
              {measure.precautionTypes.length > 0
                ? measure.precautionTypes
                    .map((item) => infectionControlPrecautionLabels[item])
                    .join(", ")
                : "Not specified"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Frequency</dt>
            <dd className="mt-0.5 font-medium">
              {measure.frequency ?? "Not specified"}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">Quantity</dt>
            <dd className="mt-0.5 font-medium">
              {quantity ?? "Not quantified"}
            </dd>
          </div>
        </dl>

        <div className="space-y-2 border-t border-border pt-3">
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
            <p className="rounded-lg bg-muted px-2.5 py-2 text-[11px] leading-5 text-muted-foreground">
              {measure.notes}
            </p>
          ) : null}
        </div>

        <div className="space-y-3 border-t border-border pt-3">
          <p className="text-[11px] font-semibold">
            Sources ({measure.sources.length})
          </p>
          {measure.sources.map((source) => (
            <div
              key={`${source.sourceId}-${source.role}`}
              className="space-y-1"
            >
              <p className="font-medium leading-5">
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
              <p className="text-[11px] leading-5 text-muted-foreground">
                {source.publisher} · {source.year} ·{" "}
                {infectionControlGuidanceTypeLabels[source.guidanceType]}
                {source.region ? ` · ${source.region}` : ""} ·{" "}
                {infectionControlSourceRoleLabels[source.role]}
              </p>
              {source.sectionOrQuote ? (
                <p className="text-[11px] leading-5 text-muted-foreground">
                  “{source.sectionOrQuote}”
                </p>
              ) : null}
              <p className="text-[11px] leading-5 text-muted-foreground">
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
    <details className="group mt-4 overflow-hidden rounded-2xl border border-border bg-card [&[open]>summary>svg]:rotate-180">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"
        >
          <Icon name="clipboard" className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">
            Infection prevention and control
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {view.count} {view.count === 1 ? "measure" : "measures"} across{" "}
            {view.domainCount} {view.domainCount === 1 ? "domain" : "domains"}
          </span>
        </span>
        <Badge variant={view.isHighRisk ? "crit" : "neutral"}>
          {view.isHighRisk ? "High-risk room" : "Standard room"}
        </Badge>
        <Icon
          name="chevron-down"
          className="size-4 shrink-0 text-muted-foreground transition-transform"
        />
      </summary>

      <div className="border-t border-border">
        <div className="space-y-3 px-4 py-4">
          <p className="text-[11px] leading-5 text-muted-foreground">
            {disclaimer}
          </p>

          {view.count === 0 ? (
            <p className="rounded-xl border border-dashed border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
              No infection-control measures are mapped to this room yet. Do not
              treat the absence of a measure as evidence that none is required.
            </p>
          ) : (
            <>
              <p className="text-[11px] leading-5 text-muted-foreground">
                {view.mandatoryCount} mandatory ·{" "}
                {view.count - view.mandatoryCount} recommended or conditional
                {view.lowestConfidence
                  ? ` · lowest confidence ${infectionControlConfidenceLabels[
                      view.lowestConfidence
                    ].toLowerCase()}`
                  : ""}
                {view.oldestVerification
                  ? ` · oldest verification ${view.oldestVerification}`
                  : ""}
              </p>

              <details className="rounded-xl bg-muted/60 px-3 py-2 [&[open]>summary>svg]:rotate-180">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
                  <span className="flex-1">Definitions used here</span>
                  <Icon
                    name="chevron-down"
                    className="size-3.5 text-muted-foreground transition-transform"
                  />
                </summary>
                <dl className="mt-2 space-y-2 text-[11px] leading-5 text-muted-foreground">
                  <div>
                    <dt className="font-semibold text-foreground">
                      Mandatory, recommended, conditional
                    </dt>
                    <dd>
                      Mandatory measures are expected for the room type.
                      Recommended measures are good practice; conditional
                      measures apply when the stated condition is present.
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">
                      Confidence
                    </dt>
                    <dd>
                      How directly the cited guidance supports the measure.
                      Low confidence means the measure is an expert planning
                      prompt and needs local review.
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">
                      High-risk room
                    </dt>
                    <dd>
                      A room category that needs additional infection-control
                      controls. The flag is based on the room type, not on a
                      patient&apos;s diagnosis.
                    </dd>
                  </div>
                </dl>
                <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
                  Full definitions are in the{" "}
                  <a
                    href="#summary"
                    className="font-medium text-brand underline underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    Summary glossary
                  </a>
                  . Local policy always prevails.
                </p>
              </details>

              <div className="space-y-4">
                {view.groups.map((group) => (
                  <section key={group.domain}>
                    <div className="flex items-baseline justify-between gap-2 px-1 pb-1">
                      <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {infectionControlDomainLabels[group.domain]}
                      </h4>
                      <span className="text-[10px] text-muted-foreground">
                        {group.measures.length}
                      </span>
                    </div>
                    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                      {group.measures.map((measure) => (
                        <li key={measure.measureId}>
                          <MeasureDetails measure={measure} />
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>

              <p className="text-[11px] leading-5 text-muted-foreground">
                Measures apply to{" "}
                <span className="font-medium">{roomName}</span>. Quantities are
                planning prompts, not a procurement schedule.
              </p>
            </>
          )}
        </div>
      </div>
    </details>
  );
}
