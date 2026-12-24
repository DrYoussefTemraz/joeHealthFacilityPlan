import type { Metadata } from "next";

import { PlannerSectionRoute } from "@/components/planner/planner-section-route";
import { PLANNER_STEP_ROUTE_IDS } from "@/lib/routes/registry";

export const metadata: Metadata = {
  title: "University campus planner",
  description:
    "Build a virtual university floor by floor with teaching spaces, medical skills labs, computing and business labs, student services, accessible bathrooms and student-seat capacity.",
};

export async function generateStaticParams() {
  return PLANNER_STEP_ROUTE_IDS.map((section) => ({ section }));
}

export default function UniversityPlannerSectionPage({
  params,
}: PageProps<"/planner/universities/[section]">) {
  return <PlannerSectionRoute vertical="universities" params={params} />;
}
