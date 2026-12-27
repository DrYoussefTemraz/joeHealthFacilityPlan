import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { AuthCard, FormMessage } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { getPasswordResetPreview } from "@/lib/auth/password-reset";

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
};

type ResetParams = Promise<{ token: string }>;

export default function ResetPasswordPage({
  params,
}: {
  params: ResetParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16" aria-hidden="true">
          <div className="h-96 animate-pulse rounded-2xl border border-border bg-card" />
        </div>
      }
    >
      <ResetPasswordContent params={params} />
    </Suspense>
  );
}

async function ResetPasswordContent({ params }: { params: ResetParams }) {
  await connection();
  const { token } = await params;
  const preview = await getPasswordResetPreview(token);

  if (!preview) {
    return (
      <AuthCard
        eyebrow="Password reset"
        title="Reset link not found"
        description="Check that you copied the complete link. Password reset links are single-use and expire after 24 hours."
      >
        <FormMessage
          status="error"
          message="This password reset link is invalid, expired or has already been used. Ask a super admin for a fresh link."
        />
      </AuthCard>
    );
  }

  if (preview.status !== "pending") {
    return (
      <AuthCard
        eyebrow="Password reset"
        title={
          preview.status === "expired"
            ? "Reset link expired"
            : "Reset link already used"
        }
        description={`The password reset link for ${preview.email} is no longer active.`}
        footer={
          <p>
            Already reset your password?{" "}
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
          message="Ask a super admin to generate a fresh password reset link."
        />
      </AuthCard>
    );
  }

  const expires = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(preview.expiresAt));

  return (
    <AuthCard
      eyebrow="Password reset"
      title="Choose a new password"
      description={
        <>
          For <strong className="font-semibold text-foreground">{preview.email}</strong>.
          This single-use link expires {expires} UTC.
        </>
      }
    >
      <ResetPasswordForm token={token} />
    </AuthCard>
  );
}
