"use client";

import { useId, useState, type ReactNode } from "react";

import { Badge } from "@/components/badge";
import {
  designRequirementAppliesToLabels,
  designRequirementConfidenceLabels,
  designRequirementGuidanceTypeLabels,
  designRequirementLevelLabels,
  designRequirementPriorityLabels,
  designRequirementPriorityVariants,
  designRequirementSectionLabels,
  designRequirementSourceRoleLabels,
  designRequirementStageLabels,
  egyCodeMatchTypeLabels,
  egyCodeMatchTypeVariants,
  roomAreaStatusLabels,
  roomAreaStatusVariants,
  roomCategoryLabels,
} from "@/components/labels";
import { Icon } from "@/components/icons";
import { EGY_CODE_SOURCE } from "@/lib/planner";
import type { DesignRequirement } from "@/lib/types";
import { formatArea } from "@/lib/format";

import { EgyCodeAreaSummary } from "./egy-code-area-summary";
import type {
  RoomDesignRequirementView,
  RoomEgyCodeView,
} from "./types";

type RoomDesignRequirementsProps = {
  roomName: string;
  view: RoomDesignRequirementView;
  disclaimer: string;
  egyCodeDisclaimer: string;
};

function RequirementDetails({
  requirement,
}: {
  requirement: DesignRequirement;
}) {
  const quantity =
    requirement.quantity && requirement.unit
      ? `${requirement.quantity} ${requirement.unit}`
      : requirement.quantity ?? null;

  return (
    <details className="group [&[open]>summary>svg]:rotate-180">
      <summary className="flex cursor-pointer list-none items-start gap-2 px-4 py-3 text-xs transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 font-medium leading-5">
          {requirement.title}
        </span>
        <Badge
          variant={designRequirementPriorityVariants[requirement.priority]}
        >
          {designRequirementPriorityLabels[requirement.priority]}
        </Badge>
        <Icon
          name="chevron-down"
          className="mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform"
        />
      </summary>

      <div className="space-y-4 border-t border-border bg-background/35 px-4 py-4 text-xs">
        <p className="leading-5">{requirement.requirement}</p>

        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Source level</dt>
            <dd className="mt-0.5 font-medium">
              {designRequirementLevelLabels[requirement.level]}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Planner priority</dt>
            <dd className="mt-0.5 font-medium">
              {designRequirementPriorityLabels[requirement.priority]}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Stage</dt>
            <dd className="mt-0.5 font-medium">
              {designRequirementStageLabels[requirement.stage]}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Applies to</dt>
            <dd className="mt-0.5 font-medium">
              {requirement.appliesTo.length > 0
                ? requirement.appliesTo
                    .map((item) => designRequirementAppliesToLabels[item])
                    .join(", ")
                : "Not specified"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Confidence</dt>
            <dd className="mt-0.5 font-medium">
              {designRequirementConfidenceLabels[requirement.confidence]}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Quantity</dt>
            <dd className="mt-0.5 font-medium">
              {quantity ?? "Not quantified"}
            </dd>
          </div>
        </dl>

        {requirement.notes ? (
          <p className="rounded-lg bg-muted px-2.5 py-2 text-[11px] leading-5 text-muted-foreground">
            {requirement.notes}
          </p>
        ) : null}

        <div className="space-y-3 border-t border-border pt-3">
          <p className="text-[11px] font-semibold">
            Sources ({requirement.sources.length})
          </p>
          {requirement.sources.map((source) => (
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
                {designRequirementGuidanceTypeLabels[source.guidanceType]}
                {source.region ? ` · ${source.region}` : ""} ·{" "}
                {designRequirementSourceRoleLabels[source.role]}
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

function RequirementGroups({
  groups,
}: {
  groups: RoomDesignRequirementView["groups"];
}) {
  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <section key={group.section}>
          <div className="flex items-baseline justify-between gap-2 px-1 pb-1">
            <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {designRequirementSectionLabels[group.section]}
            </h4>
            <span className="text-[10px] text-muted-foreground">
              {group.requirements.length}
            </span>
          </div>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
            {group.requirements.map((requirement) => (
              <li key={requirement.requirementId}>
                <RequirementDetails requirement={requirement} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function EgyCodeField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-background/35 px-3 py-2">
      <dt className="text-[11px] font-semibold text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 leading-5">{children}</dd>
    </div>
  );
}

function EgyCodePanel({
  roomName,
  egyCode,
  disclaimer,
}: {
  roomName: string;
  egyCode: RoomEgyCodeView;
  disclaimer: string;
}) {
  const { spec, area } = egyCode;
  const requirementFields = spec
    ? [
        ["Sanitary requirements", spec.sanitaryRequirements],
        ["Utilities", spec.codeUtilities],
        ["Equipment and furniture", spec.codeEquipmentFurniture],
        ["Other requirements", spec.codeOtherRequirements],
        ["Code specification", spec.codeSpecification],
      ].filter(
        (entry): entry is [string, string] => Boolean(entry[1]),
      )
    : [];
  const citationParts = [
    spec?.codeClause ? `Clause ${spec.codeClause}` : null,
    spec?.codePage ? `page ${spec.codePage}` : null,
  ].filter(Boolean);

  return (
    <div className="space-y-3">
      <p className="text-[11px] leading-5 text-muted-foreground">
        {disclaimer}
      </p>

      {!spec ? (
        <p className="rounded-xl border border-dashed border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
          No GAHAR-EgyCode room specification row is mapped to this room. Do
          not treat the absence of a row as evidence that no Egyptian code
          clause applies.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={egyCodeMatchTypeVariants[spec.matchType]}>
              {egyCodeMatchTypeLabels[spec.matchType]}
            </Badge>
            <span className="text-xs font-medium">{spec.nameEn}</span>
            {spec.nameAr ? (
              <span
                dir="rtl"
                lang="ar"
                className="text-[11px] text-muted-foreground"
              >
                {spec.nameAr}
              </span>
            ) : null}
            <span className="text-[11px] text-muted-foreground">
              · {roomCategoryLabels[spec.category]}
            </span>
          </div>

          <EgyCodeAreaSummary area={area} spec={spec} />

          <dl className="grid gap-2 sm:grid-cols-2">
            {spec.codeMinSideM !== undefined ? (
              <EgyCodeField label="Minimum side">
                {`${spec.codeMinSideM} m`}
              </EgyCodeField>
            ) : null}
            {spec.patientBeds !== undefined ? (
              <EgyCodeField label="Patient beds in code row">
                {String(spec.patientBeds)}
              </EgyCodeField>
            ) : null}
            {spec.areaBasis ? (
              <EgyCodeField label="Stated area basis">
                {spec.areaBasis}
              </EgyCodeField>
            ) : null}
            {citationParts.length > 0 ? (
              <EgyCodeField label="Code reference">
                {citationParts.join(" · ")}
              </EgyCodeField>
            ) : null}
          </dl>

          {requirementFields.length > 0 ? (
            <dl className="space-y-2">
              {requirementFields.map(([label, value]) => (
                <EgyCodeField key={label} label={label}>
                  {value}
                </EgyCodeField>
              ))}
            </dl>
          ) : (
            <p className="rounded-xl border border-dashed border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
              The GAHAR-EgyCode row for this room carries no additional
              requirement text.
            </p>
          )}

          {spec.reviewNote ? (
            <p className="rounded-xl border border-warn/40 bg-warn-soft px-3 py-2 text-xs leading-5 text-warn">
              <span className="font-semibold">Review note: </span>
              {spec.reviewNote}
            </p>
          ) : null}

          {spec.matchType === "partial" ? (
            <p className="rounded-xl bg-muted px-3 py-2 text-[11px] leading-5 text-muted-foreground">
              Partial match: the code row uses the closest related clause.
              Verify the clause before relying on it for design.
            </p>
          ) : null}
          {spec.matchType === "not-found" ? (
            <p className="rounded-xl bg-muted px-3 py-2 text-[11px] leading-5 text-muted-foreground">
              No clause for this room was located in Part 1 of the code, so no
              fields were filled from other standards.
            </p>
          ) : null}
        </>
      )}

      <p className="rounded-xl bg-muted/60 px-3 py-2 text-[11px] leading-5 text-muted-foreground">
        Source: {EGY_CODE_SOURCE.sourceTitle} · {EGY_CODE_SOURCE.publisher} ·{" "}
        {EGY_CODE_SOURCE.edition}. {EGY_CODE_SOURCE.basis} Citation checked{" "}
        {EGY_CODE_SOURCE.verifiedOn}. General rules and finish criteria are in
        the{" "}
        <a
          href="#summary"
          className="font-medium text-brand underline underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Design summary
        </a>
        .
      </p>

      <p className="text-[11px] leading-5 text-muted-foreground">
        Requirements apply to{" "}
        <span className="font-medium">{roomName}</span>. This is a planning
        reference, not a code-compliance certification.
      </p>
    </div>
  );
}

export function RoomDesignRequirements({
  roomName,
  view,
  disclaimer,
  egyCodeDisclaimer,
}: RoomDesignRequirementsProps) {
  const [standard, setStandard] = useState<"ihfg" | "egycode">("ihfg");
  const panelId = useId();
  const area = view.area;
  const keyGroups = view.groups
    .map((group) => ({
      ...group,
      requirements: group.requirements.filter(
        (requirement) => requirement.priority !== "priority-2",
      ),
    }))
    .filter((group) => group.requirements.length > 0);
  const optionalGroups = view.groups
    .map((group) => ({
      ...group,
      requirements: group.requirements.filter(
        (requirement) => requirement.priority === "priority-2",
      ),
    }))
    .filter((group) => group.requirements.length > 0);
  const tabClass = (active: boolean) =>
    active
      ? "rounded-lg bg-brand px-2.5 py-1 text-[11px] font-semibold text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-card"
      : "rounded-lg px-2.5 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

  return (
    <details className="group mt-4 overflow-hidden rounded-2xl border border-border bg-card [&[open]>summary>svg]:rotate-180">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"
        >
          <Icon name="blueprint" className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">
            Design requirements
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {view.count} {view.count === 1 ? "requirement" : "requirements"}{" "}
            across {view.sectionCount}{" "}
            {view.sectionCount === 1 ? "section" : "sections"}
            {view.ihfgCode ? ` · ${view.ihfgCode}` : ""}
          </span>
        </span>
        <Badge variant={roomAreaStatusVariants[area.status]}>
          {roomAreaStatusLabels[area.status]}
        </Badge>
        <Badge variant={view.isMapped ? "brand" : "neutral"}>
          {view.isMapped ? "iHFG RDS" : "General guidance"}
        </Badge>
        {view.egyCode.spec ? (
          <Badge
            variant={egyCodeMatchTypeVariants[view.egyCode.spec.matchType]}
          >
            {`GAHAR: ${egyCodeMatchTypeLabels[view.egyCode.spec.matchType]}`}
          </Badge>
        ) : null}
        <Icon
          name="chevron-down"
          className="size-4 shrink-0 text-muted-foreground transition-transform"
        />
      </summary>

      <div className="border-t border-border">
        <div
          role="tablist"
          aria-label="Design standard"
          className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/30 px-4 py-2"
        >
          <button
            type="button"
            role="tab"
            id={`${panelId}-tab-ihfg`}
            aria-selected={standard === "ihfg"}
            aria-controls={`${panelId}-panel-ihfg`}
            onClick={() => setStandard("ihfg")}
            className={tabClass(standard === "ihfg")}
          >
            iHFG
          </button>
          <button
            type="button"
            role="tab"
            id={`${panelId}-tab-egycode`}
            aria-selected={standard === "egycode"}
            aria-controls={`${panelId}-panel-egycode`}
            onClick={() => setStandard("egycode")}
            className={tabClass(standard === "egycode")}
          >
            GAHAR-EgyCode
          </button>
        </div>

        {standard === "ihfg" ? (
          <div
            role="tabpanel"
            id={`${panelId}-panel-ihfg`}
            aria-labelledby={`${panelId}-tab-ihfg`}
            className="space-y-3 px-4 py-4"
          >
            <p className="text-[11px] leading-5 text-muted-foreground">
              {disclaimer}
            </p>
            <p className="text-[11px] leading-5 text-muted-foreground">
              Fixed fabric, fittings, fixtures and services are listed here.
              Loose furniture and mobile equipment remain in the room setup
              below.
            </p>

            <div
              className={`rounded-xl border px-3 py-2 text-xs ${
                area.status === "below-minimum"
                  ? "border-crit/40 bg-crit-soft text-crit"
                  : "border-border bg-muted/60 text-muted-foreground"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={roomAreaStatusVariants[area.status]}>
                  {roomAreaStatusLabels[area.status]}
                </Badge>
                <span className="font-medium">{formatArea(area.areaSqm)}</span>
                <span>
                  {area.source === "ihfg"
                    ? "iHFG minimum"
                    : area.source === "local-rule"
                      ? "local bed minimum"
                      : "template target"}{" "}
                  {formatArea(area.minimumAreaSqm)}
                </span>
                {area.basis === "bed" && area.perBedAreaSqm !== undefined ? (
                  <span>
                    · {area.perBedAreaSqm} m² per {area.bedUnit}
                    {area.minimumAreaSqm ===
                    area.bedCount * area.perBedAreaSqm
                      ? ` × ${area.bedCount}`
                      : ` (${area.bedCount} ${area.bedUnit}s)`}
                  </span>
                ) : null}
                {area.recommendedAreaSqm !== area.minimumAreaSqm ? (
                  <span>
                    · recommended {formatArea(area.recommendedAreaSqm)}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 leading-5">{area.message}</p>
            </div>

            {view.count === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
                No design requirements are mapped to this room yet. Do not
                treat the absence of a requirement as evidence that none
                applies.
              </p>
            ) : (
              <>
                <p className="text-[11px] leading-5 text-muted-foreground">
                  {view.criticalCount} critical · {view.priority1Count}{" "}
                  priority 1{" · "}
                  {view.priority2Count} priority 2
                  {view.lowestConfidence
                    ? ` · lowest confidence ${designRequirementConfidenceLabels[
                        view.lowestConfidence
                      ].toLowerCase()}`
                    : ""}
                  {view.oldestVerification
                    ? ` · oldest verification ${view.oldestVerification}`
                    : ""}
                </p>

                <details className="rounded-xl bg-muted/60 px-3 py-2 [&[open]>summary>svg]:rotate-180">
                  <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
                    <span className="flex-1">How to read these requirements</span>
                    <Icon
                      name="chevron-down"
                      className="size-3.5 text-muted-foreground transition-transform"
                    />
                  </summary>
                  <dl className="mt-2 space-y-2 text-[11px] leading-5 text-muted-foreground">
                    <div>
                      <dt className="font-semibold text-foreground">
                        Critical, Priority 1, Priority 2
                      </dt>
                      <dd>
                        Critical comes from a Mandatory source provision,
                        Priority 1 from Recommended, and Priority 2 from
                        Optional.
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-foreground">
                        Area status
                      </dt>
                      <dd>
                        Below minimum is a warning. Above the template target
                        is informational only and is not a compliance failure.
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-foreground">
                        Mapping confidence
                      </dt>
                      <dd>
                        An iHFG RDS badge means the room is mapped to a
                        published Room Data Sheet. General guidance means no
                        defensible room-level match was found, so only the
                        shared baseline and template area target apply.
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
                    . Local policy and the project Schedule of Accommodation
                    prevail.
                  </p>
                </details>

                <RequirementGroups groups={keyGroups} />

                {optionalGroups.length > 0 ? (
                  <details className="rounded-xl border border-border bg-muted/40 px-3 py-2 [&[open]>summary>svg]:rotate-180">
                    <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
                      <span className="flex-1">
                        Optional and higher-standard requirements (
                        {view.priority2Count})
                      </span>
                      <Icon
                        name="chevron-down"
                        className="size-3.5 text-muted-foreground transition-transform"
                      />
                    </summary>
                    <div className="mt-3">
                      <RequirementGroups groups={optionalGroups} />
                    </div>
                  </details>
                ) : null}

                <p className="text-[11px] leading-5 text-muted-foreground">
                  Requirements apply to{" "}
                  <span className="font-medium">{roomName}</span>. This is an
                  illustrative planning aid, not a procurement or design
                  specification.
                </p>
              </>
            )}
          </div>
        ) : (
          <div
            role="tabpanel"
            id={`${panelId}-panel-egycode`}
            aria-labelledby={`${panelId}-tab-egycode`}
            className="px-4 py-4"
          >
            <EgyCodePanel
              roomName={roomName}
              egyCode={view.egyCode}
              disclaimer={egyCodeDisclaimer}
            />
          </div>
        )}
      </div>
    </details>
  );
}
