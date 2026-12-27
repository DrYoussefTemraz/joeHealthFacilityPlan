import { describe, expect, it } from "vitest";

import {
  allowedPlannerActions,
  canExplorePlanner,
  canWritePlannerVertical,
  guestPlannerViewPermissions,
  isActiveViewer,
  isAdminViewer,
  isSuperAdmin,
  isUserRole,
  isUserStatus,
  PLANNER_VIEW_ACTIONS,
  roleLabel,
  statusLabel,
  viewerAccessContext,
  viewerPermissions,
  type AuthViewer,
} from "@/lib/auth/roles";
import { PLANNER_VERTICAL_ORDER } from "@/lib/planner-verticals";
import { canAccessPermission, canAccessRoute } from "@/lib/routes/access";
import {
  PLANNER_ACTION_ROUTE_IDS,
  PLANNER_STEP_ROUTE_IDS,
  PLANNER_SUMMARY_TAB_IDS,
  getPlannerActionRouteId,
  getPlannerRouteId,
  getPlannerStepRouteId,
  getPlannerSummaryRouteId,
} from "@/lib/routes/registry";

function makeViewer(overrides: Partial<AuthViewer> = {}): AuthViewer {
  return {
    id: "user-1",
    email: "user@example.com",
    name: "Test User",
    role: "planner",
    status: "active",
    verticals: [],
    hasPassword: true,
    ...overrides,
  };
}

describe("auth role helpers", () => {
  it("validates roles, statuses and labels", () => {
    expect(isUserRole("planner")).toBe(true);
    expect(isUserRole("reviewer")).toBe(true);
    expect(isUserRole("admin")).toBe(true);
    expect(isUserRole("super_admin")).toBe(true);
    expect(isUserRole("owner")).toBe(false);
    expect(isUserRole(null)).toBe(false);

    expect(isUserStatus("pending")).toBe(true);
    expect(isUserStatus("active")).toBe(true);
    expect(isUserStatus("suspended")).toBe(true);
    expect(isUserStatus("deleted")).toBe(false);

    expect(roleLabel("planner")).toBe("Planner");
    expect(roleLabel("reviewer")).toBe("Reviewer / client");
    expect(roleLabel("admin")).toBe("Admin");
    expect(roleLabel("super_admin")).toBe("Super admin");
    expect(statusLabel("pending")).toBe("Pending approval");
    expect(statusLabel("active")).toBe("Active");
    expect(statusLabel("suspended")).toBe("Suspended");

    expect(isActiveViewer(null)).toBe(false);
    expect(isActiveViewer(makeViewer())).toBe(true);
    expect(isActiveViewer(makeViewer({ status: "pending" }))).toBe(false);
    expect(isAdminViewer(makeViewer({ role: "admin" }))).toBe(true);
    expect(isAdminViewer(makeViewer({ role: "admin", status: "suspended" }))).toBe(
      false,
    );
    expect(isAdminViewer(makeViewer({ role: "planner" }))).toBe(false);
    expect(isSuperAdmin(makeViewer({ role: "super_admin" }))).toBe(true);
    expect(isSuperAdmin(makeViewer({ role: "admin" }))).toBe(false);
  });
});

describe("guest planner view permissions", () => {
  it("opens every planner vertical, step and summary tab without write actions", () => {
    const permissions = guestPlannerViewPermissions();
    const context = { permissions };

    for (const vertical of PLANNER_VERTICAL_ORDER) {
      expect(canAccessRoute(getPlannerRouteId(vertical), context)).toBe(true);
      for (const step of PLANNER_STEP_ROUTE_IDS) {
        expect(
          canAccessRoute(getPlannerStepRouteId(vertical, step), context),
        ).toBe(true);
      }
      for (const tab of PLANNER_SUMMARY_TAB_IDS) {
        expect(
          canAccessRoute(getPlannerSummaryRouteId(vertical, tab), context),
        ).toBe(true);
      }
      for (const action of PLANNER_VIEW_ACTIONS) {
        expect(
          canAccessRoute(getPlannerActionRouteId(vertical, action), context),
        ).toBe(true);
      }
      for (const action of ["save", "complete", "export-pdf"] as const) {
        expect(
          canAccessRoute(getPlannerActionRouteId(vertical, action), context),
        ).toBe(false);
      }
    }

    expect(canAccessPermission("admin.plans.read", context)).toBe(false);
    expect(canAccessPermission("account.read", context)).toBe(false);
  });
});

