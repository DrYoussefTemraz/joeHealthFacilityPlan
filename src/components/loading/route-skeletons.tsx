import { Skeleton, SkeletonGroup } from "./skeleton";

/** Generic page shape used while any route without its own `loading.tsx` resolves. */
export function PageSkeleton() {
  return (
    <SkeletonGroup label="Loading page…">
      <div className="max-w-2xl">
        <Skeleton className="h-4 w-32 rounded" />
        <Skeleton className="mt-4 h-10 w-72 rounded-lg" />
        <div className="mt-5 space-y-3">
          <Skeleton className="h-4 w-full max-w-xl rounded" />
          <Skeleton className="h-4 w-full max-w-md rounded" />
        </div>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-border bg-card p-6"
          >
            <Skeleton className="h-5 w-2/3 rounded" />
            <Skeleton className="mt-3 h-4 w-1/3 rounded" />
            <div className="mt-5 space-y-2">
              <Skeleton className="h-3.5 w-full rounded" />
              <Skeleton className="h-3.5 w-5/6 rounded" />
            </div>
            <Skeleton className="mt-6 h-10 w-full rounded-full" />
          </div>
        ))}
      </div>
    </SkeletonGroup>
  );
}

/** Mirrors `/facilities`: intro, filter panel and facility card grid. */
export function ListingSkeleton() {
  return (
    <SkeletonGroup label="Loading facilities…">
      <div className="max-w-2xl">
        <Skeleton className="h-10 w-48 rounded-lg" />
        <div className="mt-4 space-y-3">
          <Skeleton className="h-4 w-full max-w-2xl rounded" />
          <Skeleton className="h-4 w-2/3 rounded" />
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-card p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index}>
              <Skeleton className="h-4 w-24 rounded" />
              <Skeleton className="mt-2 h-9 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-border bg-card p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <Skeleton className="h-5 w-2/3 rounded" />
                <Skeleton className="mt-2 h-4 w-28 rounded" />
              </div>
              <Skeleton className="h-6 w-24 shrink-0 rounded-full" />
            </div>

            <div className="mt-5 space-y-2">
              <Skeleton className="h-3.5 w-full rounded" />
              <Skeleton className="h-3.5 w-5/6 rounded" />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3">
              {Array.from({ length: 4 }).map((_, cell) => (
                <div key={cell}>
                  <Skeleton className="h-3 w-20 rounded" />
                  <Skeleton className="mt-1.5 h-4 w-24 rounded" />
                </div>
              ))}
            </div>

            <Skeleton className="mt-6 h-10 w-full rounded-full" />
          </div>
        ))}
      </div>
    </SkeletonGroup>
  );
}

/**
 * Fallback shown while `FacilityDetail` resolves the slug and loads the plan.
 * It mirrors the real layout — header, stat grid, then the sections — so the
 * page keeps its shape instead of collapsing to the back link.
 */
export function FacilityDetailSkeleton() {
  return (
    <SkeletonGroup label="Loading facility plan…" className="mt-8">
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>

      <Skeleton className="mt-4 h-10 w-full max-w-md rounded-lg" />
      <Skeleton className="mt-3 h-4 w-64 rounded" />

      <div className="mt-5 space-y-3">
        <Skeleton className="h-4 w-full max-w-3xl rounded" />
        <Skeleton className="h-4 w-full max-w-2xl rounded" />
      </div>

      <div className="mt-10 grid gap-6 rounded-2xl border border-border bg-card p-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index}>
            <Skeleton className="h-4 w-24 rounded" />
            <Skeleton className="mt-2 h-7 w-20 rounded" />
          </div>
        ))}
      </div>

      <div className="mt-16 space-y-4">
        <Skeleton className="h-6 w-40 rounded" />
        <Skeleton className="h-28 rounded-2xl border border-border bg-card" />
        <Skeleton className="h-28 rounded-2xl border border-border bg-card" />
      </div>
    </SkeletonGroup>
  );
}

/** Mirrors `/contact`: header, form column and contact details column. */
export function ContactSkeleton() {
  return (
    <SkeletonGroup label="Loading contact page…">
      <div className="max-w-2xl">
        <Skeleton className="h-10 w-48 rounded-lg" />
        <div className="mt-4 space-y-3">
          <Skeleton className="h-4 w-full max-w-2xl rounded" />
          <Skeleton className="h-4 w-4/5 rounded" />
        </div>
      </div>

      <div className="mt-12 grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index}>
                <Skeleton className="h-4 w-24 rounded" />
                <Skeleton className="mt-2 h-10 w-full rounded-lg" />
              </div>
            ))}
          </div>
          <div className="mt-4">
            <Skeleton className="h-4 w-28 rounded" />
            <Skeleton className="mt-2 h-32 w-full rounded-lg" />
          </div>
          <Skeleton className="mt-5 h-11 w-40 rounded-full" />
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <Skeleton className="h-5 w-40 rounded" />
          <div className="mt-5 space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-start gap-3">
                <Skeleton className="size-8 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <Skeleton className="h-3 w-24 rounded" />
                  <Skeleton className="mt-1.5 h-4 w-3/4 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </SkeletonGroup>
  );
}

