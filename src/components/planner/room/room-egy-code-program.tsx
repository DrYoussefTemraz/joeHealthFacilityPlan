"use client";

import { Badge } from "@/components/badge";
import { Icon } from "@/components/icons";
import {
  egyCodeMatchTypeLabels,
  egyCodeMatchTypeVariants,
  roomCategoryLabels,
} from "@/components/labels";
import { EGY_CODE_SOURCE } from "@/lib/planner";

import { EgyCodeAreaSummary } from "./egy-code-area-summary";
import type { RoomEgyCodeView } from "./types";

type RoomEgyCodeProgramProps = {
  roomName: string;
  egyCode: RoomEgyCodeView;
  disclaimer: string;
};

function Field({ label, children }: { label: string; children: string }) {
  return (
    <div className="rounded-xl border border-border bg-background/35 px-3 py-2">
      <dt className="text-[11px] font-semibold text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 leading-5">{children}</dd>
    </div>
  );
}

/**
 * GAHAR-EgyCode room specification shown in the Rooms & beds step beside the
 * room area and bed settings. The full iHFG + GAHAR design tabs stay in
 * Fit-out; this keeps the Egyptian code visible while sizing and staffing the
 * room programme.
 */
export function RoomEgyCodeProgram({
  roomName,
  egyCode,
  disclaimer,
}: RoomEgyCodeProgramProps) {
  const { spec, area } = egyCode;
  const requirementFields = spec
    ? [
        ["Sanitary requirements", spec.sanitaryRequirements],
        ["Utilities", spec.codeUtilities],
        ["Equipment and furniture", spec.codeEquipmentFurniture],
        ["Other requirements", spec.codeOtherRequirements],
        ["Code specification", spec.codeSpecification],
      ].filter((entry): entry is [string, string] => Boolean(entry[1]))
    : [];
  const citationParts = [
    spec?.codeClause ? `Clause ${spec.codeClause}` : null,
    spec?.codePage ? `page ${spec.codePage}` : null,
  ].filter(Boolean);

  return (
    <section className="mt-4 rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"
        >
          <Icon name="blueprint" className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">
            GAHAR-EgyCode room specification
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Egyptian design standards, shown beside the iHFG requirements in
            Fit-out. Confirm against the current code and the project Schedule
            of Accommodation.
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-3 text-xs">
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

            <EgyCodeAreaSummary
              area={area}
              spec={spec}
              showHeading
            />

            <dl className="grid gap-2 sm:grid-cols-2">
              {spec.codeMinSideM !== undefined ? (
                <Field label="Minimum side">{`${spec.codeMinSideM} m`}</Field>
              ) : null}
              {spec.patientBeds !== undefined ? (
                <Field label="Patient beds in code row">
                  {String(spec.patientBeds)}
                </Field>
              ) : null}
              {spec.areaBasis ? (
                <Field label="Stated area basis">{spec.areaBasis}</Field>
              ) : null}
              {citationParts.length > 0 ? (
                <Field label="Code reference">
                  {citationParts.join(" · ")}
                </Field>
              ) : null}
            </dl>

            {requirementFields.length > 0 ? (
              <dl className="space-y-2">
                {requirementFields.map(([label, value]) => (
                  <Field key={label} label={label}>
                    {value}
                  </Field>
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
                No clause for this room was located in Part 1 of the code, so
                no fields were filled from other standards.
              </p>
            ) : null}
          </>
        )}

        <p className="rounded-xl bg-muted/60 px-3 py-2 text-[11px] leading-5 text-muted-foreground">
          Source: {EGY_CODE_SOURCE.sourceTitle} ·{" "}
          {EGY_CODE_SOURCE.publisher} · {EGY_CODE_SOURCE.edition}.{" "}
          {EGY_CODE_SOURCE.basis} Citation checked{" "}
          {EGY_CODE_SOURCE.verifiedOn}. General rules and finish criteria are
          in the{" "}
          <a
            href="#summary"
            className="font-medium text-brand underline underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Design summary
          </a>
          . Requirements apply to{" "}
          <span className="font-medium">{roomName}</span>; this is a planning
          reference, not a code-compliance certification.
        </p>
      </div>
    </section>
  );
}
