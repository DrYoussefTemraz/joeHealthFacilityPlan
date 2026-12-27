"use client";

import Link from "next/link";
import { useActionState } from "react";

import { changePasswordAction } from "@/app/auth/actions";
import type { AuthActionResult } from "@/lib/auth/invitations";

import { FormMessage } from "./auth-card";
import { NewPasswordFields } from "./new-password-fields";
import { PasswordField } from "./password-field";

export function ChangePasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action, pending] = useActionState<AuthActionResult | null, FormData>(
    changePasswordAction,
    null,
  );

  if (state?.ok) {
    return (
      <div className="space-y-4">
        <FormMessage status="success" message={state.message} />
        <Link
          href="/login?password=changed"
          className="inline-flex w-full items-center justify-center rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Sign in with your new password
        </Link>
      </div>
    );
  }

  const errors = state?.ok === false ? state.fieldErrors : undefined;

  return (
    <form action={action} className="space-y-4" noValidate>
      {state && !state.ok ? (
        <FormMessage status="error" message={state.message} />
      ) : null}

      {hasPassword ? (
        <PasswordField
          label="Current password"
          name="currentPassword"
          autoComplete="current-password"
          required
          error={errors?.currentPassword}
        />
      ) : (
        <FormMessage
          status="info"
          message="This account uses Google sign-in and has no password yet. Add one below to sign in with email and password too."
        />
      )}

      <NewPasswordFields
        errors={errors}
        passwordLabel={hasPassword ? "New password" : "Password"}
        confirmLabel="Confirm password"
        passwordAutoComplete="new-password"
        confirmAutoComplete="new-password"
      />

      <p className="text-xs leading-5 text-muted-foreground">
        Changing your password signs out every session, including this one. You
        will need to sign in again with your new password.
      </p>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending
          ? "Saving password…"
          : hasPassword
            ? "Update password"
            : "Set password"}
      </button>
    </form>
  );
}
