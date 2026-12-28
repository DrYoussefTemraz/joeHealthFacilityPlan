import {
  hasPermission,
  resolveViewerPermissions,
  type PermissionOverride,
} from "@/lib/auth/permissions";
import {
  PLANNER_ACTION_ROUTE_IDS,
  PLANNER_STEP_ROUTE_IDS,
  getPlannerVerticals,
  type PlannerActionRouteId,
  type PlannerStepRouteId,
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
  /** Granted planner vertical keys (only effective with planner capabilities). */
  verticals: PlannerVertical[];
  /** Whether the account has an email/password credential. */
  hasPassword: boolean;
  /**
   * Effective concrete permission keys resolved from the role template and
   * per-user overrides. When omitted (legacy fixtures/tests), defaults are
   * resolved from role, status and verticals.
   */
  permissions?: string[];
  /** Raw per-user allow/deny overrides, when hydrated from the database. */
  overrides?: PermissionOverride[];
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
  | "admin"
  | "readonly"
  | "nosave";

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

/**
 * Resolves a viewer (or guest) into concrete permission keys understood by
 * `src/lib/routes/access.ts`.
 *
 * - Guest (null viewer): public site only, no planner or account access.
 * - Pending/suspended accounts: `account.read` only.
 * - Active accounts: role template capabilities expanded for granted planner
 *   verticals, with per-user allow/deny overrides applied (deny wins).
 * - Super admin: wildcard `*`.
 */
export function viewerPermissions(
  viewer: AuthViewer | null | undefined,
): string[] {
  if (!viewer) {
    return [];
  }

  if (viewer.status !== "active") {
    return ["account.read"];
  }

  if (viewer.role === "super_admin") {
    return ["*"];
  }

  if (viewer.permissions) {
    return viewer.permissions;
  }

  return resolveViewerPermissions({
    role: viewer.role,
    status: viewer.status,
    verticals: viewer.verticals,
    overrides: viewer.overrides,
  });
}

export function viewerAccessContext(viewer: AuthViewer | null | undefined) {
  return { permissions: viewerPermissions(viewer) };
}

/** True when the viewer holds a concrete permission key. */
export function viewerCan(
  viewer: AuthViewer | null | undefined,
  permission: string,
): boolean {
  return hasPermission(viewerPermissions(viewer), permission);
}

/** True when the viewer may open the planner vertical. */
export function canAccessPlannerVertical(
  viewer: AuthViewer | null | undefined,
  vertical: PlannerVertical,
): boolean {
  if (!viewer || viewer.status !== "active") {
    return false;
  }
  return viewerCan(viewer, `planner.${vertical}.access`);
}

/** Verticals the viewer may open, in registry order. */
export function allowedPlannerVerticals(
  viewer: AuthViewer | null | undefined,
): PlannerVertical[] {
  return getPlannerVerticals().filter((vertical) =>
    canAccessPlannerVertical(viewer, vertical),
  );
}

/** True when the viewer may view a specific planner step. */
export function canAccessPlannerStep(
  viewer: AuthViewer | null | undefined,
  vertical: PlannerVertical,
  step: PlannerStepRouteId,
): boolean {
  if (!canAccessPlannerVertical(viewer, vertical)) {
    return false;
  }
  return viewerCan(viewer, `planner.${vertical}.step.${step}`);
}

/** Steps the viewer may see in a planner vertical. */
export function allowedPlannerSteps(
  viewer: AuthViewer | null | undefined,
  vertical: PlannerVertical,
): PlannerStepRouteId[] {
  return PLANNER_STEP_ROUTE_IDS.filter((step) =>
    canAccessPlannerStep(viewer, vertical, step),
  );
}

/** True when the viewer holds a planner capability, e.g. `action.save`. */
export function canUsePlannerCapability(
  viewer: AuthViewer | null | undefined,
  vertical: PlannerVertical,
  capabilitySuffix: string,
): boolean {
  if (!viewer || viewer.status !== "active") {
    return false;
  }
  return viewerCan(viewer, `planner.${vertical}.${capabilitySuffix}`);
}

/** True when the viewer may save plan changes in a given vertical. */
export function canWritePlannerVertical(
  viewer: AuthViewer | null | undefined,
  vertical: PlannerVertical,
): boolean {
  return canUsePlannerCapability(viewer, vertical, "action.save");
}

/** True when the viewer can open at least one planner vertical. */
export function canExplorePlanner(
  viewer: AuthViewer | null | undefined,
  vertical?: PlannerVertical,
): boolean {
  if (vertical) {
    return canAccessPlannerVertical(viewer, vertical);
  }
  return allowedPlannerVerticals(viewer).length > 0;
}

export function allowedPlannerActions(
  viewer: AuthViewer | null | undefined,
  vertical: PlannerVertical,
): readonly PlannerActionRouteId[] {
  return PLANNER_ACTION_ROUTE_IDS.filter((action) =>
    canUsePlannerCapability(viewer, vertical, `action.${action}`),
  );
}

/** True when the viewer can open any admin dashboard capability. */
export function hasAnyAdminAccess(
  viewer: AuthViewer | null | undefined,
): boolean {
  if (!viewer || viewer.status !== "active") {
    return false;
  }
  const permissions = viewerPermissions(viewer);
  return permissions.some(
    (permission) =>
      permission === "*" ||
      permission === "admin" ||
      permission.startsWith("admin."),
  );
}