describe("viewerPermissions", () => {
  it("treats guests as local-only planner explorers", () => {
    const permissions = viewerPermissions(null);
    expect(permissions).toEqual(guestPlannerViewPermissions());
    expect(canAccessRoute(getPlannerRouteId("hospitality"), { permissions })).toBe(
      true,
    );
    expect(
      canAccessRoute(
        getPlannerActionRouteId("hospitality", "save"),
        { permissions },
      ),
    ).toBe(false);
  });

  it("limits pending planners to local exploration plus their account page", () => {
    const viewer = makeViewer({ status: "pending", verticals: ["healthcare"] });
    const permissions = viewerPermissions(viewer);
    expect(canAccessRoute("account", { permissions })).toBe(true);
    expect(canAccessRoute("account.pending", { permissions })).toBe(true);
    expect(canAccessRoute(getPlannerRouteId("healthcare"), { permissions })).toBe(
      true,
    );
    expect(
      canAccessRoute(getPlannerActionRouteId("healthcare", "save"), {
        permissions,
      }),
    ).toBe(false);
    expect(canAccessRoute("admin.overview", { permissions })).toBe(false);
    expect(canWritePlannerVertical(viewer, "healthcare")).toBe(false);
  });

  it("grants planner writes only for approved verticals", () => {
    const viewer = makeViewer({ verticals: ["healthcare", "hospitality"] });
    const context = viewerAccessContext(viewer);

    expect(canAccessRoute("account", context)).toBe(true);
    expect(canWritePlannerVertical(viewer, "healthcare")).toBe(true);
    expect(canWritePlannerVertical(viewer, "hospitality")).toBe(true);
    expect(canWritePlannerVertical(viewer, "universities")).toBe(false);

    for (const vertical of ["healthcare", "hospitality"] as const) {
      for (const action of PLANNER_ACTION_ROUTE_IDS) {
        expect(
          canAccessRoute(getPlannerActionRouteId(vertical, action), context),
        ).toBe(true);
      }
    }
    for (const action of ["save", "complete", "export-pdf", "reset"] as const) {
      expect(
        canAccessRoute(
          getPlannerActionRouteId("universities", action),
          context,
        ),
      ).toBe(action === "reset");
    }
    expect(canAccessPermission("api.plans.pdf", context)).toBe(true);
    expect(canAccessRoute("admin.overview", context)).toBe(false);
    expect(canAccessPermission("admin.users.read", context)).toBe(false);
  });

  it("does not grant the PDF permission when no verticals are approved", () => {
    const context = viewerAccessContext(makeViewer({ verticals: [] }));
    expect(canAccessPermission("api.plans.pdf", context)).toBe(false);
    expect(canAccessPermission("account.read", context)).toBe(true);
  });

  it("gives admins dashboard access without super-admin user management", () => {
    const viewer = makeViewer({ role: "admin" });
    const context = viewerAccessContext(viewer);

    expect(canAccessRoute("admin.overview", context)).toBe(true);
    expect(canAccessRoute("admin.plans", context)).toBe(true);
    expect(canAccessRoute("admin.entity.rooms", context)).toBe(true);
    expect(canAccessPermission("admin.plans.delete", context)).toBe(true);
    expect(canAccessPermission("api.plans.pdf", context)).toBe(true);
    expect(canAccessRoute("admin.users", context)).toBe(false);
    expect(canAccessRoute("admin.users.update", context)).toBe(false);
    expect(canAccessPermission("admin.users.invite", context)).toBe(false);

    // Admins can explore planners locally, but save through the admin editor.
    expect(canExplorePlanner(viewer, "healthcare")).toBe(true);
    expect(canWritePlannerVertical(viewer, "healthcare")).toBe(false);
    expect(
      canAccessRoute(getPlannerRouteId("healthcare"), context),
    ).toBe(true);
    expect(
      canAccessRoute(getPlannerActionRouteId("healthcare", "save"), context),
    ).toBe(false);
  });

  it("gives super admins wildcard access to all current and future routes", () => {
    const viewer = makeViewer({ role: "super_admin" });
    const context = viewerAccessContext(viewer);
    expect(viewerPermissions(viewer)).toEqual(["*"]);
    expect(canAccessRoute("admin.users", context)).toBe(true);
    expect(canAccessPermission("anything.future", context)).toBe(true);
    for (const vertical of PLANNER_VERTICAL_ORDER) {
      expect(canWritePlannerVertical(viewer, vertical)).toBe(true);
      expect(
        canAccessRoute(
          getPlannerActionRouteId(vertical, "save"),
          context,
        ),
      ).toBe(true);
    }
  });

  it("keeps reviewers out of planners and admin while plans sharing is pending", () => {
    expect(viewerPermissions(makeViewer({ role: "reviewer" }))).toEqual([
      "account.read",
    ]);
  });

  it("does not grant admin or wildcard access before an account is active", () => {
    for (const role of ["admin", "super_admin"] as const) {
      const viewer = makeViewer({ role, status: "pending" });
      const permissions = viewerPermissions(viewer);
      expect(permissions).toEqual([
        "account.read",
        ...guestPlannerViewPermissions(),
      ]);
      expect(canAccessRoute("admin.overview", { permissions })).toBe(false);
      expect(canAccessRoute("admin.users", { permissions })).toBe(false);
      expect(canAccessPermission("api.plans.pdf", { permissions })).toBe(false);
      expect(canWritePlannerVertical(viewer, "healthcare")).toBe(false);
    }
  });

  it("restricts suspended accounts to their account page", () => {
    for (const role of ["planner", "admin", "super_admin"] as const) {
      const viewer = makeViewer({ role, status: "suspended" });
      const permissions = viewerPermissions(viewer);
      expect(permissions).toEqual(["account.read"]);
      expect(canExplorePlanner(viewer)).toBe(false);
      expect(canWritePlannerVertical(viewer, "healthcare")).toBe(false);
      expect(canAccessRoute("admin.overview", { permissions })).toBe(false);
      expect(canAccessRoute("admin.users", { permissions })).toBe(false);
    }
  });
});

