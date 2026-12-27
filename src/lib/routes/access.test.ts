import { describe, expect, it } from "vitest";

import {
  canAccessPermission,
  canAccessRoute,
  filterAccessibleRoutes,
  permissionMatches,
  requirePermission,
  requireRouteAccess,
  RouteAccessError,
} from "@/lib/routes/access";
import {
  APP_ROUTES,
  getAdminEntityNavRoutes,
  getPlannerActionRouteId,
  getPlannerRouteId,
  getPlannerStepRouteId,
  getPlannerSummaryRouteId,
  getRouteById,
} from "@/lib/routes/registry";

describe("permission matching", () => {
  it("matches exact keys, global wildcard and dot-segment wildcards only", () => {
    expect(permissionMatches("*", "admin.overview.read")).toBe(true);
    expect(permissionMatches("admin.overview.read", "admin.overview.read")).toBe(
      true,
    );
    expect(permissionMatches("admin.overview.read", "admin.overview.update")).toBe(
      false,
    );
    expect(permissionMatches("admin.entity.rooms.*", "admin.entity.rooms.read")).toBe(
      true,
    );
    expect(permissionMatches("admin.entity.rooms.*", "admin.entity.rooms.update")).toBe(
      true,
    );
    expect(permissionMatches("admin.entity.rooms.*", "admin.entity.projectors.read")).toBe(
      false,
    );
    expect(permissionMatches("admin.entity.*", "admin.overview.read")).toBe(false);
    expect(permissionMatches("planner.healthcare.*", "planner.hospitality.step.site")).toBe(
      false,
    );
    // A wildcard without the dot segment separator is not expanded.
    expect(permissionMatches("planner.healthcare*", "planner.healthcare.access")).toBe(
      false,
    );
  });
});

