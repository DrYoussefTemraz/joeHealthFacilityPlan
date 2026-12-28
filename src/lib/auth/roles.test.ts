import { describe, expect, it } from "vitest";

import {
  allowedPlannerActions,
  allowedPlannerSteps,
  allowedPlannerVerticals,
  canAccessPlannerStep,
  canAccessPlannerVertical,
  canExplorePlanner,
  canUsePlannerCapability,
  canWritePlannerVertical,
  hasAnyAdminAccess,
  isActiveViewer,
  isAdminViewer,
  isSuperAdmin,
  isUserRole,
  isUserStatus,
  roleLabel,
  statusLabel,
  viewerAccessContext,
  viewerCan,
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

describe("viewerPermissions", () => {
  it("keeps guests on the public site with no planner or account access", () => {
    const permissions = viewerPermissions(null);
    expect(permissions).toEqual([]);
    expect(canExplorePlanner(null)).toBe(false);
    expect(allowedPlannerVerticals(null)).toEqual([]);
    for (const vertical of PLANNER_VERTICAL_ORDER) {
      expect(canAccessRoute(getPlannerRouteId(vertical), { permissions })).toBe(
        false,
      );
      expect(
        canAccessRoute(getPlannerActionRouteId(vertical, "save"), {
          permissions,
        }),
      ).toBe(false);
    }
    expect(canAccessPermission("account.read", { permissions })).toBe(false);
    expect(viewerCan(null, "account.read")).toBe(false);
  });

  it("restricts pending accounts to account.read only", () => {
    for (const role of ["planner", "admin", "super_admin"] as const) {
      const viewer = makeViewer({
        role,
        status: "pending",
        verticals: ["healthcare"],
      });
      const permissions = viewerPermissions(viewer);
      expect(permissions).toEqual(["account.read"]);
      expect(canAccessRoute("account", { permissions })).toBe(true);
      expect(canAccessRoute("account.pending", { permissions })).toBe(true);
      expect(canAccessRoute("admin.overview", { permissions })).toBe(false);
      expect(canAccessRoute("admin.users", { permissions })).toBe(false);
      expect(canAccessPermission("api.plans.pdf", { permissions })).toBe(false);
      expect(canExplorePlanner(viewer)).toBe(false);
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

  it("grants planner capabilities only inside approved verticals", () => {
    const viewer = makeViewer({ verticals: ["healthcare", "hospitality"] });
    const context = viewerAccessContext(viewer);

    expect(canAccessRoute("account", context)).toBe(true);
    expect(canWritePlannerVertical(viewer, "healthcare")).toBe(true);
    expect(canWritePlannerVertical(viewer, "hospitality")).toBe(true);
    expect(canWritePlannerVertical(viewer, "universities")).toBe(false);
    expect(allowedPlannerVerticals(viewer)).toEqual([
      "healthcare",
      "hospitality",
    ]);

    for (const vertical of ["healthcare", "hospitality"] as const) {
      expect(canAccessPlannerVertical(viewer, vertical)).toBe(true);
      expect(allowedPlannerSteps(viewer, vertical)).toEqual(
        PLANNER_STEP_ROUTE_IDS,
      );
      for (const step of PLANNER_STEP_ROUTE_IDS) {
        expect(canAccessPlannerStep(viewer, vertical, step)).toBe(true);
        expect(
          canAccessRoute(getPlannerStepRouteId(vertical, step), context),
        ).toBe(true);
      }
      for (const tab of PLANNER_SUMMARY_TAB_IDS) {
        expect(canUsePlannerCapability(viewer, vertical, `summary.${tab}`)).toBe(
          true,
        );
        expect(
          canAccessRoute(getPlannerSummaryRouteId(vertical, tab), context),
        ).toBe(true);
      }
      for (const action of PLANNER_ACTION_ROUTE_IDS) {
        expect(
          canAccessRoute(getPlannerActionRouteId(vertical, action), context),
        ).toBe(true);
      }
    }

    expect(canAccessPlannerVertical(viewer, "universities")).toBe(false);
    expect(canAccessPlannerStep(viewer, "universities", "site")).toBe(false);
    for (const action of PLANNER_ACTION_ROUTE_IDS) {
      expect(
        canAccessRoute(
          getPlannerActionRouteId("universities", action),
          context,
        ),
      ).toBe(false);
    }
    expect(canAccessPermission("api.plans.pdf", context)).toBe(true);
    expect(canAccessRoute("admin.overview", context)).toBe(false);
    expect(canAccessPermission("admin.users.read", context)).toBe(false);
  });

  it("does not grant planner verticals when none are approved", () => {
    const viewer = makeViewer({ verticals: [] });
    const context = viewerAccessContext(viewer);
    expect(canAccessPlannerVertical(viewer, "healthcare")).toBe(false);
    expect(canExplorePlanner(viewer)).toBe(false);
    expect(canWritePlannerVertical(viewer, "healthcare")).toBe(false);
    expect(
      canAccessRoute(getPlannerRouteId("healthcare"), context),
    ).toBe(false);
    expect(canAccessPermission("account.read", context)).toBe(true);
    expect(canAccessPermission("api.plans.pdf", context)).toBe(true);
  });

  it("gives admins dashboard access without user management or planner access", () => {
    const viewer = makeViewer({ role: "admin" });
    const context = viewerAccessContext(viewer);

    expect(canAccessRoute("admin.overview", context)).toBe(true);
    expect(canAccessRoute("admin.plans", context)).toBe(true);
    expect(canAccessRoute("admin.entity.rooms", context)).toBe(true);
    expect(canAccessPermission("admin.plans.delete", context)).toBe(true);
    expect(canAccessPermission("api.plans.pdf", context)).toBe(true);
    expect(canAccessPermission("account.read", context)).toBe(true);
    expect(canAccessRoute("admin.users", context)).toBe(false);
    expect(canAccessRoute("admin.users.update", context)).toBe(false);
    expect(canAccessPermission("admin.users.invite", context)).toBe(false);
    expect(canAccessRoute("admin.roles", context)).toBe(false);
    expect(canAccessPermission("admin.roles.read", context)).toBe(false);
    expect(canAccessPermission("admin.roles.update", context)).toBe(false);

    expect(hasAnyAdminAccess(viewer)).toBe(true);
    expect(canExplorePlanner(viewer)).toBe(false);
    expect(canWritePlannerVertical(viewer, "healthcare")).toBe(false);
    expect(canAccessRoute(getPlannerRouteId("healthcare"), context)).toBe(
      false,
    );
  });

  it("opens the planner for an admin only after an explicit vertical grant", () => {
    const viewer = makeViewer({ role: "admin", verticals: ["healthcare"] });
    const context = viewerAccessContext(viewer);
    expect(hasAnyAdminAccess(viewer)).toBe(true);
    // The admin role template does not include planner capabilities.
    expect(canAccessPlannerVertical(viewer, "healthcare")).toBe(false);
    expect(
      canAccessRoute(getPlannerRouteId("healthcare"), context),
    ).toBe(false);

    // A per-user allow override grants access inside the granted vertical.
    const granted = makeViewer({
      role: "admin",
      verticals: ["healthcare"],
      overrides: [
        { permission: "planner.healthcare.access", effect: "allow" },
        { permission: "planner.healthcare.step.site", effect: "allow" },
      ],
    });
    expect(canAccessPlannerVertical(granted, "healthcare")).toBe(true);
    expect(canAccessPlannerStep(granted, "healthcare", "site")).toBe(true);
    expect(canAccessPlannerStep(granted, "healthcare", "rooms")).toBe(false);
    expect(canAccessPlannerVertical(granted, "hospitality")).toBe(false);
  });

  it("gives super admins wildcard access to all current and future routes", () => {
    const viewer = makeViewer({ role: "super_admin" });
    const context = viewerAccessContext(viewer);
    expect(viewerPermissions(viewer)).toEqual(["*"]);
    expect(canAccessRoute("admin.users", context)).toBe(true);
    expect(canAccessRoute("admin.roles", context)).toBe(true);
    expect(canAccessPermission("anything.future", context)).toBe(true);
    for (const vertical of PLANNER_VERTICAL_ORDER) {
      expect(canWritePlannerVertical(viewer, vertical)).toBe(true);
      expect(canExplorePlanner(viewer, vertical)).toBe(true);
      expect(
        canAccessRoute(
          getPlannerActionRouteId(vertical, "save"),
          context,
        ),
      ).toBe(true);
    }
  });

  it("keeps reviewers out of planners and admin while plan sharing is pending", () => {
    const viewer = makeViewer({ role: "reviewer", verticals: ["healthcare"] });
    expect(viewerPermissions(viewer)).toEqual(["account.read"]);
    expect(canExplorePlanner(viewer)).toBe(false);
    expect(hasAnyAdminAccess(viewer)).toBe(false);
  });

  it("uses hydrated effective permissions and per-user overrides", () => {
    const viewer = makeViewer({
      verticals: ["healthcare"],
      overrides: [
        { permission: "planner.healthcare.step.rooms.edit", effect: "deny" },
        { permission: "admin.overview.read", effect: "allow" },
      ],
    });
    expect(viewerCan(viewer, "planner.healthcare.step.rooms.edit")).toBe(false);
    expect(viewerCan(viewer, "planner.healthcare.step.site.edit")).toBe(true);
    expect(viewerCan(viewer, "admin.overview.read")).toBe(true);
    expect(canUsePlannerCapability(viewer, "healthcare", "step.site.edit")).toBe(
      true,
    );

    const hydrated = makeViewer({
      verticals: ["healthcare"],
      permissions: ["account.read", "planner.healthcare.access"],
    });
    expect(viewerPermissions(hydrated)).toEqual([
      "account.read",
      "planner.healthcare.access",
    ]);
    expect(canAccessPlannerStep(hydrated, "healthcare", "site")).toBe(false);
  });
});

describe("planner exploration and action availability", () => {
  it("decides who can open a planner", () => {
    expect(canExplorePlanner(null)).toBe(false);
    expect(canExplorePlanner(makeViewer({ status: "pending" }))).toBe(false);
    expect(canExplorePlanner(makeViewer())).toBe(false);
    expect(canExplorePlanner(makeViewer({ verticals: ["healthcare"] }))).toBe(
      true,
    );
    expect(canExplorePlanner(makeViewer({ role: "admin" }))).toBe(false);
    expect(canExplorePlanner(makeViewer({ role: "super_admin" }))).toBe(true);
    expect(canExplorePlanner(makeViewer({ role: "reviewer" }))).toBe(false);
    expect(
      canExplorePlanner(makeViewer({ status: "suspended" })),
    ).toBe(false);
  });

  it("returns only permitted planner actions", () => {
    expect(allowedPlannerActions(null, "healthcare")).toEqual([]);
    expect(
      allowedPlannerActions(makeViewer({ verticals: ["healthcare"] }), "healthcare"),
    ).toEqual(PLANNER_ACTION_ROUTE_IDS);
    expect(
      allowedPlannerActions(makeViewer({ verticals: ["healthcare"] }), "hospitality"),
    ).toEqual([]);
    expect(
      allowedPlannerActions(
        makeViewer({ role: "super_admin" }),
        "universities",
      ),
    ).toEqual(PLANNER_ACTION_ROUTE_IDS);
  });
});
