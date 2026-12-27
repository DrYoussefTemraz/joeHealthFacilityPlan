import {
  APP_ROUTES,
  PLANNER_ACTION_ROUTE_IDS,
  PLANNER_STEP_ROUTE_IDS,
  PLANNER_SUMMARY_TAB_IDS,
  getPlannerActionRouteId,
  getPlannerRouteId,
  getPlannerStepRouteId,
  getPlannerSummaryRouteId,
  getPlannerVerticals,
  getRouteById,
} from "@/lib/routes/registry";
import type { PlannerVertical } from "@/lib/types";

/** Account types stored in `User.role`. */
export type UserRole = "planner" | "reviewer" | "admin" | "super_admin";

/** Account states stored in `User.status`. */
export type UserStatus = "pending" | "active" | "suspended";

/** Serializable viewer handed to server helpers and client components. */
export type AuthViewer = {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  status: UserStatus;
  /** Approved planner vertical keys; empty for other roles or pending users. */
  verticals: PlannerVertical[];
  /** Whether the account has an email/password credential. */
  hasPassword: boolean;
};

export const USER_ROLES: UserRole[] = [
  "planner",
  "reviewer",
  "admin",
  "super_admin",
];

export const USER_STATUSES: UserStatus[] = [
  "pending",
  "active",
  "suspended",
];

/** Planner actions available to guests exploring a planner locally. */
export const PLANNER_VIEW_ACTIONS = ["reset", "load-example"] as const;

/** Why a planner is in local-only mode, used for user-facing copy. */
export type PlannerLocalReason =
  | "guest"
  | "pending"
  | "unapproved"
  | "admin";

export function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" && USER_ROLES.includes(value as UserRole)
  );
}

export function isUserStatus(value: unknown): value is UserStatus {
  return (
    typeof value === "string" && USER_STATUSES.includes(value as UserStatus)
  );
}

export function roleLabel(role: UserRole): string {
  switch (role) {
    case "planner":
      return "Planner";
    case "reviewer":
      return "Reviewer / client";
    case "admin":
      return "Admin";
    case "super_admin":
      return "Super admin";
  }
}

export function statusLabel(status: UserStatus): string {
  switch (status) {
    case "pending":
      return "Pending approval";
    case "active":
      return "Active";
    case "suspended":
      return "Suspended";
  }
}

export function isActiveViewer(
  viewer: AuthViewer | null | undefined,
): boolean {
  return Boolean(viewer && viewer.status === "active");
}

export function isAdminViewer(
  viewer: AuthViewer | null | undefined,
): boolean {
  return Boolean(
    viewer &&
      viewer.status === "active" &&
      (viewer.role === "admin" || viewer.role === "super_admin"),
  );
}

export function isSuperAdmin(viewer: AuthViewer | null | undefined): boolean {
  return Boolean(
    viewer && viewer.status === "active" && viewer.role === "super_admin",
  );
}

function routePermission(routeId: string): string {
  const route = getRouteById(routeId);
  if (!route) {
    throw new Error(`Unknown route id "${routeId}"`);
  }
  return route.permission;
}

/**
 * Planner route permissions for local exploration: opening each vertical,
 * moving through its steps/tabs and resetting or loading an example. Server
 * save, complete, share and PDF stay locked until a vertical is approved.
 */
export function guestPlannerViewPermissions(): string[] {
  const permissions = new Set<string>();

  for (const vertical of getPlannerVerticals()) {
    permissions.add(routePermission(getPlannerRouteId(vertical)));
    for (const step of PLANNER_STEP_ROUTE_IDS) {
      permissions.add(routePermission(getPlannerStepRouteId(vertical, step)));
    }
    for (const tab of PLANNER_SUMMARY_TAB_IDS) {
      permissions.add(
        routePermission(getPlannerSummaryRouteId(vertical, tab)),
      );
    }
    for (const action of PLANNER_VIEW_ACTIONS) {
      permissions.add(
        routePermission(getPlannerActionRouteId(vertical, action)),
      );
    }
  }

  return [...permissions];
}