/** Mirrors `/support`: intro, form, guidance cards and planning FAQ. */
export function SupportSkeleton() {
  return (
    <SkeletonGroup label="Loading support page…">
      <div className="max-w-3xl">
        <Skeleton className="h-10 w-64 rounded-lg" />
        <div className="mt-4 space-y-3">
          <Skeleton className="h-4 w-full max-w-2xl rounded" />
          <Skeleton className="h-4 w-4/5 rounded" />
        </div>
      </div>

      <div className="mt-12 grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index}>
                <Skeleton className="h-4 w-24 rounded" />
                <Skeleton className="mt-2 h-10 w-full rounded-lg" />
              </div>
            ))}
          </div>
          <div className="mt-4">
            <Skeleton className="h-4 w-28 rounded" />
            <Skeleton className="mt-2 h-28 w-full rounded-lg" />
          </div>
          <Skeleton className="mt-5 h-11 w-44 rounded-full" />
        </div>

        <div className="space-y-6">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="rounded-2xl border border-border bg-card p-6"
            >
              <Skeleton className="h-5 w-44 rounded" />
              <div className="mt-4 space-y-3">
                <Skeleton className="h-3.5 w-full rounded" />
                <Skeleton className="h-3.5 w-5/6 rounded" />
                <Skeleton className="h-3.5 w-2/3 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-16 grid items-start gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-border bg-card p-5"
          >
            <Skeleton className="h-5 w-40 rounded" />
            <div className="mt-4 space-y-3">
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-4 w-5/6 rounded" />
              <Skeleton className="h-4 w-3/4 rounded" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonGroup>
  );
}

/** Mirrors `/planner`: intro, three step cards, toolbar, floors and summary. */
export function PlannerSkeleton() {
  return (
    <SkeletonGroup label="Loading the building planner…">
      <div className="max-w-3xl">
        <Skeleton className="h-4 w-44 rounded" />
        <Skeleton className="mt-3 h-10 w-96 max-w-full rounded-lg" />
        <div className="mt-5 space-y-3">
          <Skeleton className="h-4 w-full max-w-2xl rounded" />
          <Skeleton className="h-4 w-5/6 rounded" />
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-border bg-card p-5"
          >
            <Skeleton className="h-5 w-32 rounded" />
            <div className="mt-3 space-y-2">
              <Skeleton className="h-3.5 w-full rounded" />
              <Skeleton className="h-3.5 w-5/6 rounded" />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Skeleton className="h-9 w-64 rounded-md" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-36 rounded-full" />
            <Skeleton className="h-9 w-20 rounded-full" />
          </div>
        </div>
        <Skeleton className="mt-3 h-3 w-full max-w-xl rounded" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
        <div className="space-y-5">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-12 rounded-2xl" />
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </SkeletonGroup>
  );
}

/** Fallback used while the saved browser plan resolves inside `PlannerShell`. */
export function PlannerWorkspaceSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-8 rounded-2xl border border-border bg-card p-5"
    >
      <span className="sr-only">Loading your saved plan…</span>
      <Skeleton className="h-8 w-64 rounded-lg" />
      <Skeleton className="mt-3 h-4 w-full max-w-lg rounded" />
      <p className="mt-3 text-xs text-muted-foreground">
        Loading your saved plan…
      </p>
    </div>
  );
}

/** Mirrors the admin shell before the admin guard and `connection()` resolve. */
export function AdminShellSkeleton() {
  return (
    <SkeletonGroup
      label="Loading dashboard…"
      className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-10"
    >
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-card p-3">
            <div className="rounded-xl bg-muted/60 px-3 py-3">
              <Skeleton className="h-3 w-24 rounded" />
              <Skeleton className="mt-2 h-4 w-32 rounded" />
            </div>
            <div className="mt-4 space-y-2">
              {Array.from({ length: 8 }).map((_, index) => (
                <Skeleton key={index} className="h-8 w-full rounded-xl" />
              ))}
            </div>
          </div>
        </aside>
        <div className="space-y-4">
          <Skeleton className="h-24 rounded-2xl border border-border bg-card" />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton
                key={index}
                className="h-28 rounded-2xl border border-border bg-card"
              />
            ))}
          </div>
        </div>
      </div>
    </SkeletonGroup>
  );
}

/** Admin overview metric cards and recent activity. */
export function AdminOverviewSkeleton() {
  return (
    <SkeletonGroup
      label="Loading admin overview…"
      className="space-y-4"
    >
      <Skeleton className="h-24 rounded-2xl border border-border bg-card" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton
            key={index}
            className="h-28 rounded-2xl border border-border bg-card"
          />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl border border-border bg-card" />
    </SkeletonGroup>
  );
}

/** Admin list tables and header filters. */
export function AdminListSkeleton() {
  return (
    <SkeletonGroup label="Loading admin records…" className="space-y-4">
      <Skeleton className="h-20 rounded-2xl border border-border bg-card" />
      <Skeleton className="h-16 rounded-2xl border border-border bg-card" />
      <Skeleton className="h-96 rounded-2xl border border-border bg-card" />
    </SkeletonGroup>
  );
}

/** Admin create/edit forms and plan editor chrome. */
export function AdminFormSkeleton() {
  return (
    <SkeletonGroup label="Loading admin form…" className="space-y-4">
      <Skeleton className="h-20 rounded-2xl border border-border bg-card" />
      <Skeleton className="h-96 rounded-2xl border border-border bg-card" />
    </SkeletonGroup>
  );
}

/** Saved plan detail view in the admin dashboard. */
export function AdminPlanDetailSkeleton() {
  return (
    <SkeletonGroup label="Loading saved plan…" className="space-y-4">
      <Skeleton className="h-20 rounded-2xl border border-border bg-card" />
      <Skeleton className="h-48 rounded-2xl border border-border bg-card" />
      <Skeleton className="h-96 rounded-2xl border border-border bg-card" />
    </SkeletonGroup>
  );
}