describe("planner exploration and action availability", () => {
  it("decides who can open a planner", () => {
    expect(canExplorePlanner(null)).toBe(true);
    expect(canExplorePlanner(makeViewer({ status: "pending" }))).toBe(true);
    expect(canExplorePlanner(makeViewer())).toBe(true);
    expect(canExplorePlanner(makeViewer({ role: "admin" }))).toBe(true);
    expect(canExplorePlanner(makeViewer({ role: "super_admin" }))).toBe(true);
    expect(canExplorePlanner(makeViewer({ role: "reviewer" }))).toBe(false);
    expect(
      canExplorePlanner(makeViewer({ status: "suspended" })),
    ).toBe(false);
  });

  it("returns only view actions for local-only viewers and all actions for writers", () => {
    expect(allowedPlannerActions(null, "healthcare")).toEqual(
      PLANNER_VIEW_ACTIONS,
    );
    expect(
      allowedPlannerActions(
        makeViewer({ status: "pending", verticals: ["healthcare"] }),
        "healthcare",
      ),
    ).toEqual(PLANNER_VIEW_ACTIONS);
    expect(
      allowedPlannerActions(
        makeViewer({ status: "active", verticals: ["healthcare"] }),
        "hospitality",
      ),
    ).toEqual(PLANNER_VIEW_ACTIONS);
    expect(
      allowedPlannerActions(
        makeViewer({ status: "active", verticals: ["healthcare"] }),
        "healthcare",
      ),
    ).toEqual(expect.arrayContaining(PLANNER_ACTION_ROUTE_IDS));
    expect(
      allowedPlannerActions(
        makeViewer({ role: "super_admin" }),
        "universities",
      ),
    ).toEqual(expect.arrayContaining(PLANNER_ACTION_ROUTE_IDS));
  });
});
