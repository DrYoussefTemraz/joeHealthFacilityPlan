import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { safeNextPath } from "@/lib/auth/guards";
import { getViewer } from "@/lib/auth/viewer";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to JoeHealthPlan with email and password or Google.",
};

type SearchParams = Record<string, string | string[] | undefined>;

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function googleEnabled(): boolean {
  return Boolean(
    process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
  );
}

function authErrorMessage(code: string): string | undefined {
  switch (code) {
    case "OAuthAccountNotLinked":
    case "AccessDenied":
      return "That sign-in could not be linked to an account. Use the Google account with a verified email, or sign in with your email and password.";
    case "Configuration":
      return "Sign-in is not configured correctly on this deployment. Contact a super admin.";
    default:
      return code
        ? "Sign-in could not be completed. Try again or use email and password."
        : undefined;
  }
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16" aria-hidden="true">
          <div className="h-96 animate-pulse rounded-2xl border border-border bg-card" />
        </div>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();
  const query = await searchParams;
  const nextPath = safeNextPath(param(query.next));
  const viewer = await getViewer();

  if (viewer) {
    redirect(viewer.status === "active" ? nextPath : "/pending");
  }

  return (
    <AuthCard
      eyebrow="Account"
      title="Sign in to JoeHealthPlan"
      description="Guests can explore every planner locally. Sign in to save plans to your account, share them with reviewers or export PDFs."
      footer={
        <p>
          Planner accounts are invited or approved by a super admin. New
          self-signups start as pending planner accounts with no server save
          access until approved.
        </p>
      }
    >
      <LoginForm
        nextPath={nextPath}
        defaultEmail={param(query.email)}
        justRegistered={param(query.registered) === "1"}
        passwordChanged={param(query.password) === "changed"}
        authError={authErrorMessage(param(query.error))}
        googleEnabled={googleEnabled()}
      />
    </AuthCard>
  );
}
