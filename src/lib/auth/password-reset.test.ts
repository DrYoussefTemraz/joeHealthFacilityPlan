import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  token: {
    updateMany: vi.fn(),
    create: vi.fn(),
    findUnique: vi.fn(),
  },
  request: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
  },
  transaction: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    user: mocks.user,
    passwordResetToken: mocks.token,
    passwordResetRequest: mocks.request,
    $transaction: mocks.transaction,
  },
}));

import {
  changeAccountPassword,
  createPasswordResetLinkForRequest,
  createPasswordResetLinkForUser,
  dismissPasswordResetRequest,
  getPasswordResetPreview,
  listPendingPasswordResetRequests,
  PASSWORD_RESET_REQUEST_MESSAGE,
  PASSWORD_RESET_TTL_HOURS,
  requestPasswordReset,
  resetPasswordWithToken,
} from "@/lib/auth/password-reset";
import { hashPassword } from "@/lib/auth/passwords";
import { hashAuthToken } from "@/lib/auth/tokens";

beforeEach(() => {
  for (const group of [mocks.user, mocks.token, mocks.request]) {
    for (const fn of Object.values(group)) {
      fn.mockReset();
    }
  }
  mocks.transaction.mockReset();
  mocks.transaction.mockImplementation(async (arg: unknown) => {
    if (typeof arg === "function") {
      return (arg as (tx: unknown) => unknown)({
        passwordResetToken: mocks.token,
        passwordResetRequest: mocks.request,
        user: mocks.user,
      });
    }
    return Promise.all(arg as unknown[]);
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("createPasswordResetLinkForUser", () => {
  it("validates the user reference, existence and email", async () => {
    expect(await createPasswordResetLinkForUser("")).toEqual({
      ok: false,
      message: "The user reference is missing.",
    });

    mocks.user.findUnique.mockResolvedValue(null);
    expect(await createPasswordResetLinkForUser("user-1")).toEqual({
      ok: false,
      message: "This user no longer exists.",
    });

    mocks.user.findUnique.mockResolvedValue({ id: "user-1", email: "broken" });
    expect(await createPasswordResetLinkForUser("user-1")).toEqual({
      ok: false,
      message: "This account has no valid email address to reset.",
    });
  });

  it("issues a one-time token, stores only its hash and resolves pending requests", async () => {
    mocks.user.findUnique.mockResolvedValue({
      id: "user-1",
      email: "Person@Example.com",
    });
    mocks.token.updateMany.mockResolvedValue({ count: 2 });
    mocks.token.create.mockResolvedValue({});
    mocks.request.updateMany.mockResolvedValue({ count: 1 });

    const result = await createPasswordResetLinkForUser("user-1");

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.token?.length).toBeGreaterThan(20);
    expect(mocks.token.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1", usedAt: null },
      data: { usedAt: expect.any(Date) },
    });
    expect(mocks.token.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        tokenHash: hashAuthToken(result.token!),
        expiresAt: expect.any(Date),
      },
    });
    expect(mocks.request.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1", status: "pending" },
      data: { status: "handled", handledAt: expect.any(Date) },
    });
    const expiresAt = mocks.token.create.mock.calls[0][0].data.expiresAt as Date;
    const deltaHours = (expiresAt.getTime() - Date.now()) / (60 * 60 * 1000);
    expect(deltaHours).toBeGreaterThan(PASSWORD_RESET_TTL_HOURS - 0.1);
    expect(deltaHours).toBeLessThanOrEqual(PASSWORD_RESET_TTL_HOURS + 0.1);
    expect(result.message).toContain("person@example.com");
  });

  it("returns a generic error when the database throws", async () => {
    mocks.user.findUnique.mockRejectedValue(new Error("db down"));
    expect(await createPasswordResetLinkForUser("user-1")).toEqual({
      ok: false,
      message:
        "Something went wrong while creating the reset link. Please try again.",
    });
  });
});

