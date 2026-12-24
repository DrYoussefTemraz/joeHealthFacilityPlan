import Link from "next/link";

import { Icon } from "@/components/icons";
import { PLANNER_VERTICAL_ORDER, plannerVerticals } from "@/lib/planner-verticals";
import {
  getPlannerRouteHref,
  getPlannerRouteId,
} from "@/lib/routes/registry";
import type { PlannerVertical } from "@/lib/types";

import { plannerVerticalIcons } from "./planner-icons";

type PlannerSwitcherProps = {
  current: PlannerVertical;
};

/** Tabs that jump between the hospital, hotel and university planners. */
export function PlannerSwitcher({ current }: PlannerSwitcherProps) {
  return (
    <nav
      aria-label="Planner type"
      className="inline-flex flex-wrap items-center gap-1 rounded-full border border-border bg-card p-1 text-sm font-medium"
    >
      {PLANNER_VERTICAL_ORDER.map((vertical) => {
        const option = plannerVerticals[vertical];
        const active = vertical === current;
        const routeId = getPlannerRouteId(vertical);

        return (
          <Link
            key={routeId}
            href={getPlannerRouteHref(vertical)}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
              active
                ? "bg-brand-soft text-brand ring-1 ring-brand/20"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon
              name={plannerVerticalIcons[vertical]}
              className="size-3.5 shrink-0"
            />
            {option.label}
          </Link>
        );
      })}
    </nav>
  );
}
