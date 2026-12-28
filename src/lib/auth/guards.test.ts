import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  redirect: vi.fn((target: string) => {
    throw new Error(`redirect:${target}`);
  }),
  getViewer: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));
vi.mock("@/lib/auth/viewer", () => ({
  getViewer: mocks.getViewer,
}));

import {
  accountTarget,
  canAccessAdminArea,
  canAccessPermissionAsCurrentViewer,
  canAccessRouteAsCurrentViewer,
  getSuperAdminRouteViewer,
  getSuperAdminViewer,
  requireAccountPage,
  requireAdminPage,
  requireAdminRoutePage,
  requireAdminShellPage,
  requireSuperAdminPage,
  safeNextPath,
} from "@/lib/auth/guards";
import type { AuthViewer } from "@/lib/auth/roles";

function makeViewer(overrides: Partial<AuthViewer> = {}): AuthViewer {
  return {
    id: "user-1",
    email: "user@example.com",
    name: "Test",
    role: "planner",
    status: "active",
    verticals: [],
    hasPassword: true,
    ...overrides,
  };
}

beforeEach(() => {
  mocks.redirect.mockClear();
  mocks.getViewer.mockReset();
});

describe("safeNextPath", () => {
  it("accepts relative paths and rejects external or malformed targets", () => {
    expect(safeNextPath("/admin/plans")).toBe("/admin/plans");
    expect(safeNextPath("  /account  ")).toBe("/account");
    expect(safeNextPath("/planner/hospitals?step=rooms")).toBe(
      "/planner/hospitals?step=rooms",
    );
    expect(safeNextPath("/login")).toBe("/account");
    expect(safeNextPath("/login?next=%2Fadmin")).toBe("/account");
    expect(safeNextPath("/signup")).toBe("/account");
    expect(safeNextPath("/invite/abc")).toBe("/account");
    expect(safeNextPath("/reset-password/abc")).toBe("/account");
    expect(safeNextPath("/forgot-password")).toBe("/account");
    expect(safeNextPath("/api/auth/signin")).toBe("/account");
    expect(safeNextPath(undefined)).toBe("/account");
    expect(safeNextPath("https://evil.test")).toBe("/account");
    expect(safeNextPath("//evil.test")).toBe("/account");
    expect(safeNextPath("/\\evil.test")).toBe("/account");
    expect(safeNextPath("/ok\r\nSet-Cookie: x=1")).toBe("/account");
    expect(safeNextPath(123)).toBe("/account");
    expect(safeNextPath("relative", "/fallback")).toBe("/fallback");
  });
});

describe("accountTarget", () => {
  it("points guests, pending/suspended accounts and active accounts to the right page", () => {
    expect(accountTarget(null)).toBe("/login?next=%2Faccount");
    expect(accountTarget(makeViewer({ status: "pending" }))).toBe("/pending");
    expect(accountTarget(makeViewer({ status: "suspended" }))).toBe("/pending");
    expect(accountTarget(makeViewer({ status: "active" }))).toBe("/account");
  });
});

describe("current-viewer access helpers", () => {
  it("evaluates routes and permissions for the hydrated viewer", async () => {
    mocks.getViewer.mockResolvedValue(null);
    expect(await canAccessRouteAsCurrentViewer("public.home")).toBe(true);
    expect(await canAccessRouteAsCurrentViewer("admin.overview")).toBe(false);
    expect(await canAccessPermissionAsCurrentViewer("api.plans.pdf")).toBe(false);
    expect(await canAccessAdminArea()).toBe(false);

    mocks.getViewer.mockResolvedValue(
      makeViewer({ role: "planner", verticals: ["healthcare"] }),
    );
    expect(await canAccessAdminArea()).toBe(false);
    expect(await canAccessPermissionAsCurrentViewer("api.plans.pdf")).toBe(true);
    expect(
      await canAccessRouteAsCurrentViewer("planner.healthcare.step.site"),
    ).toBe(true);

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "admin" }));
    expect(await canAccessAdminArea()).toBe(true);
  });
});

