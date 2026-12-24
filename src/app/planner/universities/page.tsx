import type { Metadata } from "next";

import { PlannerShell } from "@/components/planner/planner-shell";
import { getPlannerCatalog } from "@/lib/data";

export const metadata: Metadata = {
  title: "University campus planner",
  description:
    "Build a virtual university floor by floor with teaching spaces, medical skills labs, computing and business labs, student services, accessible bathrooms and student-seat capacity.",
};

export default async function UniversityPlannerPage() {
  const catalog = await getPlannerCatalog("universities");

  return <PlannerShell vertical="universities" catalog={catalog} />;
}
