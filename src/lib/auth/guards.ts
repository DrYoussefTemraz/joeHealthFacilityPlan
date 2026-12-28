import "server-only";

import { redirect } from "next/navigation";

import {
  canAccessPermission,
  canAccessRoute,
} from "@/lib/routes/access";

import { getViewer } from "./viewer";
import {
  hasAnyAdminAccess,
  viewerAccessContext,
  type AuthViewer,
} from "./roles";

/** Server-side route check for the current request's viewer (or guest). */
export async function canAccessRouteAsCurrentViewer(
  routeId: string,
): Promise<boolean> {
  const viewer = await getViewer();
  return canAccessRoute(routeId, viewerAccessContext(viewer));
}

export async function canAccessPermissionAsCurrentViewer(
  permission: string,
): Promise<boolean> {
  const viewer = await getViewer();
  return canAccessPermission(permission, viewerAccessContext(viewer));
}

/** Admin layouts, pages and actions require at least one admin permission. */
export async function canAccessAdminArea(): Promise<boolean> {
  const viewer = await getViewer();
  return hasAnyAdminAccess(viewer);
}

function accountTarget(viewer: AuthViewer | null): string {
  if (!viewer) {
    return "/login?next=%2Faccount";
  }
  if (viewer.status === "pending" || viewer.status === "suspended") {
    return "/pending";
  }
  return "/account";
}

/**
 * Requires the viewer to hold a specific admin route/feature permission.
 * Guests go to login, pending/suspended accounts to /pending, and active
 * accounts without the permission to their account page with a denied notice.
 */
export async function requireAdminRoutePage(
  routeId: string,
  next = "/admin",
): Promise<AuthViewer> {
  const viewer = await getViewer();
  if (!viewer) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  if (viewer.status === "pending" || viewer.status === "suspended") {
    redirect("/pending");
  }
  if (!canAccessRoute(routeId, viewerAccessContext(viewer))) {
    redirect("/account?denied=admin");
  }
  return viewer;
}

/** Admin layout guard: any active account with at least one admin capability. */
export async function requireAdminShellPage(
  next = "/admin",
): Promise<AuthViewer> {
  const viewer = await getViewer();
  if (!viewer) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  if (viewer.status === "pending" || viewer.status === "suspended") {
    redirect("/pending");
  }
  if (!hasAnyAdminAccess(viewer)) {
    redirect("/account?denied=admin");
  }
  return viewer;
}

/** Admin overview page guard (kept for the overview route). */
export async function requireAdminPage(
  next = "/admin",
): Promise<AuthViewer> {
  return requireAdminRoutePage("admin.overview", next);
}

/** Protected account/pending pages: any signed-in viewer may open them. */
export async function requireAccountPage(
  next = "/account",
): Promise<AuthViewer> {
  const viewer = await getViewer();
  if (!viewer) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  return viewer;
}

/** Super-admin-only helpers for user management pages and actions. */
export async function getSuperAdminViewer(): Promise<AuthViewer | null> {
  const viewer = await getViewer();
  if (!viewer) {
    return null;
  }
  return canAccessRoute("admin.users", viewerAccessContext(viewer))
    ? viewer
    : null;
}

/** Super-admin check for any super-admin capability (roles, users). */
export async function getSuperAdminRouteViewer(
  routeId: string,
): Promise<AuthViewer | null> {
  const viewer = await getViewer();
  if (!viewer || viewer.status !== "active") {
    return null;
  }
  return canAccessRoute(routeId, viewerAccessContext(viewer))
    ? viewer
    : null;
}

export async function requireSuperAdminPage(
  next = "/admin/users",
  routeId = "admin.users",
): Promise<AuthViewer> {
  const viewer = await getViewer();
  if (!viewer) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  if (viewer.status === "pending" || viewer.status === "suspended") {
    redirect("/pending");
  }
  if (!canAccessRoute(routeId, viewerAccessContext(viewer))) {
    redirect(
      `/account?denied=${routeId === "admin.users" ? "admin-users" : "admin"}`,
    );
  }
  return viewer;
}

export { accountTarget };

/** Safe relative redirect target for login/Google return URLs. */
export function safeNextPath(value: unknown, fallback = "/account"): string {
  if (typeof value !== "string") {
    return fallback;
  }
  const trimmed = value.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    /[\r\n]/.test(trimmed)
  ) {
    return fallback;
  }

  // Never bounce a signed-in user back to an auth entry point: `/login` would
  // redirect to `next` again and loop.
  const pathname = trimmed.split(/[?#]/, 1)[0];
  if (
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgot-password" ||
    pathname.startsWith("/invite/") ||
    pathname.startsWith("/reset-password/") ||
    pathname.startsWith("/api/auth")
  ) {
    return fallback;
  }

  return trimmed;
}
