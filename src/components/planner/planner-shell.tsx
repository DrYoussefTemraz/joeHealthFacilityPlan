import { Icon } from "@/components/icons";
import { PlannerWorkspaceSkeleton } from "@/components/loading/route-skeletons";
import { plannerVerticals } from "@/lib/planner-verticals";
import type { PlannerCatalog, PlannerVertical } from "@/lib/types";

import { BuildingPlanner } from "./building-planner";
import { plannerVerticalIcons } from "./planner-icons";
import type { PlannerStepId } from "./planner-steps";
import { PlannerSwitcher } from "./planner-switcher";
import { Suspense } from "react";

import { getCurrentBrowserSavedPlan } from "@/lib/planner-plans";

type PlannerShellProps = {
  vertical: PlannerVertical;
  catalog: PlannerCatalog;
  /** Step supplied by a section URL such as `/planner/hospitals/staffing`. */
  initialStep?: PlannerStepId;
};

async function SavedPlannerWorkspace({
  vertical,
  catalog,
  initialStep,
}: {
  vertical: PlannerVertical;
  catalog: PlannerCatalog;
  initialStep?: PlannerStepId;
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
      initialStep={initialStep}
    />
  );
}

/**
 * Shared page frame for the hospital, hotel and university planners: intro
 * copy, the vertical switcher and the interactive step workspace.
 */
export function PlannerShell({
  vertical,
  catalog,
  initialStep,
}: PlannerShellProps) {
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

      <Suspense fallback={<PlannerWorkspaceSkeleton />}>
        <SavedPlannerWorkspace
          vertical={vertical}
          catalog={catalog}
          initialStep={initialStep}
        />
      </Suspense>
    </div>
  );
}