describe("page guards", () => {
  it("requireAdminPage redirects guests, pending/suspended users and non-admins", async () => {
    mocks.getViewer.mockResolvedValue(null);
    await expect(requireAdminPage("/admin/plans")).rejects.toThrow(
      "redirect:/login?next=%2Fadmin%2Fplans",
    );

    mocks.getViewer.mockResolvedValue(makeViewer({ status: "pending" }));
    await expect(requireAdminPage()).rejects.toThrow("redirect:/pending");

    mocks.getViewer.mockResolvedValue(makeViewer({ status: "suspended" }));
    await expect(requireAdminPage()).rejects.toThrow("redirect:/pending");

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "planner" }));
    await expect(requireAdminPage()).rejects.toThrow(
      "redirect:/account?denied=admin",
    );

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "admin" }));
    const admin = await requireAdminPage();
    expect(admin.role).toBe("admin");
    expect(mocks.redirect).toHaveBeenCalledTimes(4);

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "super_admin" }));
    expect((await requireAdminPage()).role).toBe("super_admin");
  });

  it("requireSuperAdminPage allows only active super admins", async () => {
    mocks.getViewer.mockResolvedValue(null);
    await expect(requireSuperAdminPage("/admin/users")).rejects.toThrow(
      "redirect:/login?next=%2Fadmin%2Fusers",
    );

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "admin" }));
    await expect(requireSuperAdminPage()).rejects.toThrow(
      "redirect:/account?denied=admin-users",
    );

    mocks.getViewer.mockResolvedValue(
      makeViewer({ role: "super_admin", status: "suspended" }),
    );
    await expect(requireSuperAdminPage()).rejects.toThrow("redirect:/pending");

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "super_admin" }));
    expect((await requireSuperAdminPage()).role).toBe("super_admin");
    expect((await getSuperAdminViewer())?.role).toBe("super_admin");

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "admin" }));
    expect(await getSuperAdminViewer()).toBeNull();
    mocks.getViewer.mockResolvedValue(null);
    expect(await getSuperAdminViewer()).toBeNull();
  });

  it("requireAdminRoutePage checks the specific route permission", async () => {
    mocks.getViewer.mockResolvedValue(null);
    await expect(requireAdminRoutePage("admin.roles", "/admin/roles")).rejects.toThrow(
      "redirect:/login?next=%2Fadmin%2Froles",
    );

    mocks.getViewer.mockResolvedValue(makeViewer({ status: "pending" }));
    await expect(requireAdminRoutePage("admin.roles")).rejects.toThrow(
      "redirect:/pending",
    );

    mocks.getViewer.mockResolvedValue(makeViewer({ status: "suspended" }));
    await expect(requireAdminRoutePage("admin.roles")).rejects.toThrow(
      "redirect:/pending",
    );

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "planner" }));
    await expect(requireAdminRoutePage("admin.plans")).rejects.toThrow(
      "redirect:/account?denied=admin",
    );

    // Admins have plans access but never the super-admin-only roles page.
    mocks.getViewer.mockResolvedValue(makeViewer({ role: "admin" }));
    expect((await requireAdminRoutePage("admin.plans")).role).toBe("admin");
    await expect(requireAdminRoutePage("admin.roles")).rejects.toThrow(
      "redirect:/account?denied=admin",
    );

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "super_admin" }));
    expect((await requireAdminRoutePage("admin.roles")).role).toBe(
      "super_admin",
    );
  });

  it("requireAdminShellPage allows any active account with an admin permission", async () => {
    mocks.getViewer.mockResolvedValue(null);
    await expect(requireAdminShellPage("/admin/plans")).rejects.toThrow(
      "redirect:/login?next=%2Fadmin%2Fplans",
    );

    mocks.getViewer.mockResolvedValue(makeViewer({ status: "pending" }));
    await expect(requireAdminShellPage()).rejects.toThrow("redirect:/pending");

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "planner" }));
    await expect(requireAdminShellPage()).rejects.toThrow(
      "redirect:/account?denied=admin",
    );

    mocks.getViewer.mockResolvedValue(
      makeViewer({ role: "admin", permissions: [] }),
    );
    await expect(requireAdminShellPage()).rejects.toThrow(
      "redirect:/account?denied=admin",
    );

    mocks.getViewer.mockResolvedValue(
      makeViewer({ role: "admin", permissions: ["admin.plans.read"] }),
    );
    expect((await requireAdminShellPage()).role).toBe("admin");

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "super_admin" }));
    expect((await requireAdminShellPage()).role).toBe("super_admin");
  });

  it("getSuperAdminRouteViewer gates a specific super-admin route", async () => {
    mocks.getViewer.mockResolvedValue(null);
    expect(await getSuperAdminRouteViewer("admin.roles")).toBeNull();

    mocks.getViewer.mockResolvedValue(
      makeViewer({ role: "super_admin", status: "suspended" }),
    );
    expect(await getSuperAdminRouteViewer("admin.roles")).toBeNull();

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "admin" }));
    expect(await getSuperAdminRouteViewer("admin.roles")).toBeNull();

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "super_admin" }));
    expect((await getSuperAdminRouteViewer("admin.roles"))?.role).toBe(
      "super_admin",
    );
  });

  it("requireSuperAdminPage honours a custom super-admin route id", async () => {
    mocks.getViewer.mockResolvedValue(makeViewer({ role: "admin" }));
    await expect(
      requireSuperAdminPage("/admin/roles", "admin.roles"),
    ).rejects.toThrow("redirect:/account?denied=admin");

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "super_admin" }));
    expect(
      (await requireSuperAdminPage("/admin/roles", "admin.roles")).role,
    ).toBe("super_admin");
  });

  it("requireAccountPage requires any signed-in viewer", async () => {
    mocks.getViewer.mockResolvedValue(null);
    await expect(requireAccountPage("/account")).rejects.toThrow(
      "redirect:/login?next=%2Faccount",
    );

    for (const status of ["pending", "active", "suspended"] as const) {
      mocks.getViewer.mockResolvedValue(makeViewer({ status }));
      expect((await requireAccountPage()).status).toBe(status);
    }
  });
});
