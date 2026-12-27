import "server-only";

import { prisma } from "@/lib/db";

import type { AuthActionResult } from "./invitations";
import {
  hashPassword,
  isValidEmail,
  normalizeEmail,
  validatePassword,
  verifyPassword,
} from "./passwords";
import {
  isUserRole,
  isUserStatus,
  type UserRole,
  type UserStatus,
} from "./roles";
import { createAuthToken, hashAuthToken } from "./tokens";

export const PASSWORD_RESET_TTL_HOURS = 24;
export const PASSWORD_RESET_REQUEST_COOLDOWN_MINUTES = 15;

/** Same generic copy for known, unknown and inactive emails. */
export const PASSWORD_RESET_REQUEST_MESSAGE =
  "If an active account matches that email, a reset request has been recorded. A super admin will review it and send you a one-time reset link. Reset links expire after 24 hours.";

export type PasswordResetStatus = "pending" | "used" | "expired";

export type PasswordResetPreview = {
  id: string;
  email: string;
  status: PasswordResetStatus;
  expiresAt: string;
};

export type PasswordResetRequestStatus = "pending" | "handled" | "dismissed";

export type PasswordResetRequestView = {
  id: string;
  email: string;
  status: PasswordResetRequestStatus;
  createdAt: string;
  /** Current account status; "missing" when the linked user was deleted. */
  accountStatus: UserStatus | "missing";
  role: UserRole | null;
};

function toPreview(
  row: {
    id: string;
    expiresAt: Date;
    usedAt: Date | null;
  },
  email: string,
  now = new Date(),
): PasswordResetPreview {
  const status: PasswordResetStatus =
    row.usedAt !== null
      ? "used"
      : row.expiresAt.getTime() <= now.getTime()
        ? "expired"
        : "pending";

  return {
    id: row.id,
    email,
    status,
    expiresAt: row.expiresAt.toISOString(),
  };
}

/**
 * Super-admin helper: issues a one-time password-reset token for an existing
 * account. Only the SHA-256 hash is stored; the raw token is returned once for
 * copying into a link.
 */
export async function createPasswordResetLinkForUser(
  userId: string,
): Promise<AuthActionResult> {
  if (!userId) {
    return { ok: false, message: "The user reference is missing." };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });
    if (!user) {
      return { ok: false, message: "This user no longer exists." };
    }
    const email = normalizeEmail(user.email ?? "");
    if (!email || !isValidEmail(email)) {
      return {
        ok: false,
        message: "This account has no valid email address to reset.",
      };
    }

    const token = createAuthToken();
    const now = new Date();
    const expiresAt = new Date(
      now.getTime() + PASSWORD_RESET_TTL_HOURS * 60 * 60 * 1000,
    );

    await prisma.$transaction([
      prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: now },
      }),
      prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: hashAuthToken(token),
          expiresAt,
        },
      }),
      // Issuing a fresh link resolves any pending "Forgot password?" request
      // for this account so it drops out of the super-admin queue.
      prisma.passwordResetRequest.updateMany({
        where: { userId: user.id, status: "pending" },
        data: { status: "handled", handledAt: now },
      }),
    ]);

    return {
      ok: true,
      token,
      message: `Password reset link created for ${email}. Copy the link now; it cannot be shown again and expires in ${PASSWORD_RESET_TTL_HOURS} hours.`,
    };
  } catch (error) {
    console.error("Failed to create password reset link:", error);
    return {
      ok: false,
      message:
        "Something went wrong while creating the reset link. Please try again.",
    };
  }
}

/**
 * Public "Forgot password?" submission. Only active accounts (any role) queue
 * a request; every valid email receives the same generic response so accounts
 * cannot be enumerated. Repeated submissions are throttled by keeping one
 * pending request and a short cooldown after a request was dismissed/handled.
 */
export async function requestPasswordReset(
  rawEmail: string,
): Promise<AuthActionResult> {
  const email = normalizeEmail(rawEmail);
  if (!email) {
    return {
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { email: "Enter your email address." },
    };
  }
  if (!isValidEmail(email)) {
    return {
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { email: "Enter a valid email address." },
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, status: true },
    });

    if (!user || user.status !== "active" || !user.email) {
      return { ok: true, message: PASSWORD_RESET_REQUEST_MESSAGE };
    }

    const cutoff = new Date(
      Date.now() - PASSWORD_RESET_REQUEST_COOLDOWN_MINUTES * 60 * 1000,
    );
    const existing = await prisma.passwordResetRequest.findFirst({
      where: {
        userId: user.id,
        OR: [{ status: "pending" }, { createdAt: { gt: cutoff } }],
      },
      select: { id: true },
    });

    if (!existing) {
      await prisma.passwordResetRequest.create({
        data: {
          userId: user.id,
          email: normalizeEmail(user.email),
          status: "pending",
        },
      });
    }

    return { ok: true, message: PASSWORD_RESET_REQUEST_MESSAGE };
  } catch (error) {
    console.error("Failed to record password reset request:", error);
    return {
      ok: false,
      message:
        "Something went wrong while submitting your request. Please try again.",
    };
  }
}

