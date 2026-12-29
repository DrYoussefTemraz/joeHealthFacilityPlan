// @vitest-environment node
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import nextConfig from "../../../next.config";
import { ADMIN_ENTITY_KEYS } from "@/lib/admin/keys";
import { PLANNER_VERTICAL_ORDER } from "@/lib/planner-verticals";
import {
  APP_ROUTES,
  getAdminEntityRouteId,
  getPlannerActionRouteId,
  getPlannerRouteId,
  getPlannerStepRouteId,
  getRouteById,
  getRouteHref,
  PLANNER_LEGACY_ROUTE_ID,
} from "@/lib/routes/registry";

const APP_DIR = path.resolve(__dirname, "..", "..", "app");

function walkFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walkFiles(full) : [full];
  });
}

function fileToRoutePattern(file: string): string {
  const relative = path.relative(APP_DIR, file).replaceAll("\\", "/");
  const segments = relative.split("/");
  const fileSegment = segments.pop();
  if (fileSegment === "page.tsx") {
    // Page route.
  } else if (fileSegment === "route.ts") {
    // API route handler.
  } else {
    throw new Error(`Unexpected route file ${relative}`);
  }
  const routeSegments = segments.filter(
    (segment) => !(segment.startsWith("(") && segment.endsWith(")")),
  );
  return `/${routeSegments.join("/")}`;
}

const ADMIN_ENTITY_TEMPLATE_PATTERNS = new Set([
  "/admin/[entity]",
  "/admin/[entity]/new",
  "/admin/[entity]/[id]",
]);

// Dynamic section pages are represented by the concrete step routes that each
// planner registers (`/planner/<vertical>/<step>`).
const PLANNER_SECTION_TEMPLATE_PATTERNS = new Set([
  "/planner/hospitals/[section]",
  "/planner/hotels/[section]",
  "/planner/universities/[section]",
]);

