import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { AuthCard, FormMessage } from "@/components/auth/auth-card";
import { InviteForm } from "@/components/auth/invite-form";
import { getInvitationPreview } from "@/lib/auth/invitations";
import { roleLabel, isUserRole } from "@/lib/auth/roles";
import { plannerVerticals } from "@/lib/planner-verticals";

export const metadata: Metadata = {
  title: "Accept invitation",
  robots: { index: false, follow: false },
};

type InviteParams = Promise<{ token: string }>;

function googleEnabled(): boolean {
  return Boolean(
    process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
  );
}

export default function InvitePage({ params }: { params: InviteParams }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16" aria-hidden="true">
          <div className="h-96 animate-pulse rounded-2xl border border-border bg-card" />
        </div>
      }
    >
      <InviteContent params={params} />
    </Suspense>
  );
}

async function InviteContent({ params }: { params: InviteParams }) {
  await connection();
  const { token } = await params;
  const preview = await getInvitationPreview(token);

  if (!preview) {
    return (
      <AuthCard
        eyebrow="Invitation"
        title="Invitation not found"
        description="Check that you copied the complete link. Invitation links are single-use and expire after seven days."
      >
        <FormMessage
          status="error"
          message="This invitation link is invalid, expired or has already been used. Ask a super admin for a fresh link."
        />
      </AuthCard>
    );
  }

  if (preview.status !== "pending") {
    return (
      <AuthCard
        eyebrow="Invitation"
        title={
          preview.status === "expired"
            ? "Invitation expired"
            : preview.status === "accepted"
              ? "Invitation already used"
              : "Invitation revoked"
        }
        description={`The invitation for ${preview.email} is no longer active.`}
        footer={
          <p>
            Already activated?{" "}
            <Link
              href="/login"
              className="font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Sign in
            </Link>
            .
          </p>
        }
      >
        <FormMessage
          status="error"
          message="Ask a super admin to send a fresh invitation link."
        />
      </AuthCard>
    );
  }

  const role = isUserRole(preview.role) ? preview.role : "planner";
  const verticalLabels = preview.verticals
    .map((vertical) => plannerVerticals[vertical]?.theme.switcherLabel ?? vertical)
    .join(", ");
  const expires = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(preview.expiresAt));

  return (
    <AuthCard
      eyebrow="Invitation"
      title="Activate your JoeHealthPlan account"
      description={
        <>
          You were invited as <strong className="font-semibold text-foreground">{roleLabel(role)}</strong>{" "}
          for <strong className="font-semibold text-foreground">{preview.email}</strong>
          {preview.verticals.length > 0 ? (
            <>
              {" "}with access to {verticalLabels}.
            </>
          ) : (
            "."
          )}{" "}
          This link expires {expires} UTC.
        </>
      }
    >
      <InviteForm
        token={token}
        email={preview.email}
        googleEnabled={googleEnabled()}
      />
    </AuthCard>
  );
}
