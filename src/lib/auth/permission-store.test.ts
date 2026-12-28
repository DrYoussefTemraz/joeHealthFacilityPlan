import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  rolePermission: {
    findMany: vi.fn(),
    upsert: vi.fn(),
    deleteMany: vi.fn(),
  },
  userPermission: {
    findMany: vi.fn(),
    deleteMany: vi.fn(),
    createMany: vi.fn(),
  },
  transaction: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    rolePermission: mocks.rolePermission,
    userPermission: mocks.userPermission,
    $transaction: mocks.transaction,
  },
}));

import {
  getAllRoleTemplates,
  getRoleTemplate,
  loadRoleCapabilityMap,
  loadUserPermissionOverrides,
  parseOverrideFormEntries,
  replaceUserPermissionOverrides,
  resetRolePermissionsRecord,
  saveRolePermissionsRecord,
} from "@/lib/auth/permission-store";
import {
  CAPABILITY_DEFINITIONS,
  DEFAULT_ROLE_CAPABILITIES,
  MANAGED_ROLES,
} from "@/lib/auth/permissions";

beforeEach(() => {
  for (const group of [mocks.rolePermission, mocks.userPermission]) {
    for (const fn of Object.values(group)) {
      fn.mockReset();
    }
  }
  mocks.transaction.mockReset();
  mocks.transaction.mockImplementation(async (arg: unknown) => {
    if (Array.isArray(arg)) {
      return Promise.all(arg);
    }
    return arg;
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const templatableCapabilities = CAPABILITY_DEFINITIONS.filter(
  (definition) => !definition.superAdminOnly,
);

describe("loadRoleCapabilityMap", () => {
  it("falls back to code defaults for roles with no stored rows", async () => {
    mocks.rolePermission.findMany.mockResolvedValue([]);
    const map = await loadRoleCapabilityMap();
    for (const role of MANAGED_ROLES) {
      expect(map[role]).toEqual(DEFAULT_ROLE_CAPABILITIES[role]);
    }
  });

  it("groups stored rows, returns allowed valid rows and ignores privileged keys", async () => {
    mocks.rolePermission.findMany.mockResolvedValue([
      { role: "reviewer", capability: "planner.access", allowed: true },
      { role: "reviewer", capability: "api.plans.pdf", allowed: false },
      { role: "reviewer", capability: "admin.users.read", allowed: true },
      { role: "reviewer", capability: "not.real", allowed: true },
      { role: "admin", capability: "admin.overview.read", allowed: true },
      { role: "guest", capability: "account.read", allowed: true },
    ]);

    const map = await loadRoleCapabilityMap();
    expect(map.reviewer).toEqual(["planner.access"]);
    expect(map.admin).toEqual(["admin.overview.read"]);
    expect(map.guest).toEqual(["account.read"]);
    // Planner had no rows, so it falls back to defaults.
    expect(map.planner).toEqual(DEFAULT_ROLE_CAPABILITIES.planner);
  });
});

describe("getRoleTemplate", () => {
  it("uses code defaults when no rows are stored", async () => {
    mocks.rolePermission.findMany.mockResolvedValue([]);
    const template = await getRoleTemplate("admin");
    expect(template.role).toBe("admin");
    expect(template.totalCount).toBe(templatableCapabilities.length);
    expect(template.enabledCount).toBe(DEFAULT_ROLE_CAPABILITIES.admin.length);
    const overview = template.entries.find(
      (entry) => entry.capability === "admin.overview.read",
    );
    expect(overview).toMatchObject({
      allowed: true,
      defaultAllowed: true,
      label: "Open the admin dashboard",
    });
    const users = template.entries.find(
      (entry) => entry.capability === "admin.users.read",
    );
    expect(users).toBeUndefined();
    const planner = template.entries.find(
      (entry) => entry.capability === "planner.access",
    );
    expect(planner).toMatchObject({ allowed: false, defaultAllowed: false });
  });

  it("merges stored rows over defaults for the requested role only", async () => {
    mocks.rolePermission.findMany.mockResolvedValue([
      { capability: "admin.overview.read", allowed: false },
      { capability: "planner.access", allowed: true },
      { capability: "admin.users.read", allowed: true },
      { capability: "bogus", allowed: true },
    ]);
    const template = await getRoleTemplate("admin");
    expect(
      template.entries.find((entry) => entry.capability === "admin.overview.read"),
    ).toMatchObject({ allowed: false, defaultAllowed: true });
    expect(
      template.entries.find((entry) => entry.capability === "planner.access"),
    ).toMatchObject({ allowed: true, defaultAllowed: false });
    expect(
      template.entries.some((entry) => entry.capability === "admin.users.read"),
    ).toBe(false);
    expect(template.entries.some((entry) => entry.capability === "bogus")).toBe(
      false,
    );
    expect(mocks.rolePermission.findMany).toHaveBeenCalledWith({
      where: { role: "admin" },
      select: { capability: true, allowed: true },
    });
  });

  it("loads every managed role template", async () => {
    mocks.rolePermission.findMany.mockResolvedValue([]);
    const templates = await getAllRoleTemplates();
    expect(templates.map((template) => template.role)).toEqual(MANAGED_ROLES);
  });
});

describe("saveRolePermissionsRecord", () => {
  it("rejects unknown roles without touching the database", async () => {
    expect(
      await saveRolePermissionsRecord({
        role: "super_admin",
        capabilities: ["admin.overview.read"],
        actorId: "admin-1",
      }),
    ).toEqual({ ok: false, message: "Choose a valid role template." });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("upserts every template capability with filtered selections", async () => {
    mocks.rolePermission.upsert.mockImplementation(
      async (args: { create: { capability: string } }) => args,
    );
    const result = await saveRolePermissionsRecord({
      role: "reviewer",
      capabilities: [
        "planner.access",
        "admin.overview.read",
        "admin.users.read",
        "admin.roles.update",
        "not.real",
      ],
      actorId: "admin-1",
    });
    expect(result).toEqual({
      ok: true,
      message:
        "Role template for reviewer saved. Changes apply on each user's next request.",
    });
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
    expect(mocks.rolePermission.upsert).toHaveBeenCalledTimes(
      templatableCapabilities.length,
    );
    const upsertArgs = mocks.rolePermission.upsert.mock.calls.map(
      (call) => call[0] as { create: { capability: string; allowed: boolean }; update: { allowed: boolean } },
    );
    const allowed = upsertArgs
      .filter((args) => args.create.allowed)
      .map((args) => args.create.capability);
    expect(allowed).toEqual(["planner.access", "admin.overview.read"]);
    expect(
      upsertArgs.some((args) => args.create.capability === "admin.users.read"),
    ).toBe(false);
    expect(
      upsertArgs.every(
        (args) =>
          args.create.allowed === args.update.allowed &&
          args.create.capability !== "admin.roles.update",
      ),
    ).toBe(true);
  });

  it("returns a failure result when the transaction fails", async () => {
    mocks.transaction.mockRejectedValue(new Error("db down"));
    expect(
      await saveRolePermissionsRecord({
        role: "guest",
        capabilities: [],
        actorId: "admin-1",
      }),
    ).toEqual({
      ok: false,
      message: "Something went wrong while saving the role template.",
    });
  });
});

describe("resetRolePermissionsRecord", () => {
  it("validates the role and deletes stored rows", async () => {
    expect(await resetRolePermissionsRecord("super_admin")).toEqual({
      ok: false,
      message: "Choose a valid role template.",
    });

    mocks.rolePermission.deleteMany.mockResolvedValue({ count: 3 });
    expect(await resetRolePermissionsRecord("planner")).toEqual({
      ok: true,
      message:
        "Role template for planner reset to the built-in defaults.",
    });
    expect(mocks.rolePermission.deleteMany).toHaveBeenCalledWith({
      where: { role: "planner" },
    });
  });

  it("returns a failure result when deletion fails", async () => {
    mocks.rolePermission.deleteMany.mockRejectedValue(new Error("nope"));
    expect(await resetRolePermissionsRecord("admin")).toEqual({
      ok: false,
      message: "The role template could not be reset.",
    });
  });
});

describe("user permission overrides", () => {
  it("loads, normalizes and filters stored overrides", async () => {
    mocks.userPermission.findMany.mockResolvedValue([
      { permission: "admin.overview.read", effect: "deny" },
      { permission: "planner.healthcare.step.rooms.edit", effect: "weird" },
      { permission: "account.read", effect: "deny" },
      { permission: "admin.users.read", effect: "allow" },
      { permission: "nonsense", effect: "allow" },
    ]);
    expect(await loadUserPermissionOverrides("user-1")).toEqual([
      { permission: "admin.overview.read", effect: "deny" },
      { permission: "planner.healthcare.step.rooms.edit", effect: "allow" },
    ]);
    expect(mocks.userPermission.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      select: { permission: true, effect: true },
    });
  });

  it("replaces overrides transactionally and skips empty writes", async () => {
    const client = {
      userPermission: mocks.userPermission,
    } as never;
    mocks.userPermission.deleteMany.mockResolvedValue({ count: 2 });
    mocks.userPermission.createMany.mockResolvedValue({ count: 2 });

    const saved = await replaceUserPermissionOverrides(client, {
      userId: "user-1",
      overrides: [
        { permission: "admin.overview.read", effect: "deny" },
        { permission: "admin.overview.read", effect: "allow" },
        { permission: "account.read", effect: "deny" },
        { permission: "admin.users.read", effect: "allow" },
        { permission: "planner.healthcare.access", effect: "allow" },
      ],
      actorId: "admin-1",
    });
    expect(saved).toEqual([
      { permission: "admin.overview.read", effect: "deny" },
      { permission: "planner.healthcare.access", effect: "allow" },
    ]);
    expect(mocks.userPermission.deleteMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
    });
    expect(mocks.userPermission.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          userId: "user-1",
          permission: "admin.overview.read",
          effect: "deny",
          grantedById: "admin-1",
        }),
        expect.objectContaining({
          userId: "user-1",
          permission: "planner.healthcare.access",
          effect: "allow",
          grantedById: "admin-1",
        }),
      ],
      skipDuplicates: true,
    });

    mocks.userPermission.deleteMany.mockClear();
    mocks.userPermission.createMany.mockClear();
    expect(
      await replaceUserPermissionOverrides(client, {
        userId: "user-2",
        overrides: [{ permission: "account.read", effect: "deny" }],
        actorId: null,
      }),
    ).toEqual([]);
    expect(mocks.userPermission.deleteMany).toHaveBeenCalledWith({
      where: { userId: "user-2" },
    });
    expect(mocks.userPermission.createMany).not.toHaveBeenCalled();
  });

  it("parses permission form entries", () => {
    const entries: Array<[string, FormDataEntryValue]> = [
      ["role", "planner"],
      ["permission:admin.overview.read", "allow"],
      ["permission:admin.plans.read", "deny"],
      ["permission:admin.plans.read", "allow"],
      ["permission:planner.healthcare.access", ""],
      ["permission:account.read", "deny"],
      ["permission:admin.users.read", "allow"],
      ["other", "deny"],
    ];
    expect(parseOverrideFormEntries(entries)).toEqual([
      { permission: "admin.overview.read", effect: "allow" },
      { permission: "admin.plans.read", effect: "deny" },
    ]);
    expect(parseOverrideFormEntries([])).toEqual([]);
  });
});