describe("requestPasswordReset", () => {
  it("validates the email format", async () => {
    expect(await requestPasswordReset("")).toEqual({
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { email: "Enter your email address." },
    });
    expect(await requestPasswordReset("not-an-email")).toEqual({
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { email: "Enter a valid email address." },
    });
    expect(mocks.user.findUnique).not.toHaveBeenCalled();
  });

  it("returns the same generic success for unknown, pending and suspended accounts", async () => {
    mocks.user.findUnique.mockResolvedValue(null);
    expect(await requestPasswordReset("nobody@example.com")).toEqual({
      ok: true,
      message: PASSWORD_RESET_REQUEST_MESSAGE,
    });

    for (const status of ["pending", "suspended"]) {
      mocks.user.findUnique.mockResolvedValue({
        id: "user-1",
        email: "person@example.com",
        status,
      });
      expect(await requestPasswordReset("person@example.com")).toEqual({
        ok: true,
        message: PASSWORD_RESET_REQUEST_MESSAGE,
      });
    }
    expect(mocks.request.create).not.toHaveBeenCalled();
  });

  it("creates one pending request for an active account of any role", async () => {
    mocks.user.findUnique.mockResolvedValue({
      id: "user-1",
      email: "Person@Example.com",
      status: "active",
    });
    mocks.request.findFirst.mockResolvedValue(null);
    mocks.request.create.mockResolvedValue({});

    expect(await requestPasswordReset(" Person@Example.com ")).toEqual({
      ok: true,
      message: PASSWORD_RESET_REQUEST_MESSAGE,
    });
    expect(mocks.user.findUnique).toHaveBeenCalledWith({
      where: { email: "person@example.com" },
      select: { id: true, email: true, status: true },
    });
    expect(mocks.request.findFirst).toHaveBeenCalledWith({
      where: {
        userId: "user-1",
        OR: [
          { status: "pending" },
          { createdAt: { gt: expect.any(Date) } },
        ],
      },
      select: { id: true },
    });
    expect(mocks.request.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        email: "person@example.com",
        status: "pending",
      },
    });
  });

  it("throttles repeat requests when one is pending or within the cooldown", async () => {
    mocks.user.findUnique.mockResolvedValue({
      id: "user-1",
      email: "person@example.com",
      status: "active",
    });
    mocks.request.findFirst.mockResolvedValue({ id: "request-1" });

    expect(await requestPasswordReset("person@example.com")).toEqual({
      ok: true,
      message: PASSWORD_RESET_REQUEST_MESSAGE,
    });
    expect(mocks.request.create).not.toHaveBeenCalled();
  });

  it("returns a retryable error when the database throws", async () => {
    mocks.user.findUnique.mockRejectedValue(new Error("db down"));
    expect(await requestPasswordReset("person@example.com")).toEqual({
      ok: false,
      message:
        "Something went wrong while submitting your request. Please try again.",
    });
  });
});

describe("listPendingPasswordResetRequests", () => {
  it("maps pending requests with current account status and role", async () => {
    const createdAt = new Date("2026-12-27T10:00:00.000Z");
    mocks.request.findMany.mockResolvedValue([
      {
        id: "request-1",
        email: "active@example.com",
        createdAt,
        user: { role: "admin", status: "active" },
      },
      {
        id: "request-2",
        email: "suspended@example.com",
        createdAt,
        user: { role: "planner", status: "suspended" },
      },
      {
        id: "request-3",
        email: "deleted@example.com",
        createdAt,
        user: { role: "unknown", status: "unexpected" },
      },
      {
        id: "request-4",
        email: "missing@example.com",
        createdAt,
        user: null,
      },
    ]);

    expect(await listPendingPasswordResetRequests()).toEqual([
      {
        id: "request-1",
        email: "active@example.com",
        status: "pending",
        createdAt: createdAt.toISOString(),
        accountStatus: "active",
        role: "admin",
      },
      {
        id: "request-2",
        email: "suspended@example.com",
        status: "pending",
        createdAt: createdAt.toISOString(),
        accountStatus: "suspended",
        role: "planner",
      },
      {
        id: "request-3",
        email: "deleted@example.com",
        status: "pending",
        createdAt: createdAt.toISOString(),
        accountStatus: "pending",
        role: null,
      },
      {
        id: "request-4",
        email: "missing@example.com",
        status: "pending",
        createdAt: createdAt.toISOString(),
        accountStatus: "missing",
        role: null,
      },
    ]);
    expect(mocks.request.findMany).toHaveBeenCalledWith({
      where: { status: "pending" },
      orderBy: { createdAt: "asc" },
      take: 50,
      include: { user: { select: { role: true, status: true } } },
    });
  });
});

