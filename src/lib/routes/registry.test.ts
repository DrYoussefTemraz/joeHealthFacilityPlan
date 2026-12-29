import { describe, expect, it } from "vitest";

import {
  getPlannerSteps,
  PLANNER_STEPS,
} from "@/components/planner/planner-steps";
import { ADMIN_ENTITY_KEYS } from "@/lib/admin/keys";
import { PLANNER_VERTICAL_ORDER } from "@/lib/planner-verticals";
import {
  APP_ROUTES,
  getActiveNavRouteId,
  getAdminEntityNavRoutes,
  getAdminEntityRouteId,
  getPlannerActionRouteId,
  getPlannerRouteHref,
  getPlannerRouteId,
  getPlannerStepFromPathname,
  getPlannerStepHref,
  getPlannerStepRouteId,
  getPlannerSummaryRouteId,
  getPlannerVerticalForRouteId,
  getPlannerVerticals,
  getRouteById,
  getRouteByPattern,
  getRouteHref,
  getSiteNavItems,
  isRouteActiveForPath,
  matchRoutePath,
  matchRoutePattern,
  PLANNER_ACTION_ROUTE_IDS,
  PLANNER_LEGACY_ROUTE_ID,
  PLANNER_STEP_ROUTE_IDS,
  PLANNER_SUMMARY_TAB_IDS,
  validateRouteRegistry,
} from "@/lib/routes/registry";

