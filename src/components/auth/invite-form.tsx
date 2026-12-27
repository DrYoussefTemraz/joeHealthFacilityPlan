"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn } from "next-auth/react";

import { acceptInviteAction } from "@/app/auth/actions";
import type { AuthActionResult } from "@/lib/auth/invitations";

import { FieldError, FormMessage } from "./auth-card";
import { NewPasswordFields } from "./new-password-fields";

const inputClass =
  "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand";

export function InviteForm({
  token,
  email,
  googleEnabled,
}: {
  token: string;
  email: string;
  googleEnabled: boolean;
}) {
  const [state, action, pending] = useActionState<AuthActionResult | null, FormData>(
    acceptInviteAction,
    null,
  );

  if (state?.ok) {
    return (
      <div className="space-y-4">
        <FormMessage status="success" message={state.message} />
        <Link
          href={`/login?email=${encodeURIComponent(email)}`}
          className="inline-flex w-full items-center justify-center rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Sign in with your new password
        </Link>
      </div>
    );
  }

  const errors = state?.ok === false ? state.fieldErrors : undefined;

  return (
    <div className="space-y-5">
      {googleEnabled ? (
        <>
          <button
            type="button"
            onClick={() => void signIn("google", { callbackUrl: "/account" })}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <span aria-hidden="true" className="text-base font-bold">
              G
            </span>
            Continue with Google as {email}
          </button>
          <p className="text-xs leading-5 text-muted-foreground">
            Sign in with the Google account that uses the invited email address.
            The invitation is applied automatically.
          </p>
          <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or set a password
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      ) : null}

      <form action={action} className="space-y-4" noValidate>
        <input type="hidden" name="token" value={token} />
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
          />
          <FieldError message={errors?.name} />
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
          {pending ? "Activating account…" : "Activate account"}
        </button>
      </form>
    </div>
  );
}
