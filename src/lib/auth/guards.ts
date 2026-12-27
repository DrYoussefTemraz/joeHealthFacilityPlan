import "server-only";

import { redirect } from "next/navigation";

import {
  canAccessPermission,
  canAccessRoute,
} from "@/lib/routes/access";

import { getViewer } from "./viewer";
import {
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

/** Admin layouts, pages and actions require an active admin/super-admin. */
export async function canAccessAdminArea(): Promise<boolean> {
  return canAccessRouteAsCurrentViewer("admin.overview");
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

export async function requireAdminPage(
  next = "/admin",
): Promise<AuthViewer> {
  const viewer = await getViewer();
  if (!viewer) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  if (viewer.status === "pending" || viewer.status === "suspended") {
    redirect("/pending");
  }
  if (!canAccessRoute("admin.overview", viewerAccessContext(viewer))) {
    redirect("/account?denied=admin");
  }
  return viewer;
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

export async function requireSuperAdminPage(
  next = "/admin/users",
): Promise<AuthViewer> {
  const viewer = await getViewer();
  if (!viewer) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  if (viewer.status === "pending" || viewer.status === "suspended") {
    redirect("/pending");
  }
  if (!canAccessRoute("admin.users", viewerAccessContext(viewer))) {
    redirect("/account?denied=admin-users");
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
