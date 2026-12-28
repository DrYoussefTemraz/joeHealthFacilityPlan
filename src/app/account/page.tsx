import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { signOutAction } from "@/app/auth/actions";
import { AuthCard, FormMessage } from "@/components/auth/auth-card";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { Badge } from "@/components/badge";
import { Icon } from "@/components/icons";
import { PageSkeleton } from "@/components/loading/route-skeletons";
import { requireAccountPage } from "@/lib/auth/guards";
import {
  allowedPlannerVerticals,
  canAccessPlannerVertical,
  canWritePlannerVertical,
  hasAnyAdminAccess,
  roleLabel,
  statusLabel,
  viewerAccessContext,
  viewerCan,
  viewerPermissions,
} from "@/lib/auth/roles";
import {
  PLANNER_STEP_LABELS,
  getPlannerCapabilities,
} from "@/lib/auth/permissions";
import { ADMIN_ENTITY_KEYS } from "@/lib/admin/keys";
import type { PlannerStepId } from "@/components/planner/planner-steps";
import { plannerVerticals } from "@/lib/planner-verticals";
import { canAccessRoute } from "@/lib/routes/access";
import {
  getAdminEntityRouteId,
  getPlannerRouteHref,
  getRouteHref,
} from "@/lib/routes/registry";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

type SearchParams = Record<string, string | string[] | undefined>;

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

/** First admin page the viewer may actually open, starting at the overview. */
function firstAdminHref(viewer: Parameters<typeof viewerAccessContext>[0]): string | null {
  const context = viewerAccessContext(viewer);
  if (canAccessRoute("admin.overview", context)) {
    return "/admin";
  }
  if (canAccessRoute("admin.plans", context)) {
    return "/admin/plans";
  }
  for (const key of ADMIN_ENTITY_KEYS) {
    const routeId = getAdminEntityRouteId(key, "list");
    if (canAccessRoute(routeId, context)) {
      return getRouteHref(routeId);
    }
  }
  if (viewerCan(viewer, "admin.users.read")) {
    return "/admin/users";
  }
  if (viewerCan(viewer, "admin.roles.read")) {
    return "/admin/roles";
  }
  return null;
}

function deniedMessage(denied: string): string | null {
  switch (denied) {
    case "admin":
      return "Your account does not have admin dashboard access.";
    case "admin-users":
      return "User and invitation management is limited to super admins.";
    case "planner":
      return "Your account cannot open the planner. Sign in with an approved planner account or continue as a guest.";
    default:
      return denied
        ? "Your account does not have access to that area."
        : null;
  }
}

