import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

type EmptyStateProps = {
  children: ReactNode;
  className?: string;
};

export function EmptyState({ children, className }: EmptyStateProps) {
  return (
    <p
      className={cn(
        "rounded-xl border border-dashed border-border bg-muted/50 p-3 text-xs text-muted-foreground",
        className,
      )}
    >
      {children}
    </p>
  );
}
