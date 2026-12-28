import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { getPlannerVerticals } from "@/lib/routes/registry";
import type { PlannerVertical } from "@/lib/types";

import {
  hashPassword,
  isValidEmail,
  normalizeEmail,
  validatePassword,
} from "./passwords";
import {
  normalizeOverrides,
  type PermissionOverride,
} from "./permissions";
import { replaceUserPermissionOverrides } from "./permission-store";
import {
  isUserRole,
  type UserRole,
} from "./roles";
import { createAuthToken, hashAuthToken } from "./tokens";

export const INVITATION_TTL_DAYS = 7;

export type InvitationStatus = "pending" | "accepted" | "revoked" | "expired";

export type InvitationPreview = {
  id: string;
  email: string;
  role: string;
  verticals: PlannerVertical[];
  status: InvitationStatus;
  expiresAt: string;
  createdAt: string;
};

export type InviteableRole = Exclude<UserRole, "super_admin">;

export type AuthActionResult =
  | { ok: true; message: string; token?: string }
  | {
      ok: false;
      message: string;
      fieldErrors?: Record<string, string>;
    };

function validVerticals(values: readonly string[]): PlannerVertical[] {
  const grantable = new Set<string>(getPlannerVerticals());
  return values.filter(
    (value): value is PlannerVertical => grantable.has(value),
  );
}

function inviteRole(value: string): InviteableRole | null {
  return value === "planner" || value === "reviewer" || value === "admin"
    ? value
    : null;
}

function toPreview(row: {
  id: string;
  email: string;
  role: string;
  verticals: string[];
  status: string;
  expiresAt: Date;
  createdAt: Date;
}, now = new Date()): InvitationPreview {
  const rawStatus =
    row.status === "pending" && row.expiresAt.getTime() <= now.getTime()
      ? "expired"
      : row.status === "accepted" || row.status === "revoked"
        ? row.status
        : "pending";

  return {
    id: row.id,
    email: row.email,
    role: isUserRole(row.role) ? row.role : "planner",
    verticals: validVerticals(row.verticals),
    status: rawStatus,
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

/** Self-signup creates a pending planner with no vertical access. */
export async function registerPendingPlanner(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  const fieldErrors: Record<string, string> = {};

  if (!name) {
    fieldErrors.name = "Enter your full name.";
  } else if (name.length > 160) {
    fieldErrors.name = "Keep your name under 160 characters.";
  }

  if (!email) {
    fieldErrors.email = "Enter your email address.";
  } else if (!isValidEmail(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }

  const passwordCheck = validatePassword(input.password);
  if (!passwordCheck.ok) {
    fieldErrors.password = passwordCheck.message;
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors,
    };
  }

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return {
        ok: false,
        message:
          "An account with this email already exists. Sign in instead, or ask a super admin for an invitation.",
        fieldErrors: { email: "This email is already registered." },
      };
    }

    const pendingInvite = await prisma.invitation.findFirst({
      where: {
        email,
        status: "pending",
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    });
    if (pendingInvite) {
      return {
        ok: false,
        message:
          "This email has an invitation waiting. Open the invitation link sent by your super admin to activate the account.",
        fieldErrors: {
          email: "Use the invitation link for this email instead of signing up.",
        },
      };
    }

    const passwordHash = await hashPassword(input.password);
    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "planner",
        status: "pending",
      },
    });

    return {
      ok: true,
      message:
        "Account created. A super admin must approve your planner access before you can save or share plans.",
    };
  } catch (error) {
    console.error("Failed to register pending planner:", error);
    return {
      ok: false,
      message: "Something went wrong while creating the account. Please try again.",
    };
  }
}

export async function getInvitationPreview(
  token: string,
): Promise<InvitationPreview | null> {
  if (!token || token.length < 20) {
    return null;
  }

  const row = await prisma.invitation.findUnique({
    where: { tokenHash: hashAuthToken(token) },
  });

  return row ? toPreview(row) : null;
}

/**
 * Consumes an active invitation for an existing/new OAuth user. Auth.js calls
 * this from the signIn callback, so an invited email is activated immediately.
 */
