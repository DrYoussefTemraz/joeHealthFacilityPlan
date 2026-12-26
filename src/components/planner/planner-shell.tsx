import { Icon } from "@/components/icons";
import { PlannerWorkspaceSkeleton } from "@/components/loading/route-skeletons";
import { plannerVerticals } from "@/lib/planner-verticals";
import type { PlannerCatalog, PlannerVertical } from "@/lib/types";

import { BuildingPlanner } from "./building-planner";
import { PlannerMotif } from "./planner-motifs";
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
    <div
      data-planner-vertical={vertical}
      className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12"
    >
      <section className="planner-masthead relative overflow-hidden rounded-2xl border p-6 shadow-sm sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 top-1/2 hidden w-[26rem] max-w-[46%] -translate-y-1/2 select-none text-brand opacity-[0.13] lg:block"
        >
          <PlannerMotif vertical={vertical} className="h-auto w-full" />
        </div>

        <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span
              aria-hidden="true"
              className="mt-1 grid size-12 shrink-0 place-items-center rounded-2xl bg-card/90 text-brand shadow-sm ring-1 ring-brand/25"
            >
              <Icon
                name={plannerVerticalIcons[vertical]}
                className="size-6"
              />
            </span>
            <header className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
                {content.eyebrow}
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                {content.title}
              </h1>
              <p className="mt-3 text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                {content.description}
              </p>
            </header>
          </div>

          <div className="relative shrink-0 xl:pb-1">
            <PlannerSwitcher current={vertical} />
          </div>
        </div>
      </section>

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
