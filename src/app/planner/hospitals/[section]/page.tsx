import type { Metadata } from "next";

import { PlannerSectionRoute } from "@/components/planner/planner-section-route";
import { PLANNER_STEP_ROUTE_IDS } from "@/lib/routes/registry";

export const metadata: Metadata = {
  title: "Hospital building planner",
  description:
    "Build a virtual hospital floor by floor, equip every room and assign compatible clinical and support services with EGP charges and planned duration.",
};

export async function generateStaticParams() {
  return PLANNER_STEP_ROUTE_IDS.map((section) => ({ section }));
}

export default function HospitalPlannerSectionPage({
  params,
}: PageProps<"/planner/hospitals/[section]">) {
  return <PlannerSectionRoute vertical="healthcare" params={params} />;
}
