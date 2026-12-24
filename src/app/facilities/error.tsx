"use client";

import { RouteError } from "@/components/route-error";

export default function FacilitiesError({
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
      title="Facility plans could not load"
      description="The portfolio data could not be rendered right now. Try again, or browse the facilities list from the start."
      homeHref="/facilities"
      homeLabel="Browse facilities"
      secondaryLinks={[{ href: "/", label: "Back to home" }]}
    />
  );
}
