import "server-only";

import type { Session } from "next-auth";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getPlannerVerticals } from "@/lib/routes/registry";
import type { PlannerVertical } from "@/lib/types";

import {
  normalizeOverrides,
  resolveViewerPermissions,
  type PermissionOverride,
} from "./permissions";
import { loadRoleCapabilityMap } from "./permission-store";
import {
  isUserRole,
  isUserStatus,
  viewerAccessContext,
  type AuthViewer,
} from "./roles";

type ViewerRow = {
  id: string;
  email: string | null;
  name: string | null;
  role: string;
  status: string;
  passwordHash: string | null;
  verticalAccess: Array<{ vertical: string }>;
  permissions?: Array<{ permission: string; effect: string }>;
};

export function buildViewer(
  row: ViewerRow,
  options: {
    fallbackEmail?: string | null;
    roleCapabilities?: Record<string, string[]> | null;
  } = {},
): AuthViewer {
  const grantable = new Set<string>(getPlannerVerticals());
  const verticals = row.verticalAccess
    .map((access) => access.vertical)
    .filter((vertical): vertical is PlannerVertical =>
      grantable.has(vertical),
    );
  const role = isUserRole(row.role) ? row.role : "planner";
  const status = isUserStatus(row.status) ? row.status : "pending";
  const overrides: PermissionOverride[] = normalizeOverrides(
    (row.permissions ?? []).map((entry) => ({
      permission: entry.permission,
      effect: entry.effect === "deny" ? "deny" : "allow",
    })),
  );
  const uniqueVerticals = [...new Set(verticals)];
  const permissions = resolveViewerPermissions({
    role,
    status,
    verticals: uniqueVerticals,
    roleCapabilities: options.roleCapabilities ?? null,
    overrides,
  });

  return {
    id: row.id,
    email: row.email ?? options.fallbackEmail ?? "",
    name: row.name,
    role,
    status,
    verticals: uniqueVerticals,
    hasPassword: Boolean(row.passwordHash),
    permissions,
    overrides,
  };
}

/**
 * Reads the JWT session, then hydrates the viewer from Postgres on every call.
 * Role, status, vertical grants, role template toggles and per-user permission
 * overrides therefore take effect immediately rather than waiting for token
 * expiry. A session-version mismatch (suspension or forced logout) is treated
 * as signed out.
 *
 * Never call this inside a `"use cache"` function: it reads request cookies.
 */
export async function getViewer(): Promise<AuthViewer | null> {
  let session: Session | null = null;
  try {
    session = await auth();
  } catch (error) {
    console.error("Failed to read auth session:", error);
    return null;
  }

  const sessionUser = session?.user;
  const userId = sessionUser?.id;
  if (!sessionUser || !userId) {
    return null;
  }

  try {
    const [row, roleCapabilities] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        include: {
          verticalAccess: { select: { vertical: true } },
          permissions: { select: { permission: true, effect: true } },
        },
      }),
      loadRoleCapabilityMap(),
    ]);
    if (!row) {
      return null;
    }

    const tokenVersion = sessionUser.sessionVersion ?? 0;
    if (row.sessionVersion !== tokenVersion) {
      return null;
    }

    return buildViewer(row, {
      fallbackEmail: sessionUser.email ?? null,
      roleCapabilities,
    });
  } catch (error) {
    console.error("Failed to load the current viewer:", error);
    return null;
  }
}

export async function getCurrentAccessContext() {
  const viewer = await getViewer();
  return { viewer, context: viewerAccessContext(viewer) };
}
