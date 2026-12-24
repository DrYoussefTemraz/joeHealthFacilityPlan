import { Icon } from "@/components/icons";
import { plannerVerticals } from "@/lib/planner-verticals";
import type { PlannerCatalog, PlannerVertical } from "@/lib/types";

import { BuildingPlanner } from "./building-planner";
import { plannerVerticalIcons } from "./planner-icons";
import { PlannerSwitcher } from "./planner-switcher";
import { Suspense } from "react";

import { getCurrentBrowserSavedPlan } from "@/lib/planner-plans";

type PlannerShellProps = {
  vertical: PlannerVertical;
  catalog: PlannerCatalog;
};

async function SavedPlannerWorkspace({
  vertical,
  catalog,
}: {
  vertical: PlannerVertical;
  catalog: PlannerCatalog;
}) {
  const initialPlan = await getCurrentBrowserSavedPlan(vertical);

  return (
    <BuildingPlanner
      key={plannerVerticals[vertical].storageKey}
      catalog={catalog}
      storageKey={plannerVerticals[vertical].storageKey}
      defaultBuildingName={plannerVerticals[vertical].defaultBuildingName}
      disclaimer={plannerVerticals[vertical].disclaimer}
      initialPlan={initialPlan}
    />
  );
}

function PlannerWorkspaceLoading() {
  return (
    <div className="mt-8 rounded-2xl border border-border bg-card p-5">
      <div className="h-8 w-64 animate-pulse rounded-lg bg-muted" />
      <div className="mt-3 h-4 w-full max-w-lg animate-pulse rounded bg-muted" />
      <p className="mt-3 text-xs text-muted-foreground">
        Loading your saved plan…
      </p>
    </div>
  );
}

/**
 * Shared page frame for the hospital, hotel and university planners: intro
 * copy, the vertical switcher and the interactive step workspace.
 */
export function PlannerShell({ vertical, catalog }: PlannerShellProps) {
  const content = plannerVerticals[vertical];

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          <span
            aria-hidden="true"
            className="mt-1 grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand ring-1 ring-brand/15"
          >
            <Icon
              name={plannerVerticalIcons[vertical]}
              className="size-6"
            />
          </span>
          <header className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-brand">
              {content.eyebrow}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              {content.title}
            </h1>
            <p className="mt-4 text-lg leading-8 text-muted-foreground">
              {content.description}
            </p>
          </header>
        </div>

        <PlannerSwitcher current={vertical} />
      </div>

      <Suspense fallback={<PlannerWorkspaceLoading />}>
        <SavedPlannerWorkspace vertical={vertical} catalog={catalog} />
      </Suspense>
    </div>
  );
}
