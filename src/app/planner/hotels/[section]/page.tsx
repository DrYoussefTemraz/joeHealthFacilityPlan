import type { Metadata } from "next";

import { PlannerSectionRoute } from "@/components/planner/planner-section-route";
import { PLANNER_STEP_ROUTE_IDS } from "@/lib/routes/registry";

export const metadata: Metadata = {
  title: "Hotel building planner",
  description:
    "Build a virtual hotel floor by floor and choose the devices, equipment, guest furniture, public furniture and machines for every guest room and back-of-house space.",
};

export async function generateStaticParams() {
  return PLANNER_STEP_ROUTE_IDS.map((section) => ({ section }));
}

export default function HotelPlannerSectionPage({
  params,
}: PageProps<"/planner/hotels/[section]">) {
  return <PlannerSectionRoute vertical="hospitality" params={params} />;
}
