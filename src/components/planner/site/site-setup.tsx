"use client";

import { Badge } from "@/components/badge";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { GlossaryTerm } from "@/components/ui/glossary-term";
import { Input } from "@/components/ui/input";
import { formatArea, formatCurrency } from "@/lib/format";
import {
  DEFAULT_EXTERNAL_OXYGEN_AREA_SQM,
  DEFAULT_EXTERNAL_OXYGEN_VOLUME_L,
  EXTERNAL_OXYGEN_TANK_SETUP,
  type SiteSummary,
} from "@/lib/planner";
import type { PlannerCatalog, SitePlan } from "@/lib/types";

type SiteSetupProps = {
  site: SitePlan;
  summary: SiteSummary;
  catalog: PlannerCatalog;
  /** Viewer can open the step but not change site limits. */
  readOnly?: boolean;
  onChange: (patch: Partial<SitePlan>) => void;
};

function toNonNegativeNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export function SiteSetup({
  site,
  summary,
  catalog,
  readOnly = false,
  onChange,
}: SiteSetupProps) {
  const status = !summary.isConfigured
    ? { variant: "warn" as const, label: "Set site limits" }
    : summary.isOverLimit
      ? { variant: "crit" as const, label: "Over limits" }
      : { variant: "good" as const, label: "Within limits" };
  const externalTank =
    catalog.vertical === "healthcare" ? site.externalOxygenTank : undefined;
  const showOxygenCompound = catalog.vertical === "healthcare";
  const externalAssets = externalTank
    ? EXTERNAL_OXYGEN_TANK_SETUP.flatMap((item) => {
        const asset = catalog.assetTemplates.find(
          (candidate) => candidate.id === item.assetId,
        );
        return asset ? [{ asset, quantity: item.quantity }] : [];
      })
    : [];
  const externalAssetCostCents = externalAssets.reduce(
    (total, item) => total + item.asset.unitCostCents * item.quantity,
    0,
  );

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"
          >
            <Icon name="map" className="size-5" />
          </span>
          <div>
            <h2 className="font-semibold">Site &amp; building limits</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Set the land, the Foot Print and the government-permitted number of
              ground and upper floors.
            </p>
          </div>
        </div>
        <Badge variant={status.variant}>{status.label}</Badge>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Field
          label={
            <GlossaryTerm term="landArea">Land area (m²)</GlossaryTerm>
          }
        >
          <Input disabled={readOnly}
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
              Foot Print (%)
            </GlossaryTerm>
          }
          hint="Percentage of land area."
        >
          <Input disabled={readOnly}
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
            <GlossaryTerm term="allowedFloorCount">
              Allowed floors (ground + upper)
            </GlossaryTerm>
          }
          hint="Government-permitted floor count. Area is calculated as Foot Print area × floors."
        >
          <Input disabled={readOnly}
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={site.allowedFloorCount}
            onChange={(event) =>
              onChange({
                allowedFloorCount: Math.max(
                  0,
                  Math.floor(toNonNegativeNumber(event.currentTarget.value)),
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
          hint="Percentage of one floor's Foot Print area."
        >
          <Input disabled={readOnly}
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

        <Field
          label="Accessible parking bays"
          hint="Reserved step-free bays across parking floors. Guide: 1 per 50 parking spaces."
        >
          <Input disabled={readOnly}
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={site.accessibleParkingSpaces ?? 0}
            onChange={(event) =>
              onChange({
                accessibleParkingSpaces: Math.max(
                  0,
                  Math.floor(toNonNegativeNumber(event.currentTarget.value)),
                ),
              })
            }
          />
        </Field>
      </div>

      <div className="mt-4 grid gap-3 rounded-xl bg-muted/50 p-3 text-sm tabular-nums sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="text-xs text-muted-foreground">
            <GlossaryTerm term="footprintArea">Foot Print area</GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold">
            {formatArea(summary.footprintAreaSqm)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">
            <GlossaryTerm term="allowedFloorCount">
              Allowed ground + upper floors
            </GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold">
            {summary.allowedFloorCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">
            <GlossaryTerm term="governmentTotalBuildingArea">
              Government total building area
            </GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold">
            {formatArea(summary.allowedBuildingAreaSqm)}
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
            <GlossaryTerm term="deductibleBuildingArea">
              Counted building area
            </GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold">
            {formatArea(summary.deductibleBuildingAreaSqm)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">
            <GlossaryTerm term="excludedBuildingArea">
              Parking + basement (excluded)
            </GlossaryTerm>
          </p>
          <p className="mt-0.5 font-semibold">
            {formatArea(summary.excludedBuildingAreaSqm)}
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
        {showOxygenCompound ? (
          <div>
            <p className="text-xs text-muted-foreground">
              External oxygen compound
            </p>
            <p className="mt-0.5 font-semibold">
              {formatArea(summary.externalOxygenAreaSqm)}
            </p>
          </div>
        ) : null}
      </div>

      {showOxygenCompound ? (
        <div className="mt-4 rounded-xl border border-border bg-background p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-sm font-medium">
                <GlossaryTerm term="externalOxygenCompound">
                  External oxygen tank
                </GlossaryTerm>
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Bulk liquid oxygen tanks above 5,000 L belong in a fenced
                compound on the land beside the building.
              </p>
            </div>
            <Badge variant={externalTank ? "brand" : "neutral"}>
              {externalTank
                ? `${externalTank.volumeL.toLocaleString("en-US")} L`
                : "Not added"}
            </Badge>
          </div>

        {externalTank ? (
          <>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field
                label="Tank volume (L)"
                hint="Above 5,000 L. Smaller tanks belong indoors."
              >
                <Input disabled={readOnly}
                  type="number"
                  min={0}
                  step={100}
                  inputMode="decimal"
                  value={externalTank.volumeL}
                  onChange={(event) =>
                    onChange({
                      externalOxygenTank: {
                        volumeL: toNonNegativeNumber(
                          event.currentTarget.value,
                        ),
                        areaSqm: externalTank.areaSqm,
                      },
                    })
                  }
                />
              </Field>
              <Field
                label="Compound area (m²)"
                hint="Included in total building area, not deducted from the government allowance."
              >
                <Input disabled={readOnly}
                  type="number"
                  min={0}
                  step={1}
                  inputMode="decimal"
                  value={externalTank.areaSqm}
                  onChange={(event) =>
                    onChange({
                      externalOxygenTank: {
                        volumeL: externalTank.volumeL,
                        areaSqm: toNonNegativeNumber(
                          event.currentTarget.value,
                        ),
                      },
                    })
                  }
                />
              </Field>
            </div>

            {externalTank.volumeL <= 5_000 ? (
              <p className="mt-2 text-xs font-medium text-warn">
                A tank of 5,000 L or less is not a bulk external tank. Use an
                indoor oxygen tank room instead.
              </p>
            ) : null}

            {externalTank.areaSqm <= 0 ? (
              <p className="mt-2 text-xs font-medium text-warn">
                Enter the fenced compound area so it can be counted in total
                building area.
              </p>
            ) : null}

            <div className="mt-3 rounded-lg bg-muted/50 p-2.5">
              <p className="text-xs font-medium">Included compound equipment</p>
              <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
                {externalAssets.map((item) => (
                  <li
                    key={item.asset.id}
                    className="flex flex-wrap justify-between gap-2"
                  >
                    <span>
                      {item.quantity} × {item.asset.name}
                    </span>
                    <span className="tabular-nums">
                      {formatCurrency(
                        item.asset.unitCostCents * item.quantity,
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 flex flex-wrap justify-between gap-2 border-t border-border pt-2 text-xs">
                <span className="font-medium">Preliminary equipment cost</span>
                <span className="font-semibold tabular-nums">
                  {formatCurrency(externalAssetCostCents)}
                </span>
              </p>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                Counted in total building area only; it does not reduce the
                government building allowance.
              </p>
              {!readOnly ? (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => onChange({ externalOxygenTank: undefined })}
                >
                  Remove external tank
                </Button>
              ) : null}
            </div>
          </>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Add it here or from the oxygen tank prompt on a ground or basement
              floor.
            </p>
            {!readOnly ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  onChange({
                    externalOxygenTank: {
                      volumeL: DEFAULT_EXTERNAL_OXYGEN_VOLUME_L,
                      areaSqm: DEFAULT_EXTERNAL_OXYGEN_AREA_SQM,
                    },
                  })
                }
              >
                Add external tank
              </Button>
            ) : null}
          </div>
        )}
        </div>
      ) : null}

      <p className="mt-2 text-xs text-muted-foreground">
        The government total building area is the Foot Print area multiplied by
        the allowed number of ground and upper floors. Parking and basement
        floors may use up to the full land area and are not deducted from that
        allowance.
      </p>

      {showOxygenCompound ? (
        <p className="mt-2 text-xs text-muted-foreground">
          The external oxygen compound is included in total building area but is
          not deducted from the government allowance.
        </p>
      ) : null}

      {summary.allowedBuildingAreaSqm > 0 &&
      summary.isOverBuildingArea ? (
        <p className="mt-2 text-xs font-medium text-crit">
          Ground and upper floor area exceeds the total allowed building area
          by {formatArea(summary.overBuildingAreaSqm)}.
        </p>
      ) : null}

      {summary.isOverFootprint ? (
        <p className="mt-2 text-xs font-medium text-crit">
          {summary.floorsOverFootprintCount}{" "}
          {summary.floorsOverFootprintCount === 1
            ? "ground or upper floor exceeds"
            : "ground or upper floors exceed"}{" "}
          the Foot Print area of {formatArea(summary.footprintAreaSqm)}.
        </p>
      ) : null}

      {summary.isOverLandArea ? (
        <p className="mt-2 text-xs font-medium text-crit">
          {summary.floorsOverLandAreaCount}{" "}
          {summary.floorsOverLandAreaCount === 1
            ? "parking or basement floor exceeds"
            : "parking or basement floors exceed"}{" "}
          the land area by {formatArea(summary.overLandAreaSqm)}. Those floors
          are not deducted from the government allowance but may not exceed the
          land area.
        </p>
      ) : null}
    </section>
  );
}
