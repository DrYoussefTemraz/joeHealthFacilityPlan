import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  user: { findUnique: vi.fn() },
  rolePermission: { findMany: vi.fn() },
}));

vi.mock("@/auth", () => ({
  auth: mocks.auth,
}));
vi.mock("@/lib/db", () => ({
  prisma: {
    user: mocks.user,
    rolePermission: mocks.rolePermission,
  },
}));

import { buildViewer, getCurrentAccessContext, getViewer } from "@/lib/auth/viewer";

beforeEach(() => {
  mocks.auth.mockReset();
  mocks.user.findUnique.mockReset();
  mocks.rolePermission.findMany.mockReset();
  mocks.rolePermission.findMany.mockResolvedValue([]);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "user-1",
    email: "planner@example.com",
    name: "Planner",
    role: "planner",
    status: "active",
    passwordHash: "hash",
    sessionVersion: 1,
    verticalAccess: [{ vertical: "healthcare" }, { vertical: "healthcare" }],
    permissions: [],
    ...overrides,
  };
}

describe("buildViewer", () => {
  it("filters unknown verticals, de-duplicates and resolves default permissions", () => {
    const viewer = buildViewer(
      makeRow({
        verticalAccess: [
          { vertical: "healthcare" },
          { vertical: "martian" },
          { vertical: "healthcare" },
          { vertical: "hotels" },
        ],
      }),
    );
    expect(viewer.verticals).toEqual(["healthcare"]);
    expect(viewer.permissions).toContain("planner.healthcare.access");
    expect(viewer.permissions).not.toContain("planner.hospitality.access");
    expect(viewer.permissions).toContain("api.plans.pdf");
    expect(viewer.hasPassword).toBe(true);
    expect(viewer.overrides).toEqual([]);
  });

  it("falls back on missing email/password and invalid role/status", () => {
    const viewer = buildViewer(
      makeRow({
        email: null,
        passwordHash: null,
        role: "intern",
        status: "deleted",
      }),
      { fallbackEmail: "session@example.com" },
    );
    expect(viewer.email).toBe("session@example.com");
    expect(viewer.hasPassword).toBe(false);
    expect(viewer.role).toBe("planner");
    expect(viewer.status).toBe("pending");
    expect(viewer.permissions).toEqual(["account.read"]);

    expect(buildViewer(makeRow({ email: null })).email).toBe("");
  });

  it("normalizes stored overrides and applies role capabilities overrides", () => {
    const viewer = buildViewer(
      makeRow({
        permissions: [
          { permission: "planner.healthcare.step.rooms.edit", effect: "deny" },
          { permission: "admin.overview.read", effect: "allow" },
          { permission: "admin.users.read", effect: "allow" },
          { permission: "account.read", effect: "deny" },
        ],
      }),
      {
        roleCapabilities: {
          planner: ["planner.access", "planner.step.rooms"],
        },
      },
    );
    expect(viewer.overrides).toEqual([
      { permission: "planner.healthcare.step.rooms.edit", effect: "deny" },
      { permission: "admin.overview.read", effect: "allow" },
    ]);
    expect(viewer.permissions).toEqual(
      expect.arrayContaining([
        "planner.healthcare.access",
        "planner.healthcare.step.rooms",
        "admin.overview.read",
        "account.read",
      ]),
    );
    expect(viewer.permissions).not.toContain(
      "planner.healthcare.step.site",
    );
    expect(viewer.permissions).not.toContain("admin.users.read");
  });

  it("hard-gates pending accounts and grants super admins wildcard", () => {
    const pending = buildViewer(
      makeRow({
        status: "pending",
        verticalAccess: [{ vertical: "healthcare" }],
        permissions: [
          { permission: "planner.healthcare.access", effect: "allow" },
        ],
      }),
    );
    expect(pending.permissions).toEqual(["account.read"]);
    // Overrides are still hydrated for display, but cannot take effect.
    expect(pending.overrides).toEqual([
      { permission: "planner.healthcare.access", effect: "allow" },
    ]);

    const superAdmin = buildViewer(
      makeRow({ role: "super_admin", verticalAccess: [] }),
    );
    expect(superAdmin.permissions).toEqual(["*"]);
  });
});

describe("getViewer", () => {
  it("returns null when auth throws or there is no session user", async () => {
    mocks.auth.mockRejectedValue(new Error("auth down"));
    expect(await getViewer()).toBeNull();

    mocks.auth.mockResolvedValue(null);
    expect(await getViewer()).toBeNull();
    expect(mocks.user.findUnique).not.toHaveBeenCalled();

    mocks.auth.mockResolvedValue({ user: { email: "x@example.com" } });
    expect(await getViewer()).toBeNull();
  });

  it("returns null for stale session versions or missing users", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "user-1", email: "planner@example.com", sessionVersion: 1 },
    });

    mocks.user.findUnique.mockResolvedValue(
      makeRow({ sessionVersion: 2 }),
    );
    expect(await getViewer()).toBeNull();

    mocks.user.findUnique.mockResolvedValue(null);
    expect(await getViewer()).toBeNull();
  });

  it("hydrates the viewer with database permissions and role templates", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "user-1", email: "session@example.com", sessionVersion: 1 },
    });
    mocks.user.findUnique.mockResolvedValue(
      makeRow({
        email: null,
        permissions: [
          { permission: "admin.overview.read", effect: "allow" },
        ],
      }),
    );
    mocks.rolePermission.findMany.mockResolvedValue([
      { role: "planner", capability: "planner.access", allowed: true },
    ]);

    const viewer = await getViewer();
    expect(viewer).not.toBeNull();
    expect(viewer?.email).toBe("session@example.com");
    expect(viewer?.permissions).toEqual(
      expect.arrayContaining([
        "planner.healthcare.access",
        "admin.overview.read",
        "account.read",
      ]),
    );
    // Stored role rows replace the role defaults, so step capabilities vanish.
    expect(viewer?.permissions).not.toContain("planner.healthcare.step.site");
    expect(mocks.user.findUnique).toHaveBeenCalledWith({
      where: { id: "user-1" },
      include: {
        verticalAccess: { select: { vertical: true } },
        permissions: { select: { permission: true, effect: true } },
      },
    });
  });

  it("returns null when the database read fails", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "user-1", sessionVersion: 1 },
    });
    mocks.user.findUnique.mockRejectedValue(new Error("db down"));
    expect(await getViewer()).toBeNull();
  });

  it("exposes the current access context", async () => {
    mocks.auth.mockResolvedValue(null);
    expect(await getCurrentAccessContext()).toEqual({
      viewer: null,
      context: { permissions: [] },
    });

    mocks.auth.mockResolvedValue({
      user: { id: "user-1", sessionVersion: 1 },
    });
    mocks.user.findUnique.mockResolvedValue(makeRow());
    const { viewer, context } = await getCurrentAccessContext();
    expect(viewer?.id).toBe("user-1");
    expect(context.permissions).toContain("planner.healthcare.access");
  });
});
