import type { ReactNode } from "react";

/**
 * Base placeholder primitives shared by every route-level loading skeleton.
 * Blocks are decorative and hidden from assistive technology; the wrapper
 * announces what is loading with `role="status"` and an `sr-only` label.
 */
type SkeletonProps = {
  className?: string;
};

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-muted ${className ?? ""}`}
    />
  );
}

export function SkeletonGroup({
  label,
  children,
  className = "mx-auto w-full max-w-6xl px-6 py-16",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
