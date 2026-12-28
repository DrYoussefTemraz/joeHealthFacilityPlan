"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { getPlannerActionRouteId } from "@/lib/routes/registry";
import type { BuildingPreset, PlannerVertical } from "@/lib/types";

type PlannerProjectHeaderProps = {
  vertical: PlannerVertical;
  name: string;
  hydrated: boolean;
  disclaimer: string;
  presets: BuildingPreset[];
  /** Guest/pending/unapproved mode saves only in this browser. */
  localOnly?: boolean;
  /** Viewer can read the plan but not change it. */
  readOnly?: boolean;
  canRename?: boolean;
  canLoadExample?: boolean;
  canReset?: boolean;
  onRename: (name: string) => void;
  onLoadExample: (presetId: string) => void;
  onReset: () => void;
  children?: ReactNode;
};

/** Building name, example loader and reset control above the workspace. */
export function PlannerProjectHeader({
  vertical,
  name,
  hydrated,
  disclaimer,
  presets,
  localOnly = false,
  readOnly = false,
  canRename = true,
  canLoadExample = true,
  canReset = true,
  onRename,
  onLoadExample,
  onReset,
  children,
}: PlannerProjectHeaderProps) {
  return (
    <div className="mt-8 rounded-2xl border border-t-2 border-border border-t-brand bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {canRename ? (
          <label className="min-w-0 flex-1">
            <span className="text-xs font-medium text-muted-foreground">
              Building name
            </span>
            <input
              value={name}
              onChange={(event) => onRename(event.currentTarget.value)}
              className="mt-1 w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-2xl font-semibold tracking-tight outline-none transition-colors hover:border-border focus:border-border focus-visible:ring-2 focus-visible:ring-brand"
            />
          </label>
        ) : (
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground">
              Building name
            </p>
            <p className="mt-1 px-1 py-0.5 text-2xl font-semibold tracking-tight">
              {name}
            </p>
          </div>
        )}

        {canLoadExample || canReset ? (
          <div className="flex flex-wrap items-center gap-2">
            {canLoadExample ? (
              <Select
                value=""
                onChange={(event) => {
                  const presetId = event.currentTarget.value;
                  if (presetId) {
                    onLoadExample(presetId);
                  }
                }}
                data-route-id={getPlannerActionRouteId(
                  vertical,
                  "load-example",
                )}
                placeholder="Load example…"
                options={presets.map((preset) => ({
                  value: preset.id,
                  label: preset.name,
                }))}
                fullWidth={false}
                className="rounded-full py-2 font-semibold"
                aria-label="Load an example building"
              />
            ) : null}

            {canReset ? (
              <Button
                variant="danger"
                data-route-id={getPlannerActionRouteId(vertical, "reset")}
                onClick={onReset}
              >
                Reset
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        {readOnly
          ? "Read-only view: your role can see this plan but cannot change or save it. "
          : localOnly
            ? hydrated
              ? "Your plan is saved automatically in this browser. "
              : "Loading your local draft… "
            : hydrated
              ? "Your plan is saved automatically to your account. "
              : "Loading your saved plan… "}
        {disclaimer}
      </p>

      {children ? (
        <div className="mt-4 border-t border-border pt-4">{children}</div>
      ) : null}
    </div>
  );
}