function adminPermissions(includeUserManagement: boolean): string[] {
  const permissions = new Set<string>();

  for (const route of APP_ROUTES) {
    if (!route.permission.startsWith("admin.")) {
      continue;
    }
    if (
      !includeUserManagement &&
      route.permission.startsWith("admin.users.")
    ) {
      continue;
    }
    permissions.add(route.permission);
  }

  permissions.add("api.plans.pdf");
  return [...permissions];
}

/**
 * Resolves a viewer (or guest) into permission keys understood by
 * `src/lib/routes/access.ts`.
 *
 * - Guest: local exploration of every planner only.
 * - Pending planner: account page plus local exploration only.
 * - Active planner: local exploration everywhere, plus save/complete/PDF in
 *   approved verticals only.
 * - Reviewer: account page only until plan-scoped shares are added.
 * - Admin: admin routes and PDF export, plus local planner exploration, but no
 *   super-admin user management.
 * - Super admin: wildcard `*`.
 * - Suspended: account page only.
 */
export function viewerPermissions(
  viewer: AuthViewer | null | undefined,
): string[] {
  if (!viewer) {
    return guestPlannerViewPermissions();
  }

  if (viewer.status === "suspended") {
    return ["account.read"];
  }

  // Any pending account (including one assigned an admin role before approval)
  // gets local planner exploration plus its account page only.
  if (viewer.status === "pending") {
    return ["account.read", ...guestPlannerViewPermissions()];
  }

  if (viewer.role === "super_admin") {
    return ["*"];
  }

  if (viewer.role === "admin") {
    return [
      "account.read",
      ...guestPlannerViewPermissions(),
      ...adminPermissions(false),
    ];
  }

  if (viewer.role === "reviewer") {
    return ["account.read"];
  }

  // Active planner: add writes for approved verticals.
  const permissions = new Set<string>([
    "account.read",
    ...guestPlannerViewPermissions(),
  ]);
  const grantable = getPlannerVerticals();
  const approved = viewer.verticals.filter((vertical) =>
    grantable.includes(vertical),
  );

  for (const vertical of approved) {
    permissions.add(`planner.${vertical}.*`);
  }
  if (approved.length > 0) {
    permissions.add("api.plans.pdf");
  }

  return [...permissions];
}

export function viewerAccessContext(viewer: AuthViewer | null | undefined) {
  return { permissions: viewerPermissions(viewer) };
}

/** True when the viewer may save, complete, share or export a given vertical. */
export function canWritePlannerVertical(
  viewer: AuthViewer | null | undefined,
  vertical: PlannerVertical,
): boolean {
  if (!viewer || viewer.status !== "active") {
    return false;
  }
  if (viewer.role === "super_admin") {
    return true;
  }
  return viewer.role === "planner" && viewer.verticals.includes(vertical);
}

/** True when the viewer can open a planner in local exploration mode. */
export function canExplorePlanner(
  viewer: AuthViewer | null | undefined,
  vertical?: PlannerVertical,
): boolean {
  if (vertical && !getPlannerVerticals().includes(vertical)) {
    return false;
  }
  if (!viewer) {
    return true;
  }
  if (viewer.status === "suspended") {
    return false;
  }
  if (viewer.role === "super_admin" || viewer.role === "admin") {
    return true;
  }
  // Planners (pending or active) can explore every vertical locally.
  // Reviewers have no planner access until plan sharing lands.
  return viewer.role === "planner";
}

export function allowedPlannerActions(
  viewer: AuthViewer | null | undefined,
  vertical: PlannerVertical,
): readonly string[] {
  const view: readonly string[] = PLANNER_VIEW_ACTIONS;
  return canWritePlannerVertical(viewer, vertical)
    ? [
        ...view,
        ...PLANNER_ACTION_ROUTE_IDS.filter((action) => !view.includes(action)),
      ]
    : view;
}
