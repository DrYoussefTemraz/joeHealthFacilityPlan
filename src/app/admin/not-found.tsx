import type { Metadata } from "next";

import { NotFoundState } from "@/components/not-found-state";

export const metadata: Metadata = {
  title: "Record not found",
  robots: { index: false, follow: false },
};

/**
 * Admin-scoped 404 for an unknown entity key or a missing saved plan. Thrown
 * from an admin page, it renders inside `AdminShell`; the disabled-dashboard
 * `notFound()` in `admin/layout.tsx` still resolves to the public root 404.
 */
export default function AdminNotFound() {
  return (
    <NotFoundState
      eyebrow="404 · Admin"
      title="Record not found"
      description="This admin section or saved plan does not exist, or its address is out of date. Choose another admin section to continue."
      homeHref="/admin"
      homeLabel="Back to admin overview"
      links={[
        { href: "/admin/plans", label: "Saved plans" },
        { href: "/", label: "Back to site" },
      ]}
    />
  );
}
