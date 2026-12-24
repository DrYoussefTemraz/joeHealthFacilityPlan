"use client";

import { useEffect } from "react";

import {
  ErrorState,
  readErrorDigest,
  type ErrorActionLink,
} from "./error-state";

export type RouteErrorProps = {
  error: unknown;
  retry: () => void;
  title: string;
  description: string;
  eyebrow?: string;
  homeHref?: string;
  homeLabel?: string;
  secondaryLinks?: ErrorActionLink[];
  /** Override the outer frame; pass an empty string to render the card only. */
  className?: string;
};

/** Centralised error logging for route boundaries and the root-layout boundary. */
export function useRouteErrorLog(error: unknown): void {
  useEffect(() => {
    // Replace with an error-reporting service when one is wired up.
    console.error(error);
  }, [error]);
}

/**
 * Shared route error boundary body. Next 16 passes `retry`; each route's
 * `error.tsx` only supplies its copy and recovery links.
 */
export function RouteError({
  error,
  retry,
  title,
  description,
  eyebrow,
  homeHref = "/",
  homeLabel = "Back to home",
  secondaryLinks,
  className = "mx-auto flex w-full max-w-6xl justify-center px-6 py-20",
}: RouteErrorProps) {
  useRouteErrorLog(error);

  return (
    <div className={className || undefined}>
      <ErrorState
        title={title}
        description={description}
        digest={readErrorDigest(error)}
        onRetry={retry}
        eyebrow={eyebrow}
        homeHref={homeHref}
        homeLabel={homeLabel}
        secondaryLinks={secondaryLinks}
      />
    </div>
  );
}
