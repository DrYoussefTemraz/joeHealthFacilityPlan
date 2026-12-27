import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { getViewer } from "@/lib/auth/viewer";

export const metadata: Metadata = {
  title: "Forgot password",
  description:
    "Request a password reset for an approved JoeHealthPlan account.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16" aria-hidden="true">
          <div className="h-96 animate-pulse rounded-2xl border border-border bg-card" />
        </div>
      }
    >
      <ForgotPasswordContent />
    </Suspense>
  );
}

async function ForgotPasswordContent() {
  await connection();
  const viewer = await getViewer();
  if (viewer) {
    redirect(viewer.status === "active" ? "/account#change-password" : "/pending");
  }

  return (
    <AuthCard
      eyebrow="Account recovery"
      title="Forgot your password?"
      description="Enter the email on your approved account. There is no outbound email yet, so a super admin reviews requests and sends a one-time reset link manually."
      footer={
        <p>
          Remembered it?{" "}
          <Link
            href="/login"
            className="font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Back to sign in
          </Link>
          . Pending accounts should ask a super admin to activate or re-invite them.
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
