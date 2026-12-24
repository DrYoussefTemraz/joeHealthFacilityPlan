import type { Metadata } from "next";

import { NotFoundState } from "@/components/not-found-state";
import { getRouteHref } from "@/lib/routes/registry";

/**
 * Branded 404 for unmatched URLs and for `notFound()` calls such as an unknown
 * facility slug. It renders inside the root layout, so the header and footer
 * are preserved. Next.js injects `noindex` for this response automatically.
 */
export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <NotFoundState
      title="This page is not on the plan"
      description="The address you followed does not match anything in this portfolio. It may have moved, or the link may be out of date. Start from one of these instead."
      homeHref="/"
      homeLabel="Back to home"
      links={[
        { href: getRouteHref("public.facilities"), label: "Browse facilities" },
        {
          href: getRouteHref("planner.healthcare"),
          label: "Open the planner",
        },
      ]}
    />
  );
}
