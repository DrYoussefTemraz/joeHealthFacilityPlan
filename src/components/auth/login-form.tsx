"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";

import { FieldError, FormMessage } from "./auth-card";
import { PasswordField } from "./password-field";

type LoginFormProps = {
  nextPath: string;
  defaultEmail?: string;
  justRegistered?: boolean;
  passwordChanged?: boolean;
  authError?: string;
  googleEnabled: boolean;
};

const inputClass =
  "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand";

export function LoginForm({
  nextPath,
  defaultEmail = "",
  justRegistered = false,
  passwordChanged = false,
  authError,
  googleEnabled,
}: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"credentials" | "google" | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) {
      return;
    }

    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    setBusy("credentials");
    try {
      const result = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
        callbackUrl: nextPath,
      });

      if (!result || result.error) {
        setError("Incorrect email or password. Check your details and try again.");
        setBusy(null);
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch (caught) {
      console.error("Credential sign-in failed:", caught);
      setError("Sign-in could not reach the server. Check your connection and retry.");
      setBusy(null);
    }
  }

  async function handleGoogle() {
    if (busy) {
      return;
    }
    setError(null);
    setBusy("google");
    try {
      await signIn("google", { callbackUrl: nextPath });
    } catch (caught) {
      console.error("Google sign-in failed:", caught);
      setError("Google sign-in could not start. Check your connection and retry.");
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      {passwordChanged ? (
        <FormMessage
          status="success"
          message="Password updated. Sign in again with your new password; every existing session was signed out."
        />
      ) : null}

      {justRegistered ? (
        <FormMessage
          status="success"
          message="Account created. Sign in now; a super admin still needs to approve planner access before you can save or share plans."
        />
      ) : null}

      {authError ? <FormMessage status="error" message={authError} /> : null}

      {googleEnabled ? (
        <>
          <button
            type="button"
            onClick={() => void handleGoogle()}
            disabled={busy !== null}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span aria-hidden="true" className="text-base font-bold">
              G
            </span>
            {busy === "google" ? "Opening Google…" : "Continue with Google"}
          </button>
          <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or use email and password
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      ) : null}

      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4" noValidate>
        <label className="block">
          <span className="text-xs font-medium text-muted-foreground">Email</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.currentTarget.value)}
            className={inputClass}
          />
        </label>

        <div>
          <PasswordField
            label="Password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.currentTarget.value)}
          />
          <div className="mt-1.5 flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <FieldError message={error ?? undefined} />

        <button
          type="submit"
          disabled={busy !== null}
          className="inline-flex w-full items-center justify-center rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy === "credentials" ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="text-xs leading-5 text-muted-foreground">
        Need an account?{" "}
        <Link
          href="/signup"
          className="font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Request planner access
        </Link>
        . If your organisation sent an invitation link, open that link to set your password or continue with Google.
      </p>
    </div>
  );
}
