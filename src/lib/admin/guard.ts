import "server-only";

import { viewerAccessContext, type AuthViewer } from "@/lib/auth/roles";
import { getViewer } from "@/lib/auth/viewer";
import { canAccessRoute } from "@/lib/routes/access";

/**
 * The admin dashboard is protected by authentication now: only active admin
 * and super-admin accounts can open it or call its Server Actions.
 */
export async function isAdminDashboardEnabled(): Promise<boolean> {
  const viewer = await getViewer();
  return Boolean(
    viewer &&
      viewer.status === "active" &&
      canAccessRoute("admin.overview", viewerAccessContext(viewer)),
  );
}

export async function getAdminViewer(): Promise<AuthViewer | null> {
  const viewer = await getViewer();
  if (
    !viewer ||
    viewer.status !== "active" ||
    !canAccessRoute("admin.overview", viewerAccessContext(viewer))
  ) {
    return null;
  }
  return viewer;
}
