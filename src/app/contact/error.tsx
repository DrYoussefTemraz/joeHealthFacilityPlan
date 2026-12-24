"use client";

import { RouteError } from "@/components/route-error";

export default function ContactError({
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
      title="Contact page could not load"
      description="The planning office contact details could not be rendered right now. Try again, or return to the home page while we recover."
      homeHref="/"
      homeLabel="Back to home"
    />
  );
}