describe("createPasswordResetLinkForRequest", () => {
  it("validates the request and requires an active account", async () => {
    expect(await createPasswordResetLinkForRequest("", "admin-1")).toEqual({
      ok: false,
      message: "The reset request reference is missing.",
    });

    mocks.request.findUnique.mockResolvedValue(null);
    expect(
      await createPasswordResetLinkForRequest("request-1", "admin-1"),
    ).toEqual({
      ok: false,
      message: "This reset request no longer exists.",
    });

    mocks.request.findUnique.mockResolvedValue({
      id: "request-1",
      email: "person@example.com",
      status: "handled",
      user: { id: "user-1", email: "person@example.com", status: "active" },
    });
    expect(
      await createPasswordResetLinkForRequest("request-1", "admin-1"),
    ).toEqual({
      ok: false,
      message: "This reset request has already been handled.",
    });

    mocks.request.findUnique.mockResolvedValue({
      id: "request-1",
      email: "person@example.com",
      status: "pending",
      user: { id: "user-1", email: "person@example.com", status: "suspended" },
    });
    expect(
      await createPasswordResetLinkForRequest("request-1", "admin-1"),
    ).toEqual({
      ok: false,
      message:
        "This account is no longer active, so a reset link cannot be issued.",
    });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("claims the request and issues a one-time tile in one transaction", async () => {
    mocks.request.findUnique.mockResolvedValue({
      id: "request-1",
      email: "old@example.com",
      status: "pending",
      user: { id: "user-1", email: "Person@Example.com", status: "active" },
    });
    mocks.request.updateMany.mockResolvedValue({ count: 1 });
    mocks.token.updateMany.mockResolvedValue({ count: 1 });
    mocks.token.create.mockResolvedValue({});

    const result = await createPasswordResetLinkForRequest(
      "request-1",
      "admin-1",
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.token?.length).toBeGreaterThan(20);
    expect(result.message).toContain("person@example.com");
    expect(mocks.request.updateMany).toHaveBeenCalledWith({
      where: { id: "request-1", status: "pending" },
      data: {
        status: "handled",
        handledAt: expect.any(Date),
        handledById: "admin-1",
      },
    });
    expect(mocks.token.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1", usedAt: null },
      data: { usedAt: expect.any(Date) },
    });
    expect(mocks.token.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        tokenHash: hashAuthToken(result.token!),
        expiresAt: expect.any(Date),
      },
    });
  });

  it("rejects races and database failures", async () => {
    mocks.request.findUnique.mockResolvedValue({
      id: "request-1",
      email: "person@example.com",
      status: "pending",
      user: { id: "user-1", email: "person@example.com", status: "active" },
    });
    mocks.request.updateMany.mockResolvedValueOnce({ count: 0 });
    expect(
      await createPasswordResetLinkForRequest("request-1", "admin-1"),
    ).toEqual({
      ok: false,
      message: "This reset request has already been handled.",
    });

    mocks.request.findUnique.mockRejectedValueOnce(new Error("db down"));
    expect(
      await createPasswordResetLinkForRequest("request-1", "admin-1"),
    ).toEqual({
      ok: false,
      message:
        "Something went wrong while creating the reset link. Please try again.",
    });
  });

  it("handles invalid or missing user email", async () => {
    mocks.request.findUnique.mockResolvedValue({
      id: "request-1",
      email: "broken",
      status: "pending",
      user: { id: "user-1", email: "broken", status: "active" },
    });
    expect(
      await createPasswordResetLinkForRequest("request-1", "admin-1"),
    ).toEqual({
      ok: false,
      message: "This account has no valid email address to reset.",
    });
  });
});

describe("dismissPasswordResetRequest", () => {
  it("dismisses pending requests and rejects stale or missing ones", async () => {
    expect(await dismissPasswordResetRequest("", "admin-1")).toEqual({
      ok: false,
      message: "The reset request reference is missing.",
    });

    mocks.request.updateMany.mockResolvedValueOnce({ count: 1 });
    expect(
      await dismissPasswordResetRequest("request-1", "admin-1"),
    ).toEqual({ ok: true, message: "Password reset request dismissed." });
    expect(mocks.request.updateMany).toHaveBeenCalledWith({
      where: { id: "request-1", status: "pending" },
      data: {
        status: "dismissed",
        handledAt: expect.any(Date),
        handledById: "admin-1",
      },
    });

    mocks.request.updateMany.mockResolvedValueOnce({ count: 0 });
    expect(
      await dismissPasswordResetRequest("request-1", "admin-1"),
    ).toEqual({
      ok: false,
      message: "That reset request is no longer pending.",
    });

    mocks.request.updateMany.mockRejectedValueOnce(new Error("db down"));
    expect(
      await dismissPasswordResetRequest("request-1", "admin-1"),
    ).toEqual({
      ok: false,
      message: "Something went wrong while dismissing the request.",
    });
  });
});

