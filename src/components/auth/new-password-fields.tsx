"use client";

import { useState } from "react";

import {
  evaluatePassword,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/lib/auth/password-policy";

import { PasswordField } from "./password-field";

function CheckIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-2.5 ${className}`}
    >
      <path d="M5 12.5l4.2 4.2L19 7" />
    </svg>
  );
}

/** Live checklist and strength meter driven by the shared policy rules. */
export function PasswordRequirements({ password }: { password: string }) {
  const evaluation = evaluatePassword(password);
  const items = [
    {
      key: "length",
      label: `${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} characters`,
      met: evaluation.length,
    },
    { key: "letter", label: "One letter", met: evaluation.letter },
    { key: "number", label: "One number", met: evaluation.number },
  ];

  const strengthLabel =
    password.length === 0
      ? "Add a strong password"
      : evaluation.valid
        ? "Strong password"
        : evaluation.metCount === 2
          ? "Almost there"
          : "Keep going";

  const strengthTone = evaluation.valid
    ? "text-good"
    : password.length > 0 && evaluation.metCount === 2
      ? "text-brand"
      : "text-muted-foreground";

  return (
    <div className="mt-2 rounded-xl border border-border bg-muted/30 p-3">
      <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
        <span className="text-muted-foreground">Password requirements</span>
        <span className={strengthTone} aria-live="polite">
          {strengthLabel}
        </span>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {[0, 1, 2].map((index) => {
          const met = index < evaluation.metCount;
          return (
            <span
              key={index}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
                met
                  ? evaluation.valid
                    ? "bg-good"
                    : "bg-brand"
                  : "bg-border"
              }`}
            />
          );
        })}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
        {items.map((item) => (
          <li
            key={item.key}
            data-met={item.met ? "true" : "false"}
            className={`flex items-center gap-1.5 transition-colors duration-200 ${
              item.met ? "text-good" : "text-muted-foreground"
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${
                item.met
                  ? "border-good bg-good-soft"
                  : "border-border bg-background"
              }`}
            >
              {item.met ? (
                <CheckIcon />
              ) : (
                <span className="size-1.5 rounded-full bg-border" />
              )}
            </span>
            <span>
              <span className="sr-only">{item.met ? "Met: " : "Not met: "}</span>
              {item.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Live confirm-password match indicator. */
export function PasswordMatchStatus({
  password,
  confirmPassword,
}: {
  password: string;
  confirmPassword: string;
}) {
  if (confirmPassword.length === 0) {
    return null;
  }
  const matches = password === confirmPassword;

  return (
    <p
      role="status"
      aria-live="polite"
      className={`mt-1.5 flex items-center gap-1.5 text-xs ${
        matches ? "text-good" : "text-crit"
      }`}
    >
      <span
        aria-hidden="true"
        className={`inline-flex size-4 shrink-0 items-center justify-center rounded-full border ${
          matches ? "border-good bg-good-soft" : "border-crit/50 bg-crit-soft"
        }`}
      >
        {matches ? (
          <CheckIcon />
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="size-2.5"
          >
            <path d="M7 7l10 10M17 7L7 17" />
          </svg>
        )}
      </span>
      {matches ? "Passwords match" : "Passwords do not match yet"}
    </p>
  );
}

type NewPasswordFieldsProps = {
  errors?: { password?: string; confirmPassword?: string };
  passwordLabel?: string;
  confirmLabel?: string;
  passwordName?: string;
  confirmName?: string;
  passwordAutoComplete?: string;
  confirmAutoComplete?: string;
  showRequirements?: boolean;
};

/**
 * New-password + confirm-password pair with eye toggles, a live policy
 * checklist and match guidance. Inputs keep their own state so server-action
 * field errors can still be displayed alongside live feedback.
 */
export function NewPasswordFields({
  errors,
  passwordLabel = "New password",
  confirmLabel = "Confirm password",
  passwordName = "password",
  confirmName = "confirmPassword",
  passwordAutoComplete = "new-password",
  confirmAutoComplete = "new-password",
  showRequirements = true,
}: NewPasswordFieldsProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  return (
    <>
      <div>
        <PasswordField
          label={passwordLabel}
          name={passwordName}
          value={password}
          onChange={(event) => setPassword(event.currentTarget.value)}
          autoComplete={passwordAutoComplete}
          required
          maxLength={PASSWORD_MAX_LENGTH}
          error={errors?.password}
        />
        {showRequirements ? <PasswordRequirements password={password} /> : null}
      </div>

      <div>
        <PasswordField
          label={confirmLabel}
          name={confirmName}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.currentTarget.value)}
          autoComplete={confirmAutoComplete}
          required
          maxLength={PASSWORD_MAX_LENGTH}
          error={errors?.confirmPassword}
        />
        <PasswordMatchStatus
          password={password}
          confirmPassword={confirmPassword}
        />
      </div>
    </>
  );
}
