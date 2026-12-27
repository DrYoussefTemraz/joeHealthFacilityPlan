"use client";

import Link from "next/link";
import { useActionState } from "react";

import { requestPasswordResetAction } from "@/app/auth/actions";
import type { AuthActionResult } from "@/lib/auth/invitations";

import { FieldError, FormMessage } from "./auth-card";

const inputClass =
  "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<AuthActionResult | null, FormData>(
    requestPasswordResetAction,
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
          Back to sign in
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

      <label className="block">
        <span className="text-xs font-medium text-muted-foreground">Email</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          maxLength={254}
          placeholder="name@organisation.com"
          className={inputClass}
          aria-invalid={errors?.email ? true : undefined}
          aria-describedby={errors?.email ? "forgot-email-error" : undefined}
        />
        <FieldError id="forgot-email-error" message={errors?.email} />
      </label>

      <p className="text-xs leading-5 text-muted-foreground">
        Only active accounts with any role can request a reset. Pending,
        suspended and unknown emails receive the same confirmation message. A
        super admin reviews each request and sends the one-time link manually;
        reset links expire after 24 hours.
      </p>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Submitting request…" : "Request password reset"}
      </button>
    </form>
  );
}
