import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  redirect: vi.fn((target: string) => {
    throw new Error(`redirect:${target}`);
  }),
  getSuperAdminRouteViewer: vi.fn(),
  saveRolePermissionsRecord: vi.fn(),
  resetRolePermissionsRecord: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));
vi.mock("@/lib/auth/guards", () => ({
  getSuperAdminRouteViewer: mocks.getSuperAdminRouteViewer,
}));
vi.mock("@/lib/auth/permission-store", () => ({
  saveRolePermissionsRecord: mocks.saveRolePermissionsRecord,
  resetRolePermissionsRecord: mocks.resetRolePermissionsRecord,
}));

import {
  resetRoleTemplateFormAction,
  saveRoleTemplateFormAction,
} from "@/app/admin/actions/roles";
import type { AuthViewer } from "@/lib/auth/roles";

const superAdmin: AuthViewer = {
  id: "admin-1",
  email: "admin@example.com",
  name: "Super",
  role: "super_admin",
  status: "active",
  verticals: [],
  hasPassword: true,
  permissions: ["*"],
};

beforeEach(() => {
  mocks.redirect.mockClear();
  mocks.getSuperAdminRouteViewer.mockReset();
  mocks.saveRolePermissionsRecord.mockReset();
  mocks.resetRolePermissionsRecord.mockReset();
});

describe("role template Server Actions", () => {
  it("rejects callers without super-admin access", async () => {
    mocks.getSuperAdminRouteViewer.mockResolvedValue(null);
    await expect(
      saveRoleTemplateFormAction(new FormData()),
    ).rejects.toThrow(
      "redirect:/admin/roles?error=Super-admin%20access%20is%20required.",
    );
    await expect(
      resetRoleTemplateFormAction(new FormData()),
    ).rejects.toThrow(
      "redirect:/admin/roles?error=Super-admin%20access%20is%20required.",
    );
    expect(mocks.getSuperAdminRouteViewer).toHaveBeenCalledWith("admin.roles");
    expect(mocks.saveRolePermissionsRecord).not.toHaveBeenCalled();
    expect(mocks.resetRolePermissionsRecord).not.toHaveBeenCalled();
  });

  it("passes the selected role and capabilities to the store", async () => {
    mocks.getSuperAdminRouteViewer.mockResolvedValue(superAdmin);
    mocks.saveRolePermissionsRecord.mockResolvedValue({
      ok: true,
      message: "saved",
    });
    const formData = new FormData();
    formData.set("role", "planner");
    formData.append("capability", "planner.access");
    formData.append("capability", "planner.step.site");
    formData.set("ignored", "value");

    await expect(
      saveRoleTemplateFormAction(formData),
    ).rejects.toThrow("redirect:/admin/roles?role=planner&saved=template");
    expect(mocks.saveRolePermissionsRecord).toHaveBeenCalledWith({
      role: "planner",
      capabilities: ["planner.access", "planner.step.site"],
      actorId: "admin-1",
    });
  });

  it("reports store failures back to the roles page", async () => {
    mocks.getSuperAdminRouteViewer.mockResolvedValue(superAdmin);
    mocks.saveRolePermissionsRecord.mockResolvedValue({
      ok: false,
      message: "Bad role",
    });
    const formData = new FormData();
    formData.set("role", "owner");

    await expect(
      saveRoleTemplateFormAction(formData),
    ).rejects.toThrow("redirect:/admin/roles?role=owner&error=Bad%20role");
  });

  it("resets a role template and reports the result", async () => {
    mocks.getSuperAdminRouteViewer.mockResolvedValue(superAdmin);
    mocks.resetRolePermissionsRecord.mockResolvedValue({
      ok: true,
      message: "reset",
    });
    const formData = new FormData();
    formData.set("role", "admin");

    await expect(
      resetRoleTemplateFormAction(formData),
    ).rejects.toThrow("redirect:/admin/roles?role=admin&saved=reset");
    expect(mocks.resetRolePermissionsRecord).toHaveBeenCalledWith("admin");

    mocks.resetRolePermissionsRecord.mockResolvedValue({
      ok: false,
      message: "Could not reset",
    });
    await expect(
      resetRoleTemplateFormAction(formData),
    ).rejects.toThrow(
      "redirect:/admin/roles?role=admin&error=Could%20not%20reset",
    );
  });
});