export async function applyPendingInvitationToUser(
  userId: string,
  rawEmail: string | null | undefined,
): Promise<{ role: UserRole; verticals: PlannerVertical[] } | null> {
  const email = rawEmail ? normalizeEmail(rawEmail) : "";
  if (!email) {
    return null;
  }

  const now = new Date();
  const invite = await prisma.invitation.findFirst({
    where: {
      email,
      status: "pending",
      expiresAt: { gt: now },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!invite) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, status: true },
  });

  if (!user || user.status === "suspended" || user.role === "super_admin") {
    return null;
  }

  const role = inviteRole(invite.role) ?? "planner";
  const verticals =
    role === "planner" || role === "admin"
      ? validVerticals(invite.verticals)
      : [];

  const applied = await prisma.$transaction(async (tx) => {
    const claimed = await tx.invitation.updateMany({
      where: { id: invite.id, status: "pending" },
      data: {
        status: "accepted",
        acceptedAt: now,
        acceptedById: userId,
      },
    });
    if (claimed.count === 0) {
      return false;
    }

    await tx.user.update({
      where: { id: userId },
      data: {
        role,
        status: "active",
        email,
        emailVerified: now,
      },
    });

    await tx.plannerVerticalAccess.deleteMany({ where: { userId } });
    if (verticals.length > 0) {
      await tx.plannerVerticalAccess.createMany({
        data: verticals.map((vertical) => ({
          userId,
          vertical,
          grantedById: invite.invitedById,
        })),
        skipDuplicates: true,
      });
    }

    return true;
  });

  return applied ? { role, verticals } : null;
}

/** Accepts an invitation by setting a password for the invited email. */
export async function acceptInvitationWithPassword(input: {
  token: string;
  name: string;
  password: string;
}): Promise<AuthActionResult> {
  const preview = await getInvitationPreview(input.token);
  if (!preview || preview.status !== "pending") {
    return {
      ok: false,
      message:
        "This invitation is invalid, expired or has already been used. Ask a super admin for a fresh link.",
    };
  }

  const name = input.name.trim();
  const fieldErrors: Record<string, string> = {};
  if (!name) {
    fieldErrors.name = "Enter your full name.";
  } else if (name.length > 160) {
    fieldErrors.name = "Keep your name under 160 characters.";
  }

  const passwordCheck = validatePassword(input.password);
  if (!passwordCheck.ok) {
    fieldErrors.password = passwordCheck.message;
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors,
    };
  }

  try {
    const now = new Date();
    const invite = await prisma.invitation.findUnique({
      where: { tokenHash: hashAuthToken(input.token) },
    });
    if (
      !invite ||
      invite.status !== "pending" ||
      invite.expiresAt.getTime() <= now.getTime()
    ) {
      return {
        ok: false,
        message:
          "This invitation is invalid, expired or has already been used. Ask a super admin for a fresh link.",
      };
    }

    const email = normalizeEmail(invite.email);
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.status === "active") {
      return {
        ok: false,
        message:
          "An account already exists for this email. Sign in instead; the invitation will be applied to your account automatically.",
      };
    }
    if (existing && existing.status === "suspended") {
      return {
        ok: false,
        message:
          "This account is suspended. Contact a super admin to reactivate it.",
      };
    }

    const role = inviteRole(invite.role) ?? "planner";
    const verticals =
      role === "planner" || role === "admin"
        ? validVerticals(invite.verticals)
        : [];
    const passwordHash = await hashPassword(input.password);

    const accepted = await prisma.$transaction(async (tx) => {
      const claimed = await tx.invitation.updateMany({
        where: { id: invite.id, status: "pending" },
        data: { status: "accepted", acceptedAt: now },
      });
      if (claimed.count === 0) {
        return null;
      }

      const user = existing
        ? await tx.user.update({
            where: { id: existing.id },
            data: {
              name,
              passwordHash,
              role,
              status: "active",
              emailVerified: now,
            },
          })
        : await tx.user.create({
            data: {
              name,
              email,
              passwordHash,
              role,
              status: "active",
              emailVerified: now,
            },
          });

      await tx.invitation.update({
        where: { id: invite.id },
        data: { acceptedById: user.id },
      });

      await tx.plannerVerticalAccess.deleteMany({
        where: { userId: user.id },
      });
      if (verticals.length > 0) {
        await tx.plannerVerticalAccess.createMany({
          data: verticals.map((vertical) => ({
            userId: user.id,
            vertical,
            grantedById: invite.invitedById,
          })),
          skipDuplicates: true,
        });
      }

      return user;
    });

    if (!accepted) {
      return {
        ok: false,
        message:
          "This invitation has already been used. Ask a super admin for a fresh link.",
      };
    }

    return {
      ok: true,
      message: "Invitation accepted. Sign in with your new password.",
    };
  } catch (error) {
    console.error("Failed to accept invitation:", error);
    return {
      ok: false,
      message: "Something went wrong while accepting the invitation. Please try again.",
    };
  }
}

