import { plannerVerticals } from "@/lib/planner-verticals";
import type { PlannerCatalog, PlannerVertical } from "@/lib/types";

import { BuildingPlanner } from "./building-planner";
import { PlannerSwitcher } from "./planner-switcher";

type PlannerShellProps = {
  vertical: PlannerVertical;
  catalog: PlannerCatalog;
};

/**
 * Shared page frame for the hospital and hotel planners: intro copy, the
 * vertical switcher and the interactive step workspace.
 */
export function PlannerShell({ vertical, catalog }: PlannerShellProps) {
  const content = plannerVerticals[vertical];

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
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

        <PlannerSwitcher current={vertical} />
      </div>

      <BuildingPlanner
        key={content.storageKey}
        catalog={catalog}
        storageKey={content.storageKey}
        defaultBuildingName={content.defaultBuildingName}
        disclaimer={content.disclaimer}
      />
    </div>
  );
}