export default function AccountPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AccountContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AccountContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();
  const viewer = await requireAccountPage("/account");
  const query = await searchParams;
  const denied = param(query.denied);

  if (viewer.status === "pending") {
    redirect("/pending");
  }

  const deniedText = deniedMessage(denied);
  const permissions = viewerPermissions(viewer);
  const accessibleVerticals = allowedPlannerVerticals(viewer);
  const isAdmin = viewer.status === "active" && hasAnyAdminAccess(viewer);
  const isSuperAdmin = viewer.status === "active" && viewer.role === "super_admin";
  const adminHref = isAdmin ? firstAdminHref(viewer) : null;

  return (
    <AuthCard
      eyebrow="Your account"
      title={viewer.name || viewer.email}
      description="Account type, approval status and planner access are controlled by a super admin."
      wide
      footer={
        <div className="flex flex-wrap items-start justify-between gap-3">
          <p className="max-w-lg text-xs leading-5">
            Planner changes take effect immediately: role, status and vertical
            approvals are re-read from the database on every request.
          </p>
          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Sign out
            </button>
          </form>
        </div>
      }
    >
      <div className="space-y-5">
        {deniedText ? <FormMessage status="error" message={deniedText} /> : null}

        <dl className="grid gap-3 rounded-xl border border-border bg-muted/30 p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Email</dt>
            <dd className="mt-0.5 break-all font-medium text-foreground">
              {viewer.email}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Account type</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {roleLabel(viewer.role)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Status</dt>
            <dd className="mt-0.5">
              <Badge
                variant={
                  viewer.status === "active"
                    ? "good"
                    : viewer.status === "suspended"
                      ? "crit"
                      : "warn"
                }
              >
                {statusLabel(viewer.status)}
              </Badge>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">
              Planner approvals
            </dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {isSuperAdmin
                ? "All current and future planners"
                : accessibleVerticals.length > 0
                  ? accessibleVerticals
                      .map(
                        (vertical) =>
                          plannerVerticals[vertical]?.theme.switcherLabel ??
                          vertical,
                      )
                      .join(", ")
                  : viewer.status !== "active"
                    ? "Available once the account is active"
                    : "No planner access granted"}
            </dd>
          </div>
        </dl>

        {viewer.status === "suspended" ? (
          <FormMessage
            status="error"
            message="This account is suspended. Contact a super admin to reactivate it."
          />
        ) : null}

        {viewer.status === "active" ? (
          <section
            id="change-password"
            aria-labelledby="account-change-password"
            className="scroll-mt-28 rounded-xl border border-border bg-card p-4 sm:p-5"
          >
            <h2
              id="account-change-password"
              className="text-sm font-semibold text-foreground"
            >
              {viewer.hasPassword ? "Change password" : "Set a password"}
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {viewer.hasPassword
                ? "Enter your current password, then choose a new one that meets the requirements below."
                : "You currently sign in with Google only. Set a password to sign in with email and password as well."}
            </p>
            <div className="mt-4">
              <ChangePasswordForm hasPassword={viewer.hasPassword} />
            </div>
          </section>
        ) : null}

        {adminHref ? (
          <Link
            href={adminHref}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Icon name="gauge" className="size-4" />
            Open admin dashboard
          </Link>
        ) : null}

        {isSuperAdmin ? (
          <Link
            href="/admin/users"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Icon name="users" className="size-4" />
            Manage users and invitations
          </Link>
        ) : null}

        {viewer.status === "active" &&
        accessibleVerticals.length > 0 ? (
          <section aria-labelledby="account-planners">
            <h2 id="account-planners" className="text-sm font-semibold text-foreground">
              Planners
            </h2>
            <ul className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border">
              {accessibleVerticals.map((vertical) => {
                const content = plannerVerticals[vertical];
                const canSave = canWritePlannerVertical(viewer, vertical);
                const capabilities = getPlannerCapabilities(
                  permissions,
                  vertical,
                );
                const visibleSteps = (
                  Object.keys(capabilities.steps) as PlannerStepId[]
                )
                  .filter((step) => capabilities.steps[step])
                  .map((step) => PLANNER_STEP_LABELS[step]);
                return (
                  <li
                    key={vertical}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{content.label}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {canSave
                          ? "Can save and complete plans."
                          : "View-only or limited access. Save and complete are not permitted."}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Steps: {visibleSteps.length > 0 ? visibleSteps.join(", ") : "None"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={canSave ? "good" : "neutral"}>
                        {canSave ? "Can edit" : "Read only"}
                      </Badge>
                      <Link
                        href={getPlannerRouteHref(vertical)}
                        className="text-xs font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                      >
                        Open
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {viewer.status === "active" ? (
          <section aria-labelledby="account-access">
            <h2 id="account-access" className="text-sm font-semibold text-foreground">
              Effective access
            </h2>
            <div className="mt-2 rounded-xl border border-border bg-muted/30 p-3 text-xs leading-5 text-muted-foreground">
              {isSuperAdmin ? (
                <p>Super admin: unrestricted access to every current and future feature.</p>
              ) : (
                <>
                  <p>
                    {isAdmin
                      ? "Admin dashboard access is enabled for the capabilities granted to your role and overrides."
                      : "No admin dashboard access."}
                  </p>
                  <p className="mt-1">
                    {viewer.overrides && viewer.overrides.length > 0
                      ? `${viewer.overrides.length} per-user permission ${
                          viewer.overrides.length === 1 ? "override" : "overrides"
                        } applied.`
                      : "No per-user permission overrides applied."}
                  </p>
                  <p className="mt-1">
                    {canAccessPlannerVertical(viewer, "healthcare") ||
                    canAccessPlannerVertical(viewer, "hospitality") ||
                    canAccessPlannerVertical(viewer, "universities")
                      ? "Planner access is limited to the verticals listed above."
                      : "No planner verticals are available to this account."}
                  </p>
                </>
              )}
            </div>
          </section>
        ) : null}

        {viewer.role === "reviewer" ? (
          <FormMessage
            status="info"
            message="Reviewer accounts can view and comment on shared plans only. No shared plans are linked to this account yet."
          />
        ) : null}

      </div>
    </AuthCard>
  );
}
