import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

type DisclosureProps = {
  summary: ReactNode;
  children: ReactNode;
  className?: string;
  summaryClassName?: string;
  contentClassName?: string;
  open?: boolean;
};

export function Disclosure({
  summary,
  children,
  className,
  summaryClassName,
  contentClassName,
  open,
}: DisclosureProps) {
  return (
    <details
      open={open}
      className={cn("rounded-xl border border-border bg-background", className)}
    >
      <summary
        className={cn(
          "cursor-pointer list-none px-3 py-2.5 text-sm font-semibold text-brand [&::-webkit-details-marker]:hidden",
          summaryClassName,
        )}
      >
        {summary}
      </summary>
      <div className={cn("border-t border-border p-3", contentClassName)}>
        {children}
      </div>
    </details>
  );
}
