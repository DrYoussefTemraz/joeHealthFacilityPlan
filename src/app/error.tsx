"use client";

import { RouteError } from "@/components/route-error";

/**
 * Route-level boundary: catches render errors below the root layout, so the
 * site header and footer stay in place. `retry` (Next 16) re-fetches and
 * re-renders the segment rather than only clearing the error state.
 */
export default function AppError({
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
      title="Something went wrong"
      description="This page could not be rendered. The rest of the site is still available — try again, or head back to the home page and pick up from there."
    />
  );
}
