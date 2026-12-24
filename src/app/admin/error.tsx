"use client";

import { RouteError } from "@/components/route-error";

export default function AdminError({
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
      title="Admin page could not load"
      description="The requested admin data could not be rendered. Try again, or return to the admin overview and choose another section."
      homeHref="/admin"
      homeLabel="Back to admin overview"
      secondaryLinks={[
        { href: "/admin/plans", label: "Saved plans" },
        { href: "/", label: "Back to site" },
      ]}
    />
  );
}
