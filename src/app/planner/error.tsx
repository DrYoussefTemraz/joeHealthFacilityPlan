"use client";

import { RouteError } from "@/components/route-error";
import { getRouteHref } from "@/lib/routes/registry";

export default function PlannerError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <RouteError
      error={error}
      retry={retry}
      title="Planner could not load"
      description="The planner catalog or your saved plan could not be loaded. Try again, or return home and reopen the planner you were working in."
      homeHref="/"
      homeLabel="Back to home"
      secondaryLinks={[
        {
          href: getRouteHref("planner.healthcare"),
          label: "Hospital planner",
        },
        {
          href: getRouteHref("planner.hospitality"),
          label: "Hotel planner",
        },
        {
          href: getRouteHref("planner.universities"),
          label: "University planner",
        },
      ]}
    />
  );
}
