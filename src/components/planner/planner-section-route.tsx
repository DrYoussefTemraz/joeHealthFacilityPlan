import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PlannerSkeleton } from "@/components/loading/route-skeletons";
import { getPlannerCatalog } from "@/lib/data";
import type { PlannerVertical } from "@/lib/types";

import { isPlannerStepId } from "./planner-steps";
import { PlannerShell } from "./planner-shell";

type PlannerSectionRouteProps = {
  vertical: PlannerVertical;
  params: Promise<{ section: string }>;
};

/**
 * Shared server entry for `/planner/<vertical>/<section>` URLs. Known steps
 * render the same planner shell with the requested step active; unknown
 * sections resolve to the 404 page.
 */
export function PlannerSectionRoute({
  vertical,
  params,
}: PlannerSectionRouteProps) {
  return (
    <Suspense fallback={<PlannerSkeleton />}>
      <PlannerSectionContent vertical={vertical} params={params} />
    </Suspense>
  );
}

async function PlannerSectionContent({
  vertical,
  params,
}: PlannerSectionRouteProps) {
  const { section } = await params;

  if (!isPlannerStepId(section)) {
    notFound();
  }

  const catalog = await getPlannerCatalog(vertical);

  return (
    <PlannerShell
      vertical={vertical}
      catalog={catalog}
      initialStep={section}
    />
  );
}
