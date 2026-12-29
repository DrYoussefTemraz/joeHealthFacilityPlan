"use client";

import { RouteError } from "@/components/route-error";

export default function SupportError({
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
      title="Support page could not load"
      description="The support form and planning FAQ could not be rendered right now. Try again, or contact the planning office while we recover."
      homeHref="/"
      homeLabel="Back to home"
    />
  );
}