/** Pending queue for the super-admin users page, oldest request first. */
export async function listPendingPasswordResetRequests(
  take = 50,
): Promise<PasswordResetRequestView[]> {
  const rows = await prisma.passwordResetRequest.findMany({
    where: { status: "pending" },
    orderBy: { createdAt: "asc" },
    take,
    include: {
      user: { select: { role: true, status: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    status: "pending",
    createdAt: row.createdAt.toISOString(),
    accountStatus: row.user
      ? isUserStatus(row.user.status)
        ? row.user.status
        : "pending"
      : "missing",
    role: row.user && isUserRole(row.user.role) ? row.user.role : null,
  }));
}

/**
 * Super-admin queue action: verifies the account is still active, claims the
 * pending request and issues the one-time reset token in one transaction.
 */
export async function createPasswordResetLinkForRequest(
  requestId: string,
  actorId: string | null,
): Promise<AuthActionResult> {
  if (!requestId) {
    return { ok: false, message: "The reset request reference is missing." };
  }

  try {
    const request = await prisma.passwordResetRequest.findUnique({
      where: { id: requestId },
      include: {
        user: { select: { id: true, email: true, status: true } },
      },
    });

    if (!request) {
      return { ok: false, message: "This reset request no longer exists." };
    }
    if (request.status !== "pending") {
      return {
        ok: false,
        message: "This reset request has already been handled.",
      };
    }

    const user = request.user;
    if (!user || user.status !== "active") {
      return {
        ok: false,
        message:
          "This account is no longer active, so a reset link cannot be issued.",
      };
    }

    const email = normalizeEmail(user.email ?? request.email);
    if (!email || !isValidEmail(email)) {
      return {
        ok: false,
        message: "This account has no valid email address to reset.",
      };
    }

    const token = createAuthToken();
    const now = new Date();
    const expiresAt = new Date(
      now.getTime() + PASSWORD_RESET_TTL_HOURS * 60 * 60 * 1000,
    );

    const handled = await prisma.$transaction(async (tx) => {
      const claimed = await tx.passwordResetRequest.updateMany({
        where: { id: request.id, status: "pending" },
        data: { status: "handled", handledAt: now, handledById: actorId },
      });
      if (claimed.count === 0) {
        return false;
      }

      await tx.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: now },
      });
      await tx.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: hashAuthToken(token),
          expiresAt,
        },
      });
      return true;
    });

    if (!handled) {
      return {
        ok: false,
        message: "This reset request has already been handled.",
      };
    }

    return {
      ok: true,
      token,
      message: `Password reset link created for ${email}. Copy the link now; it cannot be shown again and expires in ${PASSWORD_RESET_TTL_HOURS} hours.`,
    };
  } catch (error) {
    console.error("Failed to create reset link for request:", error);
    return {
      ok: false,
      message:
        "Something went wrong while creating the reset link. Please try again.",
    };
  }
}

export async function dismissPasswordResetRequest(
  requestId: string,
  actorId: string | null,
): Promise<AuthActionResult> {
  if (!requestId) {
    return { ok: false, message: "The reset request reference is missing." };
  }

  try {
    const result = await prisma.passwordResetRequest.updateMany({
      where: { id: requestId, status: "pending" },
      data: { status: "dismissed", handledAt: new Date(), handledById: actorId },
    });
    return result.count > 0
      ? { ok: true, message: "Password reset request dismissed." }
      : { ok: false, message: "That reset request is no longer pending." };
  } catch (error) {
    console.error("Failed to dismiss password reset request:", error);
    return {
      ok: false,
      message: "Something went wrong while dismissing the request.",
    };
  }
}

export async function getPasswordResetPreview(
  token: string,
): Promise<PasswordResetPreview | null> {
  if (!token || token.length < 20) {
    return null;
  }

  try {
    const row = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashAuthToken(token) },
      include: { user: { select: { email: true } } },
    });
    if (!row) {
      return null;
    }
    return toPreview(row, row.user.email ?? "");
  } catch (error) {
    console.error("Failed to read password reset token:", error);
    return null;
  }
}

