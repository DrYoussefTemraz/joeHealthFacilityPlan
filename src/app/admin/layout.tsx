import type { Metadata } from "next";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { Suspense } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { AdminShellSkeleton } from "@/components/loading/route-skeletons";
import { requireAdminShellPage } from "@/lib/auth/guards";
import { isSuperAdmin, viewerPermissions } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "Admin dashboard",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminShellSkeleton />}>
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}

async function AdminFrame({ children }: { children: ReactNode }) {
  // Admin reads are request-time only; never prerender dashboard data.
  await connection();

  const viewer = await requireAdminShellPage("/admin");

  return (
    <AdminShell
      canManageUsers={isSuperAdmin(viewer)}
      permissions={viewerPermissions(viewer)}
    >
      {children}
    </AdminShell>
  );
}

export const instant = false;
