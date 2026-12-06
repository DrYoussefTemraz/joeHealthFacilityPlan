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
  const status = !summary.isConfigured
    ? { variant: "warn" as const, label: "Set site limits" }
    : summary.isOverLimit
      ? { variant: "crit" as const, label: "Over limits" }
      : { variant: "good" as const, label: "Within limits" };

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Site &amp; building limits</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Set the land, the allowed footprint and the government total
            building area.
          </p>
        </div>
        <Badge variant={status.variant}>{status.label}</Badge>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
            <GlossaryTerm term="footprintPercent">
              Fingerprint (%)
            </GlossaryTerm>
          }
          hint="Percentage of land area."
        >
          <Input
            type="number"
            min={0}
            max={100}
            step={0.5}
            inputMode="decimal"
            value={site.footprintPercent}
            onChange={(event) =>
              onChange({
                footprintPercent: Math.min(
                  100,
                  toNonNegativeNumber(event.currentTarget.value),
                ),
              })
            }
          />
        </Field>

        <Field
          label={
            <GlossaryTerm term="governmentTotalBuildingArea">
              Government total building area (m²)
            </GlossaryTerm>
          }
          hint="Entered directly; not derived from land."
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
          hint="Added to the government total building area."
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

      <div className="mt-4 grid gap-3 rounded-xl bg-muted/50 p-3 text-sm tabular-nums sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs text-muted-foreground">
            <GlossaryTerm term="footprintArea">Fingerprint area</GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold">
            {formatArea(summary.footprintAreaSqm)}
          </p>
        </div>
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
            <GlossaryTerm term="totalAllowedBuildingArea">
              Total allowed building area
            </GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold">
            {formatArea(summary.totalAllowedBuildingAreaSqm)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">
            <GlossaryTerm term="totalBuildingArea">
              Total building area
            </GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold">
            {formatArea(summary.totalBuildingAreaSqm)}
          </p>
        </div>
      </div>

      {summary.allowedBuildingAreaSqm > 0 &&
      summary.isOverBuildingArea ? (
        <p className="mt-2 text-xs font-medium text-crit">
          Total building area exceeds the total allowed building area by{" "}
          {formatArea(summary.overBuildingAreaSqm)}.
        </p>
      ) : null}

      {summary.isOverFootprint ? (
        <p className="mt-2 text-xs font-medium text-crit">
          {summary.floorsOverFootprintCount}{" "}
          {summary.floorsOverFootprintCount === 1 ? "floor exceeds" : "floors exceed"}{" "}
          the fingerprint area of {formatArea(summary.footprintAreaSqm)}.
        </p>
      ) : null}
    </section>
  );
}
