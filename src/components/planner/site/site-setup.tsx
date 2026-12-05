"use client";

import { Badge } from "@/components/badge";
import { Field } from "@/components/ui/field";
import { GlossaryTerm } from "@/components/ui/glossary-term";
import { Input } from "@/components/ui/input";
import { formatArea } from "@/lib/format";
import type { SiteSummary } from "@/lib/planner";
import type { SitePlan } from "@/lib/types";

type SiteSetupProps = {
  site: SitePlan;
  summary: SiteSummary;
  onChange: (patch: Partial<SitePlan>) => void;
};

function toNonNegativeNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export function SiteSetup({ site, summary, onChange }: SiteSetupProps) {
  const status = summary.isOverLimit
    ? { variant: "crit" as const, label: "Over allowance" }
    : !summary.isConfigured
      ? { variant: "warn" as const, label: "Set site limits" }
      : { variant: "good" as const, label: "Within allowance" };

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Site &amp; building allowance</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Set the land area and the building area permitted by the planning
            authority.
          </p>
        </div>
        <Badge variant={status.variant}>{status.label}</Badge>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Field
          label={
            <GlossaryTerm term="landArea">Land area (m²)</GlossaryTerm>
          }
        >
          <Input
            type="number"
            min={0}
            step={1}
            inputMode="decimal"
            value={site.landAreaSqm}
            onChange={(event) =>
              onChange({
                landAreaSqm: toNonNegativeNumber(event.currentTarget.value),
              })
            }
          />
        </Field>

        <Field
          label={
            <GlossaryTerm term="allowedBuildingArea">
              Allowed building area (m²)
            </GlossaryTerm>
          }
        >
          <Input
            type="number"
            min={0}
            step={1}
            inputMode="decimal"
            value={site.allowedBuildingAreaSqm}
            onChange={(event) =>
              onChange({
                allowedBuildingAreaSqm: toNonNegativeNumber(
                  event.currentTarget.value,
                ),
              })
            }
          />
        </Field>

        <Field
          label={
            <GlossaryTerm term="futureExtension">
              Future extension (%)
            </GlossaryTerm>
          }
          hint="Added to the allowed building area."
        >
          <Input
            type="number"
            min={0}
            max={100}
            step={0.5}
            inputMode="decimal"
            value={site.futureExtensionPercent}
            onChange={(event) =>
              onChange({
                futureExtensionPercent: Math.min(
                  100,
                  toNonNegativeNumber(event.currentTarget.value),
                ),
              })
            }
          />
        </Field>
      </div>

      <div className="mt-4 grid gap-3 rounded-xl bg-muted/50 p-3 text-sm sm:grid-cols-3">
        <div>
          <p className="text-xs text-muted-foreground">
            <GlossaryTerm term="futureExtension">Future extension</GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold">
            {formatArea(summary.futureExtensionAreaSqm)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">
            <GlossaryTerm term="totalAllowedArea">
              Total allowed area
            </GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold">
            {formatArea(summary.totalAllowedAreaSqm)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">
            <GlossaryTerm term="plannedGfa">Planned GFA</GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold">
            {formatArea(summary.plannedGfaSqm)}
          </p>
        </div>
      </div>

      {summary.isOverLimit ? (
        <p className="mt-2 text-xs font-medium text-crit">
          Planned GFA exceeds the total allowed area by{" "}
          {formatArea(summary.overLimitAreaSqm)}.
        </p>
      ) : null}
    </section>
  );
}
