import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth/auth-card";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = {
  title: "Request planner access",
  description:
    "Create a JoeHealthPlan planner account. A super admin approves planner access and assigns hospital, hotel or university verticals.",
};

export default function SignupPage() {
  return (
    <AuthCard
      eyebrow="Planner access"
      title="Request a planner account"
      description="Create an email-and-password account. Self-signups start as pending planners: you can explore planners locally straight away, and a super admin approves the verticals you can save, share and export."
      footer={
        <p>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Sign in
          </Link>
          . If a super admin sent you an invitation link, open that link instead
          to activate your account with the invited role.
        </p>
      }
    >
      <SignupForm />
    </AuthCard>
  );
}
