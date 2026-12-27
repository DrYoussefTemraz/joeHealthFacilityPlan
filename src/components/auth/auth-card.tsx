import Link from "next/link";
import type { ReactNode } from "react";

import { Icon } from "@/components/icons";

type AuthCardProps = {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
};

/** Shared visual frame for login, signup, invite and account status pages. */
export function AuthCard({
  eyebrow,
  title,
  description,
  children,
  footer,
  wide = false,
}: AuthCardProps) {
  return (
    <div
      className={`mx-auto w-full px-4 py-12 sm:px-6 sm:py-16 ${
        wide ? "max-w-3xl" : "max-w-md"
      }`}
    >
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Icon name="arrow-right" className="size-3.5 rotate-180" />
          Back to JoeHealthPlan
        </Link>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <div className="mt-3 text-sm leading-6 text-muted-foreground">
            {description}
          </div>
        ) : null}
        <div className="mt-6">{children}</div>
        {footer ? (
          <div className="mt-6 border-t border-border pt-5 text-sm text-muted-foreground">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function FormMessage({
  status,
  message,
}: {
  status: "error" | "success" | "info";
  message: string;
}) {
  const tone =
    status === "error"
      ? "border-crit/40 bg-crit-soft text-crit"
      : status === "success"
        ? "border-good/40 bg-good-soft text-good"
        : "border-border bg-muted/50 text-muted-foreground";

  return (
    <p
      role={status === "error" ? "alert" : "status"}
      className={`rounded-xl border px-3 py-2 text-xs leading-5 ${tone}`}
    >
      {message}
    </p>
  );
}

export function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) {
    return null;
  }
  return (
    <p id={id} className="mt-1 text-xs text-crit">
      {message}
    </p>
  );
}