describe("route registry invariants", () => {
  it("has no duplicate ids, patterns, missing permissions or parents", () => {
    expect(validateRouteRegistry()).toEqual([]);
  });

  it("keeps route ids unique", () => {
    const ids = APP_ROUTES.map((route) => route.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("keeps canonical patterns unique", () => {
    const patterns = APP_ROUTES.map((route) => route.pattern);
    expect(new Set(patterns).size).toBe(patterns.length);
  });

  it("gives each planner vertical its own sibling URL prefix and permission namespace", () => {
    const expected = {
      healthcare: { id: "planner.healthcare", href: "/planner/hospitals" },
      hospitality: { id: "planner.hospitality", href: "/planner/hotels" },
      universities: {
        id: "planner.universities",
        href: "/planner/universities",
      },
    } as const;

    const ids = PLANNER_VERTICAL_ORDER.map(getPlannerRouteId);
    expect(ids).toEqual([
      expected.healthcare.id,
      expected.hospitality.id,
      expected.universities.id,
    ]);
    expect(new Set(ids).size).toBe(3);

    for (const vertical of PLANNER_VERTICAL_ORDER) {
      const route = getRouteById(getPlannerRouteId(vertical));
      expect(route?.kind).toBe("page");
      expect(route?.pattern).toBe(expected[vertical].href);
      expect(route?.pattern).toBe(getPlannerRouteHref(vertical));
      expect(route?.permission).toBe(`planner.${vertical}.access`);
      expect(route?.public).toBe(false);
    }

    // No vertical URL prefix is nested underneath another vertical.
    const hrefs = PLANNER_VERTICAL_ORDER.map(getPlannerRouteHref);
    for (const href of hrefs) {
      for (const other of hrefs) {
        if (href !== other) {
          expect(href.startsWith(`${other}/`)).toBe(false);
        }
      }
    }
    expect(hrefs).toEqual([
      "/planner/hospitals",
      "/planner/hotels",
      "/planner/universities",
    ]);
  });

  it("keeps the old /planner URL as an explicit redirect to the hospital planner", () => {
    const legacy = getRouteById(PLANNER_LEGACY_ROUTE_ID);
    expect(legacy?.pattern).toBe("/planner");
    expect(legacy?.redirectTo).toBe("planner.healthcare");
    expect(legacy?.permission).toBe("planner.healthcare.access");
    expect(legacy?.public).toBe(false);
    expect(getRouteByPattern("/planner")?.id).toBe(PLANNER_LEGACY_ROUTE_ID);
  });

  it("registers vertical-scoped steps, summary tabs and actions for every planner", () => {
    const childIds = new Set<string>();
    const childPermissions = new Set<string>();

    for (const vertical of PLANNER_VERTICAL_ORDER) {
      const parentId = getPlannerRouteId(vertical);
      const href = getPlannerRouteHref(vertical);

      for (const step of PLANNER_STEP_ROUTE_IDS) {
        const routeId = getPlannerStepRouteId(vertical, step);
        expect(routeId).toBe(`planner.${vertical}.step.${step}`);
        const route = getRouteById(routeId);
        expect(route?.kind).toBe("planner-step");
        expect(route?.parentId).toBe(parentId);
        expect(route?.pattern).toBe(`${href}/${step}`);
        expect(getPlannerStepHref(vertical, step)).toBe(`${href}/${step}`);
        expect(route?.permission).toBe(`planner.${vertical}.step.${step}`);
        expect(route?.public).toBe(false);
        childIds.add(routeId);
        childPermissions.add(route?.permission ?? "");
      }

      for (const tab of PLANNER_SUMMARY_TAB_IDS) {
        const routeId = getPlannerSummaryRouteId(vertical, tab);
        expect(routeId).toBe(`planner.${vertical}.summary.${tab}`);
        const route = getRouteById(routeId);
        expect(route?.kind).toBe("action");
        expect(route?.parentId).toBe(parentId);
        expect(route?.pattern).toBe(`${href}#summary/${tab}`);
        expect(route?.permission).toBe(`planner.${vertical}.summary.${tab}`);
        expect(route?.public).toBe(false);
        childIds.add(routeId);
        childPermissions.add(route?.permission ?? "");
      }

      for (const action of PLANNER_ACTION_ROUTE_IDS) {
        const routeId = getPlannerActionRouteId(vertical, action);
        expect(routeId).toBe(`planner.${vertical}.action.${action}`);
        const route = getRouteById(routeId);
        expect(route?.kind).toBe("action");
        expect(route?.parentId).toBe(parentId);
        expect(route?.pattern).toBe(`action:planner/${vertical}/${action}`);
        expect(route?.permission).toBe(`planner.${vertical}.action.${action}`);
        expect(route?.public).toBe(false);
        childIds.add(routeId);
        childPermissions.add(route?.permission ?? "");
      }
    }

    const expectedChildCount =
      PLANNER_VERTICAL_ORDER.length *
      (PLANNER_STEP_ROUTE_IDS.length +
        PLANNER_SUMMARY_TAB_IDS.length +
        PLANNER_ACTION_ROUTE_IDS.length);
    expect(childIds.size).toBe(expectedChildCount);
    expect(childPermissions.size).toBe(expectedChildCount);

    // The same step/tab/action never shares an id or permission across sectors.
    expect(getPlannerStepRouteId("healthcare", "staffing")).not.toBe(
      getPlannerStepRouteId("hospitality", "staffing"),
    );
    expect(getRouteById(getPlannerStepRouteId("healthcare", "staffing"))?.permission)
      .toBe("planner.healthcare.step.staffing");
    expect(getRouteById(getPlannerSummaryRouteId("hospitality", "hr"))?.permission)
      .toBe("planner.hospitality.summary.hr");
    expect(getRouteById(getPlannerActionRouteId("universities", "save"))?.permission)
      .toBe("planner.universities.action.save");
  });

  it("discovers grantable planner verticals from registered planner routes", () => {
    expect(getPlannerVerticals()).toEqual(PLANNER_VERTICAL_ORDER);
  });

  it("rejects unknown planner verticals", () => {
    expect(() => getPlannerRouteId("retail")).toThrow(
      /Unknown planner vertical/,
    );
    expect(() => getPlannerRouteHref("retail")).toThrow(
      /Unknown planner vertical/,
    );
  });

  it("resolves planner section URLs to their step id", () => {
    for (const vertical of PLANNER_VERTICAL_ORDER) {
      const root = getPlannerRouteHref(vertical);
      for (const step of PLANNER_STEP_ROUTE_IDS) {
        expect(getPlannerStepFromPathname(vertical, `${root}/${step}`)).toBe(
          step,
        );
        expect(
          getPlannerStepFromPathname(vertical, `${root}/${step}/`),
        ).toBe(step);
      }
      expect(getPlannerStepFromPathname(vertical, root)).toBeNull();
      expect(getPlannerStepFromPathname(vertical, `${root}/unknown`)).toBeNull();
      expect(getPlannerStepFromPathname(vertical, "/planner/other/site")).toBeNull();
    }
  });

  it("registers list, create, edit, save and delete routes for every admin entity", () => {
    for (const key of ADMIN_ENTITY_KEYS) {
      const listRoute = getRouteById(getAdminEntityRouteId(key));
      expect(listRoute?.pattern).toBe(`/admin/${key}`);
      expect(listRoute?.permission).toBe(`admin.entity.${key}.read`);
      expect(listRoute?.public).toBe(false);

      const createRoute = getRouteById(`${getAdminEntityRouteId(key)}.new`);
      expect(createRoute?.pattern).toBe(`/admin/${key}/new`);
      expect(createRoute?.permission).toBe(`admin.entity.${key}.create`);

      const editRoute = getRouteById(`${getAdminEntityRouteId(key)}.edit`);
      expect(editRoute?.pattern).toBe(`/admin/${key}/[id]`);
      expect(editRoute?.permission).toBe(`admin.entity.${key}.update`);

      const saveRoute = getRouteById(`${getAdminEntityRouteId(key)}.save`);
      expect(saveRoute?.kind).toBe("action");
      expect(saveRoute?.permission).toBe(`admin.entity.${key}.update`);

      const deleteRoute = getRouteById(`${getAdminEntityRouteId(key)}.delete`);
      expect(deleteRoute?.kind).toBe("action");
      expect(deleteRoute?.permission).toBe(`admin.entity.${key}.delete`);
    }
  });

  it("returns one nav route per admin entity", () => {
    const navRoutes = getAdminEntityNavRoutes();
    expect(navRoutes).toHaveLength(ADMIN_ENTITY_KEYS.length);
    expect(new Set(navRoutes.map((route) => route.id)).size).toBe(
      ADMIN_ENTITY_KEYS.length,
    );
  });

  it("marks public pages and permission-scoped areas with the expected visibility", () => {
    expect(getRouteById("public.home")?.public).toBe(true);
    expect(getRouteById("public.facilities")?.public).toBe(true);
    expect(getRouteById("public.contact")?.public).toBe(true);
    expect(getRouteById("planner.healthcare")?.public).toBe(false);
    expect(getRouteById("admin.overview")?.public).toBe(false);
    expect(getRouteById("api.plan.pdf")?.public).toBe(false);
  });
});

describe("route lookup and matching", () => {
  it("finds routes by id and pattern", () => {
    expect(getRouteById("public.facilities")?.pattern).toBe("/facilities");
    expect(getRouteByPattern("/contact")?.id).toBe("public.contact");
    expect(getRouteById("missing.route")).toBeNull();
    expect(getRouteByPattern("/missing")).toBeNull();
  });

  it("returns URL hrefs and rejects non-URL routes", () => {
    expect(getRouteHref("public.contact")).toBe("/contact");
    expect(getRouteHref("planner.healthcare")).toBe("/planner/hospitals");
    expect(getRouteHref("admin.plans")).toBe("/admin/plans");
    expect(() => getRouteHref("planner.healthcare.action.save")).toThrow(
      /not a URL route/,
    );
  });

  it("matches static, dynamic and API paths", () => {
    expect(matchRoutePath("/")?.id).toBe("public.home");
    expect(matchRoutePath("/facilities")?.id).toBe("public.facilities");
    expect(matchRoutePath("/facilities/general-hospital")?.id).toBe(
      "public.facility.detail",
    );
    expect(matchRoutePath("/planner")?.id).toBe(PLANNER_LEGACY_ROUTE_ID);
    expect(matchRoutePath("/planner/hospitals")?.id).toBe("planner.healthcare");
    expect(matchRoutePath("/planner/hospitals/staffing")?.id).toBe(
      "planner.healthcare.step.staffing",
    );
    expect(matchRoutePath("/planner/hotels/review")?.id).toBe(
      "planner.hospitality.step.review",
    );
    expect(matchRoutePath("/planner/universities/site")?.id).toBe(
      "planner.universities.step.site",
    );
    expect(matchRoutePath("/planner/hospitals/unknown")).toBeNull();
    expect(matchRoutePath("/planner/hotels")?.id).toBe("planner.hospitality");
    expect(matchRoutePath("/planner/universities")?.id).toBe(
      "planner.universities",
    );
    expect(matchRoutePath("/admin/rooms")?.id).toBe("admin.entity.rooms");
    expect(matchRoutePath("/admin/rooms/new")?.id).toBe(
      "admin.entity.rooms.new",
    );
    expect(matchRoutePath("/admin/rooms/room-1")?.id).toBe(
      "admin.entity.rooms.edit",
    );
    expect(matchRoutePath("/admin/plans/plan-1/edit")?.id).toBe(
      "admin.plan.edit",
    );
    expect(matchRoutePath("/api/plans/plan-1/pdf")?.id).toBe("api.plan.pdf");
    expect(matchRoutePath("/unknown")).toBeNull();
  });

  it("ignores query strings and trailing slashes when matching", () => {
    expect(matchRoutePath("/facilities/")?.id).toBe("public.facilities");
    expect(matchRoutePath("/planner/hospitals/")?.id).toBe("planner.healthcare");
    expect(matchRoutePath("/planner/hospitals?step=staffing")?.id).toBe(
      "planner.healthcare",
    );
    expect(matchRoutePath("/planner/hotels?plan=1")?.id).toBe(
      "planner.hospitality",
    );
  });

  it("matches patterns against concrete paths", () => {
    expect(matchRoutePattern("/facilities/[slug]", "/facilities/clinic-a")).toBe(
      true,
    );
    expect(matchRoutePattern("/facilities/[slug]", "/facilities")).toBe(false);
    expect(
      matchRoutePattern("action:planner/healthcare/save", "/anything"),
    ).toBe(false);
    expect(
      matchRoutePattern("/planner/hospitals/site", "/planner/hospitals"),
    ).toBe(false);
    expect(
      matchRoutePattern("/planner/hospitals/site", "/planner/hospitals/site"),
    ).toBe(true);
  });

  it("computes active navigation by specific path and resolves the legacy redirect", () => {
    expect(isRouteActiveForPath("public.facilities", "/facilities")).toBe(true);
    expect(
      isRouteActiveForPath("public.facilities", "/facilities/general"),
    ).toBe(true);
    expect(isRouteActiveForPath("public.contact", "/facilities")).toBe(false);
    expect(isRouteActiveForPath("public.home.roadmap", "/")).toBe(false);
    expect(getActiveNavRouteId("/planner")).toBe("planner.healthcare");
    expect(getActiveNavRouteId("/planner/hospitals")).toBe("planner.healthcare");
    expect(getActiveNavRouteId("/planner/hospitals/staffing")).toBe(
      "planner.healthcare",
    );
    expect(getActiveNavRouteId("/planner/hotels/review")).toBe(
      "planner.hospitality",
    );
    expect(getActiveNavRouteId("/planner/hotels")).toBe("planner.hospitality");
    expect(getActiveNavRouteId("/planner/universities")).toBe(
      "planner.universities",
    );
    expect(getActiveNavRouteId("/facilities/general")).toBe("public.facilities");
    expect(getActiveNavRouteId("/contact")).toBe("public.contact");
  });

  it("maps active planner route ids back to their vertical for nav theming", () => {
    for (const vertical of PLANNER_VERTICAL_ORDER) {
      expect(getPlannerVerticalForRouteId(getPlannerRouteId(vertical))).toBe(
        vertical,
      );
    }
    expect(getPlannerVerticalForRouteId("public.facilities")).toBeNull();
    expect(getPlannerVerticalForRouteId(null)).toBeNull();
  });
});

describe("site navigation from registry", () => {
  it("returns the header items in order with registered hrefs", () => {
    const items = getSiteNavItems();
    expect(items.map((item) => item.href)).toEqual([
      "/facilities",
      "/planner/hospitals",
      "/planner/hotels",
      "/planner/universities",
      "/#roadmap",
      "/support",
      "/contact",
    ]);
    for (const item of items) {
      const route = getRouteById(item.routeId);
      expect(route).not.toBeNull();
      expect(route?.pattern).toBe(item.href);
      expect(route?.nav).toBeTruthy();
      expect(item.icon).toBeTruthy();
    }
  });

  it("uses footer-specific roadmap wording", () => {
    const items = getSiteNavItems({ footer: true });
    expect(
      items.find((item) => item.routeId === "public.home.roadmap")?.label,
    ).toBe("Capital roadmap");
  });

  it("separates site navigation from planner navigation", () => {
    expect(getSiteNavItems({ group: "site" }).map((item) => item.href)).toEqual([
      "/facilities",
      "/#roadmap",
      "/support",
      "/contact",
    ]);
    expect(
      getSiteNavItems({ group: "planner" }).map((item) => item.href),
    ).toEqual([
      "/planner/hospitals",
      "/planner/hotels",
      "/planner/universities",
    ]);
  });
});

describe("planner step definitions", () => {
  it("keeps the six base steps in order", () => {
    expect(PLANNER_STEPS.map((step) => step.id)).toEqual([
      "site",
      "floors",
      "rooms",
      "staffing",
      "fitout",
      "review",
    ]);
  });

  it("gives every vertical its own step route ids and permissions", () => {
    const seen = new Set<string>();

    for (const vertical of PLANNER_VERTICAL_ORDER) {
      const steps = getPlannerSteps(vertical);
      expect(steps).toHaveLength(6);
      expect(steps.map((step) => step.id)).toEqual(
        PLANNER_STEPS.map((step) => step.id),
      );

      for (const step of steps) {
        const routeId = getPlannerStepRouteId(vertical, step.id);
        expect(step.routeId).toBe(routeId);
        expect(routeId).toBe(`planner.${vertical}.step.${step.id}`);
        expect(seen.has(routeId)).toBe(false);
        seen.add(routeId);

        const route = getRouteById(step.routeId);
        expect(route?.permission).toBe(`planner.${vertical}.step.${step.id}`);
        expect(route?.parentId).toBe(getPlannerRouteId(vertical));
      }
    }

    expect(seen.size).toBe(6 * PLANNER_VERTICAL_ORDER.length);
  });

  it("preserves the university-specific copy without changing route identity", () => {
    const hospitals = getPlannerSteps("healthcare");
    const hotels = getPlannerSteps("hospitality");
    const universities = getPlannerSteps("universities");
    expect(hospitals.find((step) => step.id === "rooms")?.label).toBe(
      "Rooms & beds",
    );
    expect(hotels.find((step) => step.id === "rooms")?.label).toBe(
      "Rooms & beds",
    );
    expect(universities.find((step) => step.id === "rooms")?.label).toBe(
      "Rooms & seats",
    );
    expect(universities.map((step) => step.routeId)).toEqual(
      PLANNER_STEPS.map((step) => `planner.universities.step.${step.id}`),
    );
  });
});
