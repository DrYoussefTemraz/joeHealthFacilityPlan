import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getViewer: vi.fn(),
}));

vi.mock("@/lib/auth/viewer", () => ({
  getViewer: mocks.getViewer,
}));

import { getAdminViewer, isAdminDashboardEnabled } from "@/lib/admin/guard";
import type { AuthViewer } from "@/lib/auth/roles";

function makeViewer(overrides: Partial<AuthViewer> = {}): AuthViewer {
  return {
    id: "user-1",
    email: "admin@example.com",
    name: "Admin",
    role: "admin",
    status: "active",
    verticals: [],
    hasPassword: true,
    ...overrides,
  };
}

beforeEach(() => {
  mocks.getViewer.mockReset();
});

describe("admin guard", () => {
  it("allows active admins and super admins only", async () => {
    for (const viewer of [
      makeViewer({ role: "admin" }),
      makeViewer({ role: "super_admin" }),
    ]) {
      mocks.getViewer.mockResolvedValue(viewer);
      expect(await isAdminDashboardEnabled()).toBe(true);
      expect(await getAdminViewer()).toEqual(viewer);
    }

    for (const viewer of [
      null,
      makeViewer({ role: "planner" }),
      makeViewer({ role: "reviewer" }),
      makeViewer({ role: "admin", status: "pending" }),
      makeViewer({ role: "admin", status: "suspended" }),
      makeViewer({ role: "super_admin", status: "suspended" }),
    ]) {
      mocks.getViewer.mockResolvedValue(viewer);
      expect(await isAdminDashboardEnabled()).toBe(false);
      expect(await getAdminViewer()).toBeNull();
    }
  });
});