describe("getPasswordResetPreview", () => {
  it("returns null for short tokens and maps statuses", async () => {
    expect(await getPasswordResetPreview("short")).toBeNull();
    expect(mocks.token.findUnique).not.toHaveBeenCalled();

    const token = "reset-token-with-enough-length-1234";
    mocks.token.findUnique.mockResolvedValue(null);
    expect(await getPasswordResetPreview(token)).toBeNull();

    const expiresAt = new Date("2027-01-02T00:00:00.000Z");
    mocks.token.findUnique.mockResolvedValue({
      id: "reset-1",
      expiresAt,
      usedAt: null,
      user: { email: "person@example.com" },
    });
    expect(await getPasswordResetPreview(token)).toEqual({
      id: "reset-1",
      email: "person@example.com",
      status: expect.stringMatching(/pending|expired/),
      expiresAt: expiresAt.toISOString(),
    });

    mocks.token.findUnique.mockResolvedValue({
      id: "reset-1",
      expiresAt,
      usedAt: new Date(),
      user: { email: "person@example.com" },
    });
    expect((await getPasswordResetPreview(token))?.status).toBe("used");
  });
});

describe("resetPasswordWithToken", () => {
  const token = "reset-token-with-enough-length-1234";
  const future = new Date(Date.now() + 60 * 60 * 1000);

  it("rejects weak passwords and unknown/used/expired tokens", async () => {
    expect(
      await resetPasswordWithToken({ token, password: "weak" }),
    ).toEqual({
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: {
        password: "Use at least 12 characters for your password.",
      },
    });

    expect(
      await resetPasswordWithToken({ token: "short", password: "correct-horse-1" }),
    ).toMatchObject({ ok: false, message: expect.stringContaining("invalid") });

    mocks.token.findUnique.mockResolvedValue(null);
    expect(
      await resetPasswordWithToken({ token, password: "correct-horse-1" }),
    ).toMatchObject({ ok: false, message: expect.stringContaining("invalid") });

    mocks.token.findUnique.mockResolvedValue({
      id: "reset-1",
      userId: "user-1",
      expiresAt: future,
      usedAt: new Date(),
    });
    expect(
      await resetPasswordWithToken({ token, password: "correct-horse-1" }),
    ).toMatchObject({ ok: false, message: expect.stringContaining("invalid") });

    mocks.token.findUnique.mockResolvedValue({
      id: "reset-1",
      userId: "user-1",
      expiresAt: new Date(Date.now() - 1000),
      usedAt: null,
    });
    expect(
      await resetPasswordWithToken({ token, password: "correct-horse-1" }),
    ).toMatchObject({ ok: false, message: expect.stringContaining("invalid") });
    expect(mocks.user.update).not.toHaveBeenCalled();
  });

  it("updates the password, resolves requests, invalidates sessions once and rejects races", async () => {
    mocks.token.findUnique.mockResolvedValue({
      id: "reset-1",
      userId: "user-1",
      expiresAt: future,
      usedAt: null,
    });
    mocks.token.updateMany.mockResolvedValueOnce({ count: 1 });
    mocks.user.update.mockResolvedValue({});
    mocks.request.updateMany.mockResolvedValue({ count: 1 });

    const result = await resetPasswordWithToken({
      token,
      password: "correct-horse-1",
    });
    expect(result).toEqual({
      ok: true,
      message: "Password updated. Sign in with your new password.",
    });
    expect(mocks.token.updateMany).toHaveBeenCalledWith({
      where: {
        id: "reset-1",
        usedAt: null,
        expiresAt: { gt: expect.any(Date) },
      },
      data: { usedAt: expect.any(Date) },
    });
    expect(mocks.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: {
        passwordHash: expect.any(String),
        sessionVersion: { increment: 1 },
      },
    });
    expect(mocks.request.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1", status: "pending" },
      data: { status: "handled", handledAt: expect.any(Date) },
    });

    mocks.token.updateMany.mockResolvedValueOnce({ count: 0 });
    expect(
      await resetPasswordWithToken({ token, password: "correct-horse-1" }),
    ).toEqual({
      ok: false,
      message:
        "This password reset link has already been used. Ask a super admin for a fresh link.",
    });
  });

  it("returns a generic error when the database throws", async () => {
    mocks.token.findUnique.mockRejectedValue(new Error("db down"));
    expect(
      await resetPasswordWithToken({ token, password: "correct-horse-1" }),
    ).toEqual({
      ok: false,
      message:
        "Something went wrong while resetting your password. Please try again.",
    });
  });
});

