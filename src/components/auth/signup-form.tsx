"use client";

import Link from "next/link";
import { useActionState } from "react";

import { registerAction } from "@/app/auth/actions";
import type { AuthActionResult } from "@/lib/auth/invitations";

import { FieldError, FormMessage } from "./auth-card";
import { NewPasswordFields } from "./new-password-fields";

const inputClass =
  "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand";

export function SignupForm() {
  const [state, action, pending] = useActionState<AuthActionResult | null, FormData>(
    registerAction,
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
      {state && !state.ok ? (
        <FormMessage status="error" message={state.message} />
      ) : null}

      <label className="block">
        <span className="text-xs font-medium text-muted-foreground">Full name</span>
        <input
          name="name"
          autoComplete="name"
          required
          maxLength={160}
          className={inputClass}
          aria-invalid={errors?.name ? true : undefined}
          aria-describedby={errors?.name ? "signup-name-error" : undefined}
        />
        <FieldError id="signup-name-error" message={errors?.name} />
      </label>

      <label className="block">
        <span className="text-xs font-medium text-muted-foreground">Email</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          maxLength={254}
          className={inputClass}
          aria-invalid={errors?.email ? true : undefined}
          aria-describedby={errors?.email ? "signup-email-error" : undefined}
        />
        <FieldError id="signup-email-error" message={errors?.email} />
      </label>

      <NewPasswordFields
        errors={errors}
        passwordLabel="Password"
        confirmLabel="Confirm password"
      />

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Creating account…" : "Create planner account"}
      </button>
    </form>
  );
}
