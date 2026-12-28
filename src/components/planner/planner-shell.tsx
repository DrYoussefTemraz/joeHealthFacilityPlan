import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Icon } from "@/components/icons";
import { PlannerWorkspaceSkeleton } from "@/components/loading/route-skeletons";
import {
  allowedPlannerVerticals,
  canAccessPlannerVertical,
  viewerPermissions,
} from "@/lib/auth/roles";
import { getViewer } from "@/lib/auth/viewer";
import {
  getPlannerCapabilities,
  hasPermission,
} from "@/lib/auth/permissions";
import { plannerVerticals } from "@/lib/planner-verticals";
import { getSavedPlanForViewer } from "@/lib/planner-plans";
import type { PlannerCatalog, PlannerVertical } from "@/lib/types";

import { BuildingPlanner } from "./building-planner";
import { PlannerMotif } from "./planner-motifs";
import { plannerVerticalIcons } from "./planner-icons";
import type { PlannerStepId } from "./planner-steps";
import { PlannerSwitcher } from "./planner-switcher";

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
  await connection();
  const viewer = await getViewer();
  const baseHref = plannerVerticals[vertical].href;

  if (!viewer) {
    redirect(`/login?next=${encodeURIComponent(baseHref)}`);
  }
  if (viewer.status === "pending" || viewer.status === "suspended") {
    redirect("/pending");
  }
  if (!canAccessPlannerVertical(viewer, vertical)) {
    redirect("/account?denied=planner");
  }

  const permissions = viewerPermissions(viewer);
  const capabilities = getPlannerCapabilities(permissions, vertical);
  const allowedSteps = (
    Object.keys(capabilities.steps) as PlannerStepId[]
  ).filter((step) => capabilities.steps[step]);

  if (allowedSteps.length === 0) {
    redirect("/account?denied=planner");
  }

  if (initialStep && !capabilities.steps[initialStep]) {
    redirect(`${baseHref}/${allowedSteps[0]}`);
  }
  const resolvedStep = initialStep ?? allowedSteps[0];

  const canExportPdf = hasPermission(permissions, "api.plans.pdf");

  const initialPlan = await getSavedPlanForViewer(vertical, viewer.id);

  return (
    <BuildingPlanner
      key={plannerVerticals[vertical].storageKey}
      catalog={catalog}
      storageKey={plannerVerticals[vertical].storageKey}
      defaultBuildingName={plannerVerticals[vertical].defaultBuildingName}
      disclaimer={plannerVerticals[vertical].disclaimer}
      initialPlan={initialPlan}
      initialStep={resolvedStep}
      capabilities={capabilities}
      canExportPdf={canExportPdf}
    />
  );
}

async function SwitcherForViewer({ vertical }: { vertical: PlannerVertical }) {
  await connection();
  const viewer = await getViewer();
  return (
    <PlannerSwitcher
      current={vertical}
      allowed={allowedPlannerVerticals(viewer)}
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
            <Suspense fallback={<PlannerSwitcher current={vertical} />}>
              <SwitcherForViewer vertical={vertical} />
            </Suspense>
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
