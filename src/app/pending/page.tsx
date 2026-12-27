import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { signOutAction } from "@/app/auth/actions";
import { AuthCard, FormMessage } from "@/components/auth/auth-card";
import { PageSkeleton } from "@/components/loading/route-skeletons";
import { requireAccountPage } from "@/lib/auth/guards";
import { roleLabel } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "Account approval",
  robots: { index: false, follow: false },
};

export default function PendingPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PendingContent />
    </Suspense>
  );
}

async function PendingContent() {
  await connection();
  const viewer = await requireAccountPage("/pending");

  if (viewer.status === "active") {
    redirect("/account");
  }

  const suspended = viewer.status === "suspended";

  return (
    <AuthCard
      eyebrow={suspended ? "Account suspended" : "Approval pending"}
      title={
        suspended
          ? "Your account is suspended"
          : "Your planner account is awaiting approval"
      }
      description={
        suspended
          ? "A super admin has suspended this account. Contact them to restore access."
          : `You are signed in as ${viewer.email} (${roleLabel(viewer.role)}). A super admin must approve your account and choose which planners you can save, share and export.`
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          {suspended ? (
            <Link
              href="/"
              className="text-xs font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Back to home
            </Link>
          ) : (
            <Link
              href="/planner/hospitals"
              className="text-xs font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Explore planners locally as a guest
            </Link>
          )}
          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Sign out
            </button>
          </form>
        </div>
      }
    >
      {suspended ? (
        <FormMessage
          status="error"
          message="Suspended accounts cannot save, share or access admin features."
        />
      ) : (
        <FormMessage
          status="info"
          message="Until approved, you can explore every planner in local-only mode. Drafts stay in this browser and cannot be saved to your account, shared or exported as PDFs."
        />
      )}
    </AuthCard>
  );
}
