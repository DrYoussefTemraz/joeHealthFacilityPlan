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
  /** Verticals the viewer may open; omitted shows all (legacy callers). */
  allowed?: PlannerVertical[];
};

/** Tabs that jump between the hospital, hotel and university planners. */
export function PlannerSwitcher({ current, allowed }: PlannerSwitcherProps) {
  const verticals = allowed
    ? PLANNER_VERTICAL_ORDER.filter((vertical) => allowed.includes(vertical))
    : PLANNER_VERTICAL_ORDER;
  if (verticals.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Planner type"
      className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-border/80 bg-card/90 p-1 text-xs font-semibold shadow-sm backdrop-blur sm:rounded-full sm:text-sm"
    >
      {verticals.map((vertical) => {
        const option = plannerVerticals[vertical];
        const active = vertical === current;
        const routeId = getPlannerRouteId(vertical);

        return (
          <Link
            key={routeId}
            href={getPlannerRouteHref(vertical)}
            data-planner-tab={vertical}
            aria-current={active ? "page" : undefined}
            title={option.label}
            className="planner-switcher-link inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors"
          >
            <Icon
              name={plannerVerticalIcons[vertical]}
              className="size-3.5 shrink-0"
            />
            {option.theme.switcherLabel}
          </Link>
        );
      })}
    </nav>
  );
}