/** Validates the one-time link and replaces the password immediately. */
export async function resetPasswordWithToken(input: {
  token: string;
  password: string;
}): Promise<AuthActionResult> {
  const passwordCheck = validatePassword(input.password);
  if (!passwordCheck.ok) {
    return {
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { password: passwordCheck.message },
    };
  }

  if (!input.token || input.token.length < 20) {
    return {
      ok: false,
      message:
        "This password reset link is invalid, expired or has already been used. Ask a super admin for a fresh link.",
    };
  }

  try {
    const now = new Date();
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashAuthToken(input.token) },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });

    if (
      !record ||
      record.usedAt !== null ||
      record.expiresAt.getTime() <= now.getTime()
    ) {
      return {
        ok: false,
        message:
          "This password reset link is invalid, expired or has already been used. Ask a super admin for a fresh link.",
      };
    }

    const passwordHash = await hashPassword(input.password);

    const updated = await prisma.$transaction(async (tx) => {
      const claimed = await tx.passwordResetToken.updateMany({
        where: {
          id: record.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });
      if (claimed.count === 0) {
        return false;
      }

      await tx.user.update({
        where: { id: record.userId },
        data: {
          passwordHash,
          // Invalidate any existing sessions after a password reset.
          sessionVersion: { increment: 1 },
        },
      });
      await tx.passwordResetRequest.updateMany({
        where: { userId: record.userId, status: "pending" },
        data: { status: "handled", handledAt: now },
      });
      return true;
    });

    if (!updated) {
      return {
        ok: false,
        message:
          "This password reset link has already been used. Ask a super admin for a fresh link.",
      };
    }

    return {
      ok: true,
      message: "Password updated. Sign in with your new password.",
    };
  } catch (error) {
    console.error("Failed to reset password:", error);
    return {
      ok: false,
      message:
        "Something went wrong while resetting your password. Please try again.",
    };
  }
}

/**
 * Signed-in password change for active accounts. Accounts without a password
 * (Google-only) can set one without entering a current password. Every change
 * invalidates existing reset tokens/requests and bumps `sessionVersion` so all
 * sessions, including the current one, must sign in again.
 */
export async function changeAccountPassword(input: {
  userId: string;
  currentPassword: string;
  newPassword: string;
}): Promise<AuthActionResult> {
  if (!input.userId) {
    return { ok: false, message: "The user reference is missing." };
  }

  const passwordCheck = validatePassword(input.newPassword);
  if (!passwordCheck.ok) {
    return {
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { password: passwordCheck.message },
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: input.userId },
      select: { id: true, passwordHash: true, status: true },
    });
    if (!user) {
      return { ok: false, message: "This account no longer exists." };
    }
    if (user.status !== "active") {
      return {
        ok: false,
        message: "Only active accounts can change their password.",
      };
    }

    if (user.passwordHash) {
      if (!input.currentPassword) {
        return {
          ok: false,
          message: "Please check the highlighted fields and try again.",
          fieldErrors: { currentPassword: "Enter your current password." },
        };
      }
      const valid = await verifyPassword(
        input.currentPassword,
        user.passwordHash,
      );
      if (!valid) {
        return {
          ok: false,
          message: "Please check the highlighted fields and try again.",
          fieldErrors: {
            currentPassword: "Your current password is incorrect.",
          },
        };
      }
      if (input.currentPassword === input.newPassword) {
        return {
          ok: false,
          message: "Please check the highlighted fields and try again.",
          fieldErrors: {
            password: "Choose a password that is different from your current one.",
          },
        };
      }
    }

    const passwordHash = await hashPassword(input.newPassword);
    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.user.updateMany({
        where: { id: user.id, status: "active" },
        data: {
          passwordHash,
          sessionVersion: { increment: 1 },
        },
      });
      if (result.count === 0) {
        return false;
      }

      await tx.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: now },
      });
      await tx.passwordResetRequest.updateMany({
        where: { userId: user.id, status: "pending" },
        data: { status: "handled", handledAt: now },
      });
      return true;
    });

    if (!updated) {
      return { ok: false, message: "This account is no longer active." };
    }

    return {
      ok: true,
      message: "Password updated. Sign in again with your new password.",
    };
  } catch (error) {
    console.error("Failed to change password:", error);
    return {
      ok: false,
      message:
        "Something went wrong while changing your password. Please try again.",
    };
  }
}