describe("route registry coverage of app routes", () => {
  it("represents every page and route handler file in the registry", () => {
    const files = walkFiles(APP_DIR).filter(
      (file) => file.endsWith("page.tsx") || file.endsWith("route.ts"),
    );
    const patterns = files.map(fileToRoutePattern).sort();
    const registryPatterns = new Set(
      APP_ROUTES.filter(
        (route) => route.kind === "page" || route.kind === "api",
      ).map((route) => route.pattern),
    );

    for (const pattern of patterns) {
      if (
        ADMIN_ENTITY_TEMPLATE_PATTERNS.has(pattern) ||
        PLANNER_SECTION_TEMPLATE_PATTERNS.has(pattern)
      ) {
        continue;
      }
      expect(registryPatterns.has(pattern), `${pattern} is registered`).toBe(
        true,
      );
    }

    // The [entity] templates are represented by one concrete route set per
    // admin entity key rather than a dynamic registry entry.
    for (const key of ADMIN_ENTITY_KEYS) {
      expect(getRouteById(getAdminEntityRouteId(key, "list"))?.pattern).toBe(
        `/admin/${key}`,
      );
      expect(getRouteById(getAdminEntityRouteId(key, "new"))?.pattern).toBe(
        `/admin/${key}/new`,
      );
      expect(getRouteById(getAdminEntityRouteId(key, "edit"))?.pattern).toBe(
        `/admin/${key}/[id]`,
      );
    }
  });

  it("keeps /planner as a configured redirect to the hospital planner", async () => {
    const legacy = getRouteById(PLANNER_LEGACY_ROUTE_ID);
    expect(legacy).not.toBeNull();
    expect(legacy?.redirectTo).toBe(getPlannerRouteId("healthcare"));

    const redirects = (await nextConfig.redirects?.()) ?? [];
    expect(redirects).toContainEqual(
      expect.objectContaining({
        source: "/planner",
        destination: getRouteHref(getPlannerRouteId("healthcare")),
      }),
    );
  });

  it("registers a unique route for every planner step and vertical", () => {
    for (const vertical of PLANNER_VERTICAL_ORDER) {
      const route = getRouteById(getPlannerRouteId(vertical));
      const basePath = {
        healthcare: "/planner/hospitals",
        hospitality: "/planner/hotels",
        universities: "/planner/universities",
      }[vertical];
      expect(route?.pattern).toBe(basePath);
      for (const step of [
        "site",
        "floors",
        "rooms",
        "staffing",
        "fitout",
        "review",
      ] as const) {
        const stepRoute = getRouteById(getPlannerStepRouteId(vertical, step));
        expect(stepRoute?.parentId).toBe(route?.id);
        expect(stepRoute?.pattern).toBe(`${basePath}/${step}`);
        expect(stepRoute?.permission).toBe(
          `planner.${vertical}.step.${step}`,
        );
      }

      const sectionFile = path.join(
        APP_DIR,
        "planner",
        {
          healthcare: "hospitals",
          hospitality: "hotels",
          universities: "universities",
        }[vertical],
        "[section]",
        "page.tsx",
      );
      expect(fs.existsSync(sectionFile), `${sectionFile} exists`).toBe(true);
      const sectionSource = fs.readFileSync(sectionFile, "utf8");
      expect(sectionSource).toContain("generateStaticParams");
      expect(sectionSource).toContain("PlannerSectionRoute");
      expect(sectionSource).toContain(`vertical="${vertical}"`);
    }
  });

  it("represents every Server Action export with a registered action route", () => {
    const expectedByFile: Record<
      string,
      Record<string, string[]>
    > = {
      "src/app/contact/actions.ts": {
        submitReviewRequest: ["public.contact.submit"],
      },
      "src/app/support/actions.ts": {
        submitSupportRequest: ["public.support.submit"],
      },
      "src/app/planner/actions.ts": {
        savePlannerPlanAction: PLANNER_VERTICAL_ORDER.map((vertical) =>
          getPlannerActionRouteId(vertical, "save"),
        ),
        completePlannerPlanAction: PLANNER_VERTICAL_ORDER.map((vertical) =>
          getPlannerActionRouteId(vertical, "complete"),
        ),
      },
      "src/app/admin/actions/record.ts": {
        saveRecordAction: ADMIN_ENTITY_KEYS.map((key) =>
          getAdminEntityRouteId(key, "save"),
        ),
        deleteRecordAction: ADMIN_ENTITY_KEYS.map((key) =>
          getAdminEntityRouteId(key, "delete"),
        ),
      },
      "src/app/admin/actions/plans.ts": {
        saveAdminPlanAction: ["admin.plan.save"],
        updateAdminPlanMetaFormAction: ["admin.plan.update-meta"],
        deleteAdminPlanAction: ["admin.plan.delete"],
      },
      "src/app/auth/actions.ts": {
        registerAction: ["public.auth.signup"],
        acceptInviteAction: ["public.auth.accept-invite"],
        requestPasswordResetAction: ["public.auth.forgot-password"],
        resetPasswordAction: ["public.auth.reset-password"],
        changePasswordAction: ["account.change-password"],
        signOutAction: ["account.signout"],
      },
      "src/app/admin/actions/users.ts": {
        createInvitationFormAction: ["admin.users.invite"],
        updateUserAccessFormAction: ["admin.users.update"],
        revokeInvitationFormAction: ["admin.users.revoke-invite"],
        createPasswordResetFormAction: ["admin.users.reset-password"],
        createPasswordResetRequestLinkFormAction: [
          "admin.users.reset-request-link",
        ],
        dismissPasswordResetRequestFormAction: [
          "admin.users.dismiss-reset-request",
        ],
        revokeUserSessionsFormAction: ["admin.users.revoke-sessions"],
      },
      "src/app/admin/actions/roles.ts": {
        saveRoleTemplateFormAction: ["admin.roles.save"],
        resetRoleTemplateFormAction: ["admin.roles.reset"],
      },
    };

    for (const [relativeFile, functions] of Object.entries(expectedByFile)) {
      const source = fs.readFileSync(
        path.resolve(__dirname, "..", "..", "..", relativeFile),
        "utf8",
      );
      const exports = Array.from(
        source.matchAll(/export\s+async\s+function\s+(\w+)/g),
        (match) => match[1],
      ).sort();
      expect(exports).toEqual(Object.keys(functions).sort());

      for (const routeIds of Object.values(functions)) {
        for (const routeId of routeIds) {
          const route = getRouteById(routeId);
          expect(route, `${routeId} is registered`).not.toBeNull();
          expect(route?.kind).toBe("action");
        }
      }
    }
  });
});
