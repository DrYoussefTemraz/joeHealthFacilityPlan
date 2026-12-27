"use client";

import Link from "next/link";
import { useActionState } from "react";

import { resetPasswordAction } from "@/app/auth/actions";
import type { AuthActionResult } from "@/lib/auth/invitations";

import { FormMessage } from "./auth-card";
import { NewPasswordFields } from "./new-password-fields";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<AuthActionResult | null, FormData>(
    resetPasswordAction,
    null,
  );

  if (state?.ok) {
    return (
      <div className="space-y-4">
        <FormMessage status="success" message={state.message} />
        <Link
          href="/login"
          className="inline-flex w-full items-center justify-center rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Continue to sign in
        </Link>
      </div>
    );
  }

  const errors = state?.ok === false ? state.fieldErrors : undefined;

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="token" value={token} />
      {state && !state.ok ? (
        <FormMessage status="error" message={state.message} />
      ) : null}

      <NewPasswordFields
        errors={errors}
        passwordLabel="New password"
        confirmLabel="Confirm password"
      />

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Updating password…" : "Set new password"}
      </button>
    </form>
  );
}
