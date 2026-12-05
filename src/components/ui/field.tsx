import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

type FieldProps = {
  label: ReactNode;
  children: ReactNode;
  hint?: string;
  srOnly?: boolean;
  className?: string;
  labelClassName?: string;
};

export function Field({
  label,
  children,
  hint,
  srOnly = false,
  className,
  labelClassName,
}: FieldProps) {
  return (
    <label className={cn("block", className)}>
      <span
        className={cn(
          srOnly
            ? "sr-only"
            : "mb-1 block text-[11px] font-medium text-muted-foreground",
          labelClassName,
        )}
      >
        {label}
      </span>
      {children}
      {hint ? (
        <span className="mt-1 block text-xs text-muted-foreground">
          {hint}
        </span>
      ) : null}
    </label>
  );
}
