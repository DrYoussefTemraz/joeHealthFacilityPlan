import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    count: vi.fn(),
  },
  invitation: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  access: {
    deleteMany: vi.fn(),
    createMany: vi.fn(),
  },
  transaction: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    user: mocks.user,
    invitation: mocks.invitation,
    plannerVerticalAccess: mocks.access,
    $transaction: mocks.transaction,
  },
}));

import {
  acceptInvitationWithPassword,
  applyPendingInvitationToUser,
  createInvitationRecord,
  getInvitationPreview,
  registerPendingPlanner,
  revokeInvitationRecord,
  revokeUserSessionsRecord,
  updateUserAccessRecord,
} from "@/lib/auth/invitations";
import { hashAuthToken } from "@/lib/auth/tokens";

const tx = {
  user: mocks.user,
  invitation: mocks.invitation,
  plannerVerticalAccess: mocks.access,
};

beforeEach(() => {
  for (const group of [
    mocks.user,
    mocks.invitation,
    mocks.access,
  ]) {
    for (const fn of Object.values(group)) {
      fn.mockReset();
    }
  }
  mocks.transaction.mockReset();
  mocks.transaction.mockImplementation(async (arg: unknown) => {
    if (typeof arg === "function") {
      return (arg as (client: typeof tx) => unknown)(tx);
    }
    return Promise.all(arg as unknown[]);
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("registerPendingPlanner", () => {
  it("validates fields and duplicate or invited emails", async () => {
    expect(
      await registerPendingPlanner({ name: "", email: "bad", password: "short" }),
    ).toEqual({
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: {
        name: "Enter your full name.",
        email: "Enter a valid email address.",
        password: "Use at least 12 characters for your password.",
      },
    });
    expect(mocks.user.findUnique).not.toHaveBeenCalled();

    mocks.user.findUnique.mockResolvedValue({ id: "user-1" });
    expect(
      await registerPendingPlanner({
        name: "Person",
        email: "Person@Example.com",
        password: "correct-horse-1",
      }),
    ).toMatchObject({
      ok: false,
      message: expect.stringContaining("already exists"),
    });
    expect(mocks.user.findUnique).toHaveBeenCalledWith({
      where: { email: "person@example.com" },
    });

    mocks.user.findUnique.mockResolvedValue(null);
    mocks.invitation.findFirst.mockResolvedValue({ id: "invite-1" });
    expect(
      await registerPendingPlanner({
        name: "Person",
        email: "person@example.com",
        password: "correct-horse-1",
      }),
    ).toMatchObject({
      ok: false,
      message: expect.stringContaining("invitation waiting"),
    });
  });

  it("creates a pending planner with no vertical access", async () => {
    mocks.user.findUnique.mockResolvedValue(null);
    mocks.invitation.findFirst.mockResolvedValue(null);
    mocks.user.create.mockResolvedValue({});

    const result = await registerPendingPlanner({
      name: "  Person  ",
      email: "Person@Example.com",
      password: "correct-horse-1",
    });

    expect(result).toMatchObject({ ok: true });
    expect(mocks.user.create).toHaveBeenCalledWith({
      data: {
        name: "Person",
        email: "person@example.com",
        passwordHash: expect.any(String),
        role: "planner",
        status: "pending",
      },
    });
  });
});

describe("invitation lifecycle", () => {
  it("validates invitations and requires verticals for planners", async () => {
    expect(
      await createInvitationRecord({
        email: "bad",
        role: "owner",
        verticals: [],
        invitedById: "admin-1",
      }),
    ).toEqual({
      ok: false,
      message: "Please check the invitation fields and try again.",
      fieldErrors: {
        email: "Enter a valid email address.",
        role: "Choose planner, reviewer or admin.",
      },
    });

    expect(
      await createInvitationRecord({
        email: "person@example.com",
        role: "planner",
        verticals: ["unknown"],
        invitedById: "admin-1",
      }),
    ).toMatchObject({
      ok: false,
      fieldErrors: {
        verticals: "Choose at least one planner vertical.",
      },
    });
  });

  it("revokes earlier pending invitations and stores only the token hash", async () => {
    mocks.invitation.updateMany.mockResolvedValue({ count: 1 });
    mocks.invitation.create.mockResolvedValue({});

    const result = await createInvitationRecord({
      email: "Person@Example.com",
      role: "planner",
      verticals: ["healthcare", "unknown"],
      invitedById: "admin-1",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.token?.length).toBeGreaterThan(20);
    expect(mocks.invitation.updateMany).toHaveBeenCalledWith({
      where: { email: "person@example.com", status: "pending" },
      data: { status: "revoked" },
    });
    expect(mocks.invitation.create).toHaveBeenCalledWith({
      data: {
        email: "person@example.com",
        role: "planner",
        verticals: ["healthcare"],
        status: "pending",
        tokenHash: hashAuthToken(result.token!),
        invitedById: "admin-1",
        expiresAt: expect.any(Date),
      },
    });
  });

  it("ignores verticals for reviewer/admin invitations", async () => {
    mocks.invitation.updateMany.mockResolvedValue({ count: 0 });
    mocks.invitation.create.mockResolvedValue({});

    await createInvitationRecord({
      email: "reviewer@example.com",
      role: "reviewer",
      verticals: ["healthcare"],
      invitedById: "admin-1",
    });

    expect(mocks.invitation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ role: "reviewer", verticals: [] }),
    });
  });

  it("reviews invitations with derived expiry status", async () => {
    mocks.invitation.findUnique.mockResolvedValue(null);
    expect(await getInvitationPreview("short")).toBeNull();

    const expired = {
      id: "invite-1",
      email: "person@example.com",
      role: "planner",
      verticals: ["healthcare"],
      status: "pending",
      expiresAt: new Date(Date.now() - 1000),
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    };
    mocks.invitation.findUnique.mockResolvedValue(expired);
    expect(
      await getInvitationPreview("invitation-token-that-is-long-enough"),
    ).toMatchObject({ status: "expired", verticals: ["healthcare"] });

    mocks.invitation.findUnique.mockResolvedValue({
      ...expired,
      status: "accepted",
    });
    expect(
      await getInvitationPreview("invitation-token-that-is-long-enough"),
    ).toMatchObject({ status: "accepted" });
  });

  it("applies a pending invitation to an existing eligible account", async () => {
    expect(await applyPendingInvitationToUser("user-1", "")).toBeNull();

    mocks.invitation.findFirst.mockResolvedValue(null);
    expect(await applyPendingInvitationToUser("user-1", "person@example.com")).toBeNull();

    const invite = {
      id: "invite-1",
      email: "person@example.com",
      role: "planner",
      verticals: ["healthcare", "hospitality"],
      status: "pending",
      invitedById: "admin-1",
      expiresAt: new Date(Date.now() + 1000),
    };
    mocks.invitation.findFirst.mockResolvedValue(invite);
    mocks.user.findUnique.mockResolvedValue({
      role: "planner",
      status: "pending",
    });
    mocks.invitation.updateMany.mockResolvedValue({ count: 1 });
    mocks.user.update.mockResolvedValue({});
    mocks.access.deleteMany.mockResolvedValue({ count: 0 });
    mocks.access.createMany.mockResolvedValue({ count: 2 });

    expect(
      await applyPendingInvitationToUser("user-1", "Person@Example.com"),
    ).toEqual({
      role: "planner",
      verticals: ["healthcare", "hospitality"],
    });
    expect(mocks.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: {
        role: "planner",
        status: "active",
        email: "person@example.com",
        emailVerified: expect.any(Date),
      },
    });
    expect(mocks.access.createMany).toHaveBeenCalledWith({
      data: [
        {
          userId: "user-1",
          vertical: "healthcare",
          grantedById: "admin-1",
        },
        {
          userId: "user-1",
          vertical: "hospitality",
          grantedById: "admin-1",
        },
      ],
      skipDuplicates: true,
    });

    mocks.user.findUnique.mockResolvedValue({
      role: "super_admin",
      status: "active",
    });
    expect(await applyPendingInvitationToUser("user-1", "person@example.com")).toBeNull();
  });

  it("accepts invitations for new or pending accounts and rejects active ones", async () => {
    expect(
      await acceptInvitationWithPassword({
        token: "short",
        name: "Person",
        password: "correct-horse-1",
      }),
    ).toMatchObject({ ok: false, message: expect.stringContaining("invalid") });

    const invite = {
      id: "invite-1",
      email: "person@example.com",
      role: "planner",
      verticals: ["healthcare"],
      status: "pending",
      invitedById: "admin-1",
      expiresAt: new Date(Date.now() + 1000),
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    };
    mocks.invitation.findUnique.mockResolvedValue(invite);
    mocks.user.findUnique.mockResolvedValue({
      id: "user-1",
      status: "active",
    });
    expect(
      await acceptInvitationWithPassword({
        token: "invitation-token-that-is-long-enough",
        name: "Person",
        password: "correct-horse-1",
      }),
    ).toMatchObject({ ok: false, message: expect.stringContaining("already exists") });

    mocks.user.findUnique.mockResolvedValue(null);
    mocks.invitation.updateMany.mockResolvedValue({ count: 1 });
    mocks.user.create.mockResolvedValue({ id: "user-new" });
    mocks.invitation.update.mockResolvedValue({});
    mocks.access.deleteMany.mockResolvedValue({ count: 0 });
    mocks.access.createMany.mockResolvedValue({ count: 1 });

    expect(
      await acceptInvitationWithPassword({
        token: "invitation-token-that-is-long-enough",
        name: "Person",
        password: "correct-horse-1",
      }),
    ).toEqual({
      ok: true,
      message: "Invitation accepted. Sign in with your new password.",
    });
    expect(mocks.user.create).toHaveBeenCalledWith({
      data: {
        name: "Person",
        email: "person@example.com",
        passwordHash: expect.any(String),
        role: "planner",
        status: "active",
        emailVerified: expect.any(Date),
      },
    });

    mocks.invitation.updateMany.mockResolvedValue({ count: 0 });
    expect(
      await acceptInvitationWithPassword({
        token: "invitation-token-that-is-long-enough",
        name: "Person",
        password: "correct-horse-1",
      }),
    ).toMatchObject({ ok: false, message: expect.stringContaining("already been used") });
  });

  it("revokes pending invitations and reports stale ones", async () => {
    mocks.invitation.updateMany.mockResolvedValueOnce({ count: 1 });
    expect(await revokeInvitationRecord("invite-1")).toEqual({
      ok: true,
      message: "Invitation revoked.",
    });
    mocks.invitation.updateMany.mockResolvedValueOnce({ count: 0 });
    expect(await revokeInvitationRecord("invite-1")).toMatchObject({ ok: false });
  });
});

describe("super-admin user access updates", () => {
  it("rejects invalid roles/statuses and protects the acting super admin", async () => {
    expect(
      await updateUserAccessRecord({
        userId: "user-1",
        actorId: "admin-1",
        role: "owner",
        status: "active",
        verticals: [],
      }),
    ).toEqual({ ok: false, message: "Choose a valid role and status." });

    mocks.user.findUnique.mockResolvedValueOnce(null);
    expect(
      await updateUserAccessRecord({
        userId: "missing",
        actorId: "admin-1",
        role: "planner",
        status: "active",
        verticals: [],
      }),
    ).toEqual({ ok: false, message: "This user no longer exists." });

    mocks.user.findUnique.mockResolvedValue({
      id: "admin-1",
      role: "super_admin",
      status: "active",
    });
    expect(
      await updateUserAccessRecord({
        userId: "admin-1",
        actorId: "admin-1",
        role: "admin",
        status: "active",
        verticals: [],
      }),
    ).toEqual({
      ok: false,
      message: "You cannot remove your own super-admin access.",
    });
  });

  it("keeps at least one active super admin", async () => {
    mocks.user.findUnique.mockResolvedValue({
      id: "other-admin",
      role: "super_admin",
      status: "active",
    });
    mocks.user.count.mockResolvedValue(0);
    expect(
      await updateUserAccessRecord({
        userId: "other-admin",
        actorId: "admin-1",
        role: "admin",
        status: "active",
        verticals: [],
      }),
    ).toEqual({ ok: false, message: "Keep at least one active super admin." });
    expect(mocks.user.update).not.toHaveBeenCalled();
  });

  it("updates grants, clears nongranted verticals and bumps sessions on role/status changes", async () => {
    mocks.user.findUnique.mockResolvedValue({
      id: "user-1",
      role: "planner",
      status: "pending",
    });
    mocks.user.update.mockResolvedValue({});
    mocks.access.deleteMany.mockResolvedValue({ count: 0 });
    mocks.access.createMany.mockResolvedValue({ count: 1 });

    expect(
      await updateUserAccessRecord({
        userId: "user-1",
        actorId: "super-1",
        role: "planner",
        status: "active",
        verticals: ["healthcare", "unknown"],
      }),
    ).toEqual({ ok: true, message: "User access updated." });
    expect(mocks.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { role: "planner", status: "active" },
    });
    expect(mocks.access.createMany).toHaveBeenCalledWith({
      data: [
        {
          userId: "user-1",
          vertical: "healthcare",
          grantedById: "super-1",
        },
      ],
      skipDuplicates: true,
    });

    mocks.user.update.mockClear();
    mocks.access.createMany.mockClear();
    await updateUserAccessRecord({
      userId: "user-1",
      actorId: "super-1",
      role: "reviewer",
      status: "suspended",
      verticals: ["healthcare"],
    });
    expect(mocks.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: {
        role: "reviewer",
        status: "suspended",
        sessionVersion: { increment: 1 },
      },
    });
    expect(mocks.access.deleteMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
    });
    expect(mocks.access.createMany).not.toHaveBeenCalled();
  });

  it("revokes all sessions by incrementing the session version", async () => {
    expect(await revokeUserSessionsRecord("")).toEqual({
      ok: false,
      message: "The user reference is missing.",
    });

    mocks.user.updateMany.mockResolvedValue({ count: 0 });
    expect(await revokeUserSessionsRecord("missing")).toEqual({
      ok: false,
      message: "This user no longer exists.",
    });

    mocks.user.updateMany.mockResolvedValue({ count: 1 });
    expect(await revokeUserSessionsRecord("user-1")).toEqual({
      ok: true,
      message: "All sessions for this user were signed out.",
    });
    expect(mocks.user.updateMany).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { sessionVersion: { increment: 1 } },
    });
  });
});