describe("route access contract", () => {
  it("allows public routes with or without permissions", () => {
    const empty = { permissions: [] as string[] };
    expect(canAccessRoute("public.home", empty)).toBe(true);
    expect(canAccessRoute("public.facilities", empty)).toBe(true);
    expect(canAccessRoute("public.contact", empty)).toBe(true);
    expect(canAccessRoute("public.contact", { permissions: [] })).toBe(true);
  });

  it("denies protected routes by default when no access context is supplied", () => {
    expect(canAccessRoute("admin.overview")).toBe(false);
    expect(canAccessRoute("admin.overview", null)).toBe(false);
    expect(canAccessRoute("admin.overview", {})).toBe(false);
    expect(canAccessRoute("planner.healthcare")).toBe(false);
    expect(canAccessRoute(getPlannerStepRouteId("hospitality", "staffing"))).toBe(
      false,
    );
    expect(canAccessRoute("public.home")).toBe(true);
    expect(canAccessRoute("public.login")).toBe(true);
    expect(canAccessRoute("public.signup")).toBe(true);
    expect(canAccessRoute("public.invite")).toBe(true);
    expect(canAccessRoute("api.auth")).toBe(true);
    expect(canAccessPermission("admin.plans.read")).toBe(false);
    expect(canAccessPermission("account.read", { permissions: ["account.read"] })).toBe(
      true,
    );
  });

  it("denies protected routes when an explicit permission set is supplied", () => {
    expect(canAccessRoute("admin.overview", { permissions: [] })).toBe(false);
    expect(
      canAccessRoute("admin.overview", {
        permissions: new Set(["admin.plans.read"]),
      }),
    ).toBe(false);
    expect(canAccessRoute("planner.healthcare", { permissions: [] })).toBe(
      false,
    );
  });

  it("allows protected routes when the permission or wildcard is granted", () => {
    const route = getRouteById("admin.entity.rooms");
    expect(route).not.toBeNull();
    expect(
      canAccessRoute("admin.entity.rooms", {
        permissions: new Set([route!.permission]),
      }),
    ).toBe(true);
    expect(
      canAccessRoute("admin.entity.rooms", {
        permissions: new Set(["*"]),
      }),
    ).toBe(true);
    expect(canAccessRoute("admin.entity.rooms", { permissions: ["*"] })).toBe(
      true,
    );
    expect(
      canAccessRoute("admin.entity.rooms", {
        permissions: ["admin.entity.rooms.*"],
      }),
    ).toBe(true);
  });

  it("isolates healthcare planner access from hotel and university routes", () => {
    const healthcarePro = { permissions: ["planner.healthcare.*"] };

    // Healthcare vertical and every child type are accessible.
    expect(canAccessRoute(getPlannerRouteId("healthcare"), healthcarePro)).toBe(
      true,
    );
    expect(
      canAccessRoute(
        getPlannerStepRouteId("healthcare", "staffing"),
        healthcarePro,
      ),
    ).toBe(true);
    expect(
      canAccessRoute(
        getPlannerSummaryRouteId("healthcare", "hr"),
        healthcarePro,
      ),
    ).toBe(true);
    expect(
      canAccessRoute(
        getPlannerActionRouteId("healthcare", "save"),
        healthcarePro,
      ),
    ).toBe(true);

    // Other sectors stay closed, including the same step/tab/action names.
    for (const other of ["hospitality", "universities"] as const) {
      expect(canAccessRoute(getPlannerRouteId(other), healthcarePro)).toBe(
        false,
      );
      expect(
        canAccessRoute(getPlannerStepRouteId(other, "staffing"), healthcarePro),
      ).toBe(false);
      expect(
        canAccessRoute(getPlannerStepRouteId(other, "site"), healthcarePro),
      ).toBe(false);
      expect(
        canAccessRoute(getPlannerSummaryRouteId(other, "hr"), healthcarePro),
      ).toBe(false);
      expect(
        canAccessRoute(getPlannerActionRouteId(other, "save"), healthcarePro),
      ).toBe(false);
      expect(
        canAccessRoute(getPlannerActionRouteId(other, "export-pdf"), healthcarePro),
      ).toBe(false);
    }

    // A single exact child permission does not open its siblings or vertical.
    const onlyHotelStaffing = {
      permissions: ["planner.hospitality.step.staffing"],
    };
    expect(
      canAccessRoute(
        getPlannerStepRouteId("hospitality", "staffing"),
        onlyHotelStaffing,
      ),
    ).toBe(true);
    expect(
      canAccessRoute(
        getPlannerStepRouteId("hospitality", "rooms"),
        onlyHotelStaffing,
      ),
    ).toBe(false);
    expect(canAccessRoute(getPlannerRouteId("hospitality"), onlyHotelStaffing)).toBe(
      false,
    );
    expect(canAccessRoute(getPlannerRouteId("healthcare"), onlyHotelStaffing)).toBe(
      false,
    );

    // A multi-sector grant includes only the sectors listed.
    const multiSector = {
      permissions: ["planner.healthcare.*", "planner.universities.*"],
    };
    expect(canAccessRoute(getPlannerRouteId("universities"), multiSector)).toBe(
      true,
    );
    expect(
      canAccessRoute(getPlannerStepRouteId("universities", "rooms"), multiSector),
    ).toBe(true);
    expect(canAccessRoute(getPlannerRouteId("hospitality"), multiSector)).toBe(
      false,
    );
    expect(
      canAccessRoute(getPlannerStepRouteId("hospitality", "rooms"), multiSector),
    ).toBe(false);
  });

  it("supports a custom hasPermission override", () => {
    const seen: string[] = [];
    expect(
      canAccessRoute("admin.plans", {
        hasPermission: (permission) => {
          seen.push(permission);
          return permission === "admin.plans.read";
        },
      }),
    ).toBe(true);
    expect(seen).toEqual(["admin.plans.read"]);
  });

  it("denies unknown route ids", () => {
    expect(canAccessRoute("does.not.exist")).toBe(false);
  });

  it("throws a useful error from server guard helpers", () => {
    expect(() =>
      requireRouteAccess("admin.overview", { permissions: [] }),
    ).toThrow(RouteAccessError);
    try {
      requireRouteAccess("admin.overview", { permissions: [] });
    } catch (error) {
      expect(error).toBeInstanceOf(RouteAccessError);
      expect((error as RouteAccessError).routeId).toBe("admin.overview");
      expect((error as RouteAccessError).permission).toBe(
        "admin.overview.read",
      );
    }

    expect(() =>
      requirePermission("admin.plans.delete", { permissions: [] }),
    ).toThrow(RouteAccessError);
    expect(
      canAccessPermission("admin.plans.delete", {
        permissions: ["admin.plans.delete"],
      }),
    ).toBe(true);

    expect(() =>
      requireRouteAccess(getPlannerRouteId("hospitality"), {
        permissions: ["planner.healthcare.*"],
      }),
    ).toThrow(/requires permission "planner\.hospitality\.access"/);
  });

  it("filters navigation by granted permissions", () => {
    const adminRoutes = getAdminEntityNavRoutes();
    expect(filterAccessibleRoutes(adminRoutes, { permissions: [] })).toEqual(
      [],
    );

    const plannerRoutes = APP_ROUTES.filter((route) =>
      route.id.startsWith("planner."),
    );
    const filtered = filterAccessibleRoutes(plannerRoutes, {
      permissions: ["planner.healthcare.*"],
    });
    expect(filtered.length).toBeGreaterThan(0);
    expect(
      filtered.every(
        (route) =>
          route.id === "planner.legacy" ||
          route.id === "planner.healthcare" ||
          route.id.startsWith("planner.healthcare."),
      ),
    ).toBe(true);
    expect(filtered.some((route) => route.id.startsWith("planner.hospitality"))).toBe(
      false,
    );

    const allowed = filterAccessibleRoutes(APP_ROUTES, { permissions: [] });
    expect(allowed.every((route) => route.public)).toBe(true);
    expect(allowed.some((route) => route.id === "public.home")).toBe(true);
  });
});
