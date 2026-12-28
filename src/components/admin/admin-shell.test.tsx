import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AdminShell, buildAdminNavGroups } from "./admin-shell";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
}));

describe("AdminShell", () => {
  it("shows the users and access group only to super admins", () => {
    expect(
      buildAdminNavGroups({ canManageUsers: false }).some(
        (group) => group.group === "Users & access",
      ),
    ).toBe(false);
    expect(
      buildAdminNavGroups({ canManageUsers: true }).some(
        (group) => group.group === "Users & access",
      ),
    ).toBe(true);
  });

  it("renders admin navigation without the super-admin users link by default", () => {
    render(
      <AdminShell>
        <p>Admin content</p>
      </AdminShell>,
    );

    expect(screen.getByText("Admin content")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Planner plans" })).toHaveAttribute(
      "href",
      "/admin/plans",
    );
    expect(
      screen.queryByRole("link", { name: "Users & invitations" }),
    ).not.toBeInTheDocument();
  });

  it("renders the users and invitations link for a super admin", () => {
    render(
      <AdminShell canManageUsers>
        <p>Admin content</p>
      </AdminShell>,
    );

    expect(
      screen.getByRole("link", { name: "Users & invitations" }),
    ).toHaveAttribute("href", "/admin/users");
    expect(screen.getByRole("link", { name: "Role templates" })).toHaveAttribute(
      "href",
      "/admin/roles",
    );
  });

  it("filters admin navigation to the viewer's effective permissions", () => {
    const groups = buildAdminNavGroups({
      canManageUsers: false,
      permissions: ["admin.plans.read", "admin.entity.rooms.read"],
    });
    const links = groups.flatMap((group) => group.links);
    expect(links.map((link) => link.label)).toEqual([
      "Planner plans",
      "Rooms",
    ]);
    expect(groups.some((group) => group.group === "Users & access")).toBe(
      false,
    );
  });

  it("hides admin sections without permission and supports wildcard access", () => {
    const restricted = buildAdminNavGroups({
      canManageUsers: false,
      permissions: ["admin.overview.read"],
    });
    expect(restricted).toEqual([]);

    const superAdmin = buildAdminNavGroups({
      canManageUsers: true,
      permissions: ["*"],
    });
    const labels = superAdmin.flatMap((group) =>
      group.links.map((link) => link.label),
    );
    expect(labels).toContain("Planner plans");
    expect(labels).toContain("Role templates");
    expect(labels).toContain("Users & invitations");

    render(
      <AdminShell permissions={["admin.entity.facilities.read"]}>
        <p>Admin content</p>
      </AdminShell>,
    );
    expect(
      screen.getByRole("link", { name: "Facilities" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Planner plans" }),
    ).not.toBeInTheDocument();
  });
});
