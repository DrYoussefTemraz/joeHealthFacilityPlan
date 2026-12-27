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
  });
});