describe("changeAccountPassword", () => {
  it("validates the reference, policy and active account", async () => {
    expect(
      await changeAccountPassword({
        userId: "",
        currentPassword: "",
        newPassword: "correct-horse-1",
      }),
    ).toEqual({ ok: false, message: "The user reference is missing." });

    expect(
      await changeAccountPassword({
        userId: "user-1",
        currentPassword: "",
        newPassword: "weak",
      }),
    ).toEqual({
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: {
        password: "Use at least 12 characters for your password.",
      },
    });

    mocks.user.findUnique.mockResolvedValue(null);
    expect(
      await changeAccountPassword({
        userId: "user-1",
        currentPassword: "",
        newPassword: "correct-horse-1",
      }),
    ).toEqual({ ok: false, message: "This account no longer exists." });

    mocks.user.findUnique.mockResolvedValue({
      id: "user-1",
      passwordHash: null,
      status: "suspended",
    });
    expect(
      await changeAccountPassword({
        userId: "user-1",
        currentPassword: "",
        newPassword: "correct-horse-1",
      }),
    ).toEqual({
      ok: false,
      message: "Only active accounts can change their password.",
    });
  });

  it("requires and verifies the current password, and rejects reuse", async () => {
    const passwordHash = await hashPassword("correct-horse-1");
    mocks.user.findUnique.mockResolvedValue({
      id: "user-1",
      passwordHash,
      status: "active",
    });

    expect(
      await changeAccountPassword({
        userId: "user-1",
        currentPassword: "",
        newPassword: "new-correct-horse-2",
      }),
    ).toEqual({
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { currentPassword: "Enter your current password." },
    });

    expect(
      await changeAccountPassword({
        userId: "user-1",
        currentPassword: "wrong-horse-1",
        newPassword: "new-correct-horse-2",
      }),
    ).toEqual({
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { currentPassword: "Your current password is incorrect." },
    });

    expect(
      await changeAccountPassword({
        userId: "user-1",
        currentPassword: "correct-horse-1",
        newPassword: "correct-horse-1",
      }),
    ).toEqual({
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: {
        password: "Choose a password that is different from your current one.",
      },
    });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("updates the hash, bumps sessionVersion and resolves tokens/requests", async () => {
    const passwordHash = await hashPassword("correct-horse-1");
    mocks.user.findUnique.mockResolvedValue({
      id: "user-1",
      passwordHash,
      status: "active",
    });
    mocks.user.updateMany.mockResolvedValue({ count: 1 });
    mocks.token.updateMany.mockResolvedValue({ count: 1 });
    mocks.request.updateMany.mockResolvedValue({ count: 1 });

    const result = await changeAccountPassword({
      userId: "user-1",
      currentPassword: "correct-horse-1",
      newPassword: "new-correct-horse-2",
    });

    expect(result).toEqual({
      ok: true,
      message: "Password updated. Sign in again with your new password.",
    });
    expect(mocks.user.updateMany).toHaveBeenCalledWith({
      where: { id: "user-1", status: "active" },
      data: {
        passwordHash: expect.any(String),
        sessionVersion: { increment: 1 },
      },
    });
    expect(mocks.token.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1", usedAt: null },
      data: { usedAt: expect.any(Date) },
    });
    expect(mocks.request.updateMany).toHaveBeenCalledWith({
      where: { userId: "user-1", status: "pending" },
      data: { status: "handled", handledAt: expect.any(Date) },
    });
  });

  it("lets Google-only accounts set a password without a current one", async () => {
    mocks.user.findUnique.mockResolvedValue({
      id: "user-1",
      passwordHash: null,
      status: "active",
    });
    mocks.user.updateMany.mockResolvedValue({ count: 1 });
    mocks.token.updateMany.mockResolvedValue({ count: 0 });
    mocks.request.updateMany.mockResolvedValue({ count: 0 });

    expect(
      await changeAccountPassword({
        userId: "user-1",
        currentPassword: "",
        newPassword: "first-password-1",
      }),
    ).toEqual({
      ok: true,
      message: "Password updated. Sign in again with your new password.",
    });
  });

  it("rejects a race that deactivates the account and database failures", async () => {
    mocks.user.findUnique.mockResolvedValue({
      id: "user-1",
      passwordHash: null,
      status: "active",
    });
    mocks.user.updateMany.mockResolvedValueOnce({ count: 0 });
    expect(
      await changeAccountPassword({
        userId: "user-1",
        currentPassword: "",
        newPassword: "first-password-1",
      }),
    ).toEqual({ ok: false, message: "This account is no longer active." });

    mocks.user.findUnique.mockRejectedValueOnce(new Error("db down"));
    expect(
      await changeAccountPassword({
        userId: "user-1",
        currentPassword: "",
        newPassword: "first-password-1",
      }),
    ).toEqual({
      ok: false,
      message:
        "Something went wrong while changing your password. Please try again.",
    });
  });
});
