import Link from "next/link";
import { connection } from "next/server";

import { Icon } from "@/components/icons";
import { allowedPlannerVerticals } from "@/lib/auth/roles";
import { getViewer } from "@/lib/auth/viewer";
import { plannerVerticalIcons } from "@/components/planner/planner-icons";
import { getPlannerRouteHref } from "@/lib/routes/registry";
import type { IconName } from "@/lib/types";

const linkClass =
  "inline-flex items-center gap-2 rounded-full border border-border bg-background px-5 py-3 text-sm font-semibold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-brand-soft";

/** Planner entry buttons filtered to the verticals the viewer may open. */
export async function HomePlannerLinks() {
  await connection();
  const viewer = await getViewer();
  const verticals = allowedPlannerVerticals(viewer);
  if (verticals.length === 0) {
    return null;
  }

  return (
    <>
      {verticals.map((vertical) => (
        <Link
          key={vertical}
          href={getPlannerRouteHref(vertical)}
          className={linkClass}
        >
          <Icon
            name={plannerVerticalIcons[vertical] as IconName}
            className="size-4 text-brand"
          />
          Open the {vertical === "healthcare"
            ? "hospital"
            : vertical === "hospitality"
              ? "hotel"
              : "university"}{" "}
          planner
        </Link>
      ))}
    </>
  );
}