/** Super-admin invitation creation. Returns the raw token once for copying. */
export async function createInvitationRecord(input: {
  email: string;
  role: string;
  verticals: string[];
  invitedById: string | null;
}): Promise<AuthActionResult> {
  const email = normalizeEmail(input.email);
  const fieldErrors: Record<string, string> = {};

  if (!email || !isValidEmail(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }

  const role = inviteRole(input.role);
  if (!role) {
    fieldErrors.role = "Choose planner, reviewer or admin.";
  }

  const verticals =
    role === "planner" || role === "admin"
      ? validVerticals(input.verticals)
      : [];
  if (role === "planner" && verticals.length === 0) {
    fieldErrors.verticals = "Choose at least one planner vertical.";
  }

  if (Object.keys(fieldErrors).length > 0 || !role) {
    return {
      ok: false,
      message: "Please check the invitation fields and try again.",
      fieldErrors,
    };
  }

  const token = createAuthToken();
  const expiresAt = new Date(
    Date.now() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000,
  );

  try {
    await prisma.$transaction([
      prisma.invitation.updateMany({
        where: { email, status: "pending" },
        data: { status: "revoked" },
      }),
      prisma.invitation.create({
        data: {
          email,
          role,
          verticals,
          status: "pending",
          tokenHash: hashAuthToken(token),
          invitedById: input.invitedById,
          expiresAt,
        },
      }),
    ]);

    return {
      ok: true,
      token,
      message: `Invitation created for ${email}. Copy the link now; it cannot be shown again.`,
    };
  } catch (error) {
    console.error("Failed to create invitation:", error);
    return {
      ok: false,
      message: "Something went wrong while creating the invitation. Please try again.",
    };
  }
}

export async function listRecentInvitations(
  take = 20,
): Promise<InvitationPreview[]> {
  const rows = await prisma.invitation.findMany({
    orderBy: { createdAt: "desc" },
    take,
  });
  const now = new Date();
  return rows.map((row) => toPreview(row, now));
}

export async function revokeInvitationRecord(
  id: string,
): Promise<AuthActionResult> {
  try {
    const result = await prisma.invitation.updateMany({
      where: { id, status: "pending" },
      data: { status: "revoked" },
    });
    return result.count > 0
      ? { ok: true, message: "Invitation revoked." }
      : { ok: false, message: "That invitation is no longer pending." };
  } catch (error) {
    console.error("Failed to revoke invitation:", error);
    return { ok: false, message: "The invitation could not be revoked." };
  }
}

export async function listUsersWithAccess(): Promise<
  Array<{
    id: string;
    name: string | null;
    email: string | null;
    role: UserRole;
    status: "pending" | "active" | "suspended";
    verticals: PlannerVertical[];
    hasPassword: boolean;
    hasGoogle: boolean;
    overrides: PermissionOverride[];
    createdAt: string;
    updatedAt: string;
  }>
> {
  const rows = await prisma.user.findMany({
    include: {
      verticalAccess: { select: { vertical: true } },
      accounts: { select: { provider: true } },
      permissions: { select: { permission: true, effect: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: isUserRole(row.role) ? row.role : "planner",
    status:
      row.status === "active" || row.status === "suspended"
        ? row.status
        : "pending",
    verticals: validVerticals(row.verticalAccess.map((access) => access.vertical)),
    hasPassword: Boolean(row.passwordHash),
    hasGoogle: row.accounts.some((account) => account.provider === "google"),
    overrides: normalizeOverrides(
      row.permissions.map((entry) => ({
        permission: entry.permission,
        effect: entry.effect === "deny" ? "deny" : "allow",
      })),
    ),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
}

/**
 * Super-admin session control: increments `sessionVersion` so every existing
 * JWT cookie for the user is treated as signed out on its next request.
 */
export async function revokeUserSessionsRecord(
  userId: string,
): Promise<AuthActionResult> {
  if (!userId) {
    return { ok: false, message: "The user reference is missing." };
  }

  try {
    const result = await prisma.user.updateMany({
      where: { id: userId },
      data: { sessionVersion: { increment: 1 } },
    });
    return result.count > 0
      ? { ok: true, message: "All sessions for this user were signed out." }
      : { ok: false, message: "This user no longer exists." };
  } catch (error) {
    console.error("Failed to revoke user sessions:", error);
    return {
      ok: false,
      message: "Something went wrong while signing out the user's sessions.",
    };
  }
}

/**
 * Updates role, status, planner vertical grants and per-user permission
 * overrides from the super-admin UI. Pass `overrides: undefined` to keep the
 * existing overrides; pass an array (possibly empty) to replace them.
 */
export async function updateUserAccessRecord(input: {
  userId: string;
  actorId: string;
  role: string;
  status: string;
  verticals: string[];
  overrides?: readonly PermissionOverride[];
}): Promise<AuthActionResult> {
  const role = isUserRole(input.role) ? input.role : null;
  const status =
    input.status === "pending" ||
    input.status === "active" ||
    input.status === "suspended"
      ? input.status
      : null;

  if (!role || !status) {
    return { ok: false, message: "Choose a valid role and status." };
  }

  const verticals =
    (role === "planner" || role === "admin") && status === "active"
      ? validVerticals(input.verticals)
      : [];

  try {
    const target = await prisma.user.findUnique({
      where: { id: input.userId },
      select: { id: true, role: true, status: true },
    });
    if (!target) {
      return { ok: false, message: "This user no longer exists." };
    }

    if (target.id === input.actorId) {
      if (role !== "super_admin" || status !== "active") {
        return {
          ok: false,
          message: "You cannot remove your own super-admin access.",
        };
      }
    }

    if (target.role === "super_admin" && (role !== "super_admin" || status !== "active")) {
      const remaining = await prisma.user.count({
        where: {
          role: "super_admin",
          status: "active",
          NOT: { id: target.id },
        },
      });
      if (remaining === 0) {
        return {
          ok: false,
          message: "Keep at least one active super admin.",
        };
      }
    }

    const updates: Prisma.UserUpdateInput = {
      role,
      status,
    };
    // Role changes and suspensions invalidate existing JWT cookies. Password
    // resets increment sessionVersion themselves.
    if (role !== target.role || status === "suspended") {
      updates.sessionVersion = { increment: 1 };
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: target.id },
        data: updates,
      });
      await tx.plannerVerticalAccess.deleteMany({
        where: { userId: target.id },
      });
      if (verticals.length > 0) {
        await tx.plannerVerticalAccess.createMany({
          data: verticals.map((vertical) => ({
            userId: target.id,
            vertical,
            grantedById: input.actorId,
          })),
          skipDuplicates: true,
        });
      }
      if (input.overrides !== undefined) {
        // Pending and suspended accounts are hard-gated to account.read, and
        // super admins use the immutable wildcard, so neither can hold stored
        // per-user permission overrides.
        const overrides =
          role === "super_admin" || status !== "active" ? [] : input.overrides;
        await replaceUserPermissionOverrides(tx, {
          userId: target.id,
          overrides,
          actorId: input.actorId,
        });
      }
    });

    return { ok: true, message: "User access updated." };
  } catch (error) {
    console.error("Failed to update user access:", error);
    return {
      ok: false,
      message: "Something went wrong while updating the user. Please try again.",
    };
  }
}
