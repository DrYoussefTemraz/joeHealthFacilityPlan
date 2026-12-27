import "server-only";

import type { Session } from "next-auth";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getPlannerVerticals } from "@/lib/routes/registry";
import type { PlannerVertical } from "@/lib/types";

import {
  isUserRole,
  isUserStatus,
  viewerAccessContext,
  type AuthViewer,
} from "./roles";

function toViewer(
  row: {
    id: string;
    email: string | null;
    name: string | null;
    role: string;
    status: string;
    passwordHash: string | null;
    verticalAccess: Array<{ vertical: string }>;
  },
  fallbackEmail: string | null,
): AuthViewer {
  const grantable = new Set<string>(getPlannerVerticals());
  const verticals = row.verticalAccess
    .map((access) => access.vertical)
    .filter((vertical): vertical is PlannerVertical =>
      grantable.has(vertical),
    );

  return {
    id: row.id,
    email: row.email ?? fallbackEmail ?? "",
    name: row.name,
    role: isUserRole(row.role) ? row.role : "planner",
    status: isUserStatus(row.status) ? row.status : "pending",
    verticals: [...new Set(verticals)],
    hasPassword: Boolean(row.passwordHash),
  };
}

/**
 * Reads the JWT session, then hydrates the viewer from Postgres on every call.
 * Role, status and vertical grants therefore take effect immediately rather
 * than waiting for token expiry. A session-version mismatch (suspension or
 * forced logout) is treated as signed out.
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
    const row = await prisma.user.findUnique({
      where: { id: userId },
      include: { verticalAccess: { select: { vertical: true } } },
    });
    if (!row) {
      return null;
    }

    const tokenVersion = sessionUser.sessionVersion ?? 0;
    if (row.sessionVersion !== tokenVersion) {
      return null;
    }

    return toViewer(row, sessionUser.email ?? null);
  } catch (error) {
    console.error("Failed to load the current viewer:", error);
    return null;
  }
}

export async function getCurrentAccessContext() {
  const viewer = await getViewer();
  return { viewer, context: viewerAccessContext(viewer) };
}
