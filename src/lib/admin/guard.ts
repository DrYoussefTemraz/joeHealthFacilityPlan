import "server-only";

import {
  hasAnyAdminAccess,
  viewerAccessContext,
  type AuthViewer,
} from "@/lib/auth/roles";
import { getViewer } from "@/lib/auth/viewer";
import { canAccessPermission } from "@/lib/routes/access";

/**
 * True when the current viewer is active and holds at least one admin
 * dashboard capability (or is an active super admin with wildcard access).
 */
export async function isAdminDashboardEnabled(): Promise<boolean> {
  const viewer = await getViewer();
  return hasAnyAdminAccess(viewer);
}

/** True when the current viewer holds a specific concrete permission. */
export async function canAccessAdminPermission(
  permission: string,
): Promise<boolean> {
  const viewer = await getViewer();
  if (!viewer || viewer.status !== "active") {
    return false;
  }
  return canAccessPermission(permission, viewerAccessContext(viewer));
}

export async function getAdminViewer(): Promise<AuthViewer | null> {
  const viewer = await getViewer();
  if (!viewer || !hasAnyAdminAccess(viewer)) {
    return null;
  }
  return viewer;
}
