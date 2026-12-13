import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export type AdminBannerVariant = "success" | "error" | "warning" | "info";

const variantClasses: Record<AdminBannerVariant, string> = {
  success: "border-good/40 bg-good-soft text-good",
  error: "border-crit/40 bg-crit-soft text-crit",
  warning: "border-warn/40 bg-warn-soft text-warn",
  info: "border-border bg-muted/60 text-muted-foreground",
};

export function AdminBanner({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: AdminBannerVariant;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "rounded-2xl border px-4 py-3 text-sm",
        variantClasses[variant],
        className,
      )}
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      {children ? (
        <div className={cn(title ? "mt-1" : undefined, "leading-relaxed")}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
