import { describe, expect, it } from "vitest";

import {
  CAPABILITY_DEFINITIONS,
  DEFAULT_ROLE_CAPABILITIES,
  MANAGED_ROLES,
  PLANNER_STEP_LABELS,
  allPlannerCapabilities,
  defaultViewerPermissions,
  expandCapabilities,
  getCapabilityDefinition,
  getCapabilitySections,
  getPlannerCapabilities,
  hasPermission,
  isAssignablePermission,
  isManagedRole,
  isPlannerCapability,
  isPlannerPermission,
  normalizeOverrides,
  permissionForCapability,
  permissionMatches,
  plannerVerticalForPermission,
  readOnlyPlannerCapabilities,
  resolveViewerPermissions,
  roleTemplateLabel,
  sanitizeVerticals,
} from "@/lib/auth/permissions";
import { PLANNER_VERTICAL_ORDER } from "@/lib/planner-verticals";
import {
  getPlannerActionRouteId,
  getPlannerRouteId,
  getPlannerStepRouteId,
  getPlannerSummaryRouteId,
  PLANNER_STEP_ROUTE_IDS,
  PLANNER_SUMMARY_TAB_IDS,
  PLANNER_ACTION_ROUTE_IDS,
} from "@/lib/routes/registry";

describe("capability catalogue", () => {
  it("has unique, well-formed capability ids and valid role defaults", () => {
    const ids = CAPABILITY_DEFINITIONS.map((definition) => definition.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("planner.access");
    expect(ids).toContain("planner.action-plan.edit");
    expect(ids).toContain("planner.action-plan.export");
    expect(ids).toContain("planner.comments.add");
    expect(ids).toContain("planner.comments.delete");
    expect(ids).toContain("planner.comments.resolve");
    expect(ids).toContain("admin.overview.read");
    expect(ids).toContain("admin.roles.read");
    expect(ids).toContain("api.plans.pdf");

    for (const role of MANAGED_ROLES) {
      for (const capability of DEFAULT_ROLE_CAPABILITIES[role]) {
        const definition = getCapabilityDefinition(capability);
        expect(definition, `${role} default ${capability} exists`).not.toBeNull();
        expect(definition?.superAdminOnly).toBeFalsy();
      }
    }
    expect(DEFAULT_ROLE_CAPABILITIES.guest).toEqual([]);
    expect(DEFAULT_ROLE_CAPABILITIES.reviewer).toEqual(["account.read"]);
    expect(DEFAULT_ROLE_CAPABILITIES.planner).toContain("planner.access");
    expect(DEFAULT_ROLE_CAPABILITIES.planner).toContain("api.plans.pdf");
    expect(DEFAULT_ROLE_CAPABILITIES.admin).toContain("admin.overview.read");
    expect(DEFAULT_ROLE_CAPABILITIES.admin).not.toContain("admin.users.read");
    expect(DEFAULT_ROLE_CAPABILITIES.admin).not.toContain(
      "admin.roles.update",
    );
    expect(DEFAULT_ROLE_CAPABILITIES.admin).not.toContain("planner.access");
  });

  it("labels managed roles and validates role names", () => {
    expect(roleTemplateLabel("guest")).toBe("Guest (anonymous visitor)");
    expect(roleTemplateLabel("planner")).toBe("Planner");
    expect(roleTemplateLabel("reviewer")).toBe("Reviewer / client");
    expect(roleTemplateLabel("admin")).toBe("Admin");
    expect(isManagedRole("planner")).toBe(true);
    expect(isManagedRole("super_admin")).toBe(false);
    expect(isManagedRole("owner")).toBe(false);
    expect(isManagedRole(null)).toBe(false);
  });

  it("marks super-admin-only and always-granted capabilities", () => {
    expect(getCapabilityDefinition("admin.users.read")?.superAdminOnly).toBe(
      true,
    );
    expect(getCapabilityDefinition("admin.users.update")?.superAdminOnly).toBe(
      true,
    );
    expect(getCapabilityDefinition("admin.users.invite")?.superAdminOnly).toBe(
      true,
    );
    expect(getCapabilityDefinition("admin.roles.read")?.superAdminOnly).toBe(
      true,
    );
    expect(getCapabilityDefinition("admin.roles.update")?.superAdminOnly).toBe(
      true,
    );
    expect(getCapabilityDefinition("account.read")?.alwaysGranted).toBe(true);
    expect(getCapabilityDefinition("missing")).toBeNull();
  });
});

describe("capability expansion", () => {
  it("expands planner capabilities per vertical and keeps admin keys concrete", () => {
    expect(permissionForCapability("planner.access", "healthcare")).toBe(
      "planner.healthcare.access",
    );
    expect(
      permissionForCapability("planner.step.rooms.add", "hospitality"),
    ).toBe("planner.hospitality.step.rooms.add");
    expect(permissionForCapability("admin.overview.read")).toBe(
      "admin.overview.read",
    );
    expect(permissionForCapability("unknown.capability")).toBe(
      "unknown.capability",
    );
    expect(() => permissionForCapability("planner.access")).toThrow(
      /requires a planner vertical/,
    );
  });

  it("expands only inside granted verticals and skips super-admin-only caps", () => {
    const expanded = expandCapabilities(
      [
        "planner.access",
        "admin.overview.read",
        "admin.users.read",
        "account.read",
        "not-a-capability",
      ],
      ["healthcare", "healthcare", "martian" as never],
    );
    expect(new Set(expanded)).toEqual(
      new Set([
        "planner.healthcare.access",
        "admin.overview.read",
        "account.read",
      ]),
    );

    expect(expandCapabilities(["planner.access"], [])).toEqual([]);
    expect(expandCapabilities(["planner.access"], null as never)).toEqual([]);
  });

  it("sanitizes vertical lists", () => {
    expect(
      sanitizeVerticals(["healthcare", "hotels", "hospitality", "healthcare"]),
    ).toEqual(["healthcare", "hospitality"]);
    expect(sanitizeVerticals(null)).toEqual([]);
    expect(sanitizeVerticals(undefined)).toEqual([]);
  });
});

describe("permission matching and assignment", () => {
  it("matches exact keys and dot-segment wildcards without crossing prefixes", () => {
    expect(permissionMatches("*", "anything.at.all")).toBe(true);
    expect(permissionMatches("planner.healthcare.access", "planner.healthcare.access")).toBe(
      true,
    );
    expect(permissionMatches("planner.healthcare.*", "planner.healthcare.step.site")).toBe(
      true,
    );
    expect(permissionMatches("planner.healthcare.*", "planner.healthcare")).toBe(
      false,
    );
    expect(permissionMatches("planner.healthcare.*", "planner.hospitality.access")).toBe(
      false,
    );
    expect(permissionMatches("planner.*", "planner.healthcare.access")).toBe(
      true,
    );
    expect(permissionMatches("admin.plans.*", "admin.plans.read")).toBe(true);
    expect(permissionMatches("admin.plans.*", "admin.plans.read.extra")).toBe(
      true,
    );
    expect(permissionMatches("admin.plans.*", "admin.overview.read")).toBe(
      false,
    );

    expect(hasPermission(["planner.healthcare.access"], "planner.healthcare.access")).toBe(
      true,
    );
    expect(hasPermission(["*"], "future.permission")).toBe(true);
    expect(hasPermission(null, "planner.healthcare.access")).toBe(false);
    expect(hasPermission(undefined, "planner.healthcare.access")).toBe(false);
    expect(hasPermission(new Set(["account.read"]), "account.read")).toBe(true);
  });

  it("detects planner permissions and verticals", () => {
    expect(isPlannerPermission("planner.healthcare.step.site")).toBe(true);
    expect(isPlannerPermission("planner.universities.access")).toBe(true);
    expect(isPlannerPermission("planner.martian.access")).toBe(false);
    expect(isPlannerPermission("admin.plans.read")).toBe(false);
    expect(plannerVerticalForPermission("planner.healthcare.access")).toBe(
      "healthcare",
    );
    expect(plannerVerticalForPermission("planner.access")).toBeNull();
    expect(plannerVerticalForPermission("planner.martian.access")).toBeNull();
    expect(isPlannerCapability("planner.step.site")).toBe(true);
    expect(isPlannerCapability("admin.plans.read")).toBe(false);
    expect(isPlannerCapability("missing")).toBe(false);
  });

  it("identifies assignable permissions and rejects privileged or unknown keys", () => {
    expect(isAssignablePermission("planner.healthcare.access")).toBe(true);
    expect(isAssignablePermission("planner.healthcare.step.site")).toBe(true);
    expect(isAssignablePermission("admin.entity.rooms.delete")).toBe(true);
    expect(isAssignablePermission("admin.plans.update")).toBe(true);
    expect(isAssignablePermission("api.plans.pdf")).toBe(true);

    expect(isAssignablePermission("planner.healthcare.*")).toBe(true);
    expect(isAssignablePermission("admin.plans.*")).toBe(true);
    expect(isAssignablePermission("admin.*")).toBe(true);

    expect(isAssignablePermission("account.read")).toBe(false);
    expect(isAssignablePermission("admin.users.read")).toBe(false);
    expect(isAssignablePermission("admin.users.*")).toBe(false);
    expect(isAssignablePermission("admin.roles.update")).toBe(false);
    expect(isAssignablePermission("admin.roles.*")).toBe(false);
    expect(isAssignablePermission("planner.martian.access")).toBe(false);
    expect(isAssignablePermission("planner.access")).toBe(false);
    expect(isAssignablePermission("totally.made.up")).toBe(false);
  });

  it("normalizes overrides, filtering invalid keys and letting deny win", () => {
    expect(
      normalizeOverrides([
        { permission: "planner.healthcare.access", effect: "allow" },
        { permission: "planner.healthcare.access", effect: "deny" },
        { permission: "admin.overview.read", effect: "deny" },
        { permission: "account.read", effect: "allow" },
        { permission: "admin.users.read", effect: "deny" },
        { permission: "nonsense", effect: "deny" },
        { permission: "admin.plans.read", effect: "maybe" as never },
      ]),
    ).toEqual([
      { permission: "planner.healthcare.access", effect: "deny" },
      { permission: "admin.overview.read", effect: "deny" },
    ]);

    expect(
      normalizeOverrides([
        { permission: "admin.plans.read", effect: "deny" },
        { permission: "admin.plans.read", effect: "allow" },
      ]),
    ).toEqual([{ permission: "admin.plans.read", effect: "deny" }]);

    expect(normalizeOverrides(null)).toEqual([]);
    expect(normalizeOverrides(undefined)).toEqual([]);
  });
});

describe("resolveViewerPermissions", () => {
  it("hard-gates pending and suspended accounts regardless of role", () => {
    for (const status of ["pending", "suspended"] as const) {
      for (const role of ["planner", "reviewer", "admin", "super_admin"]) {
        expect(
          resolveViewerPermissions({
            role,
            status,
            verticals: PLANNER_VERTICAL_ORDER,
            roleCapabilities: { admin: ["admin.overview.read"] },
            overrides: [
              { permission: "admin.overview.read", effect: "allow" },
              { permission: "planner.healthcare.access", effect: "allow" },
            ],
          }),
        ).toEqual(["account.read"]);
      }
    }
  });

  it("gives active super admins the wildcard permission", () => {
    expect(
      resolveViewerPermissions({
        role: "super_admin",
        status: "active",
        verticals: [],
      }),
    ).toEqual(["*"]);
  });

  it("grants default planner capabilities only inside granted verticals", () => {
    const permissions = resolveViewerPermissions({
      role: "planner",
      status: "active",
      verticals: ["healthcare"],
    });
    expect(permissions).toContain("planner.healthcare.access");
    expect(permissions).toContain("planner.healthcare.step.site");
    expect(permissions).toContain("planner.healthcare.action.save");
    expect(permissions).toContain("planner.healthcare.summary.capacity");
    expect(permissions).toContain("planner.healthcare.action-plan.edit");
    expect(permissions).toContain("api.plans.pdf");
    expect(permissions).toContain("account.read");
    expect(
      permissions.some(
        (permission) =>
          permission.startsWith("planner.hospitality.") ||
          permission.startsWith("planner.universities."),
      ),
    ).toBe(false);

    expect(
      resolveViewerPermissions({
        role: "planner",
        status: "active",
        verticals: [],
      }).sort(),
    ).toEqual(["account.read", "api.plans.pdf"]);

    // Unknown role falls back to planner; unknown verticals are ignored.
    const fallback = resolveViewerPermissions({
      role: "intern",
      status: "active",
      verticals: ["healthcare", "lab"],
    });
    expect(fallback).toContain("planner.healthcare.access");
    expect(fallback).not.toContain("planner.lab.access");

    // Super admin overrides cannot sneak into a planner role template.
    const tampered = resolveViewerPermissions({
      role: "planner",
      status: "active",
      verticals: ["healthcare"],
      roleCapabilities: {
        planner: ["planner.access", "admin.users.read", "admin.users.update"],
      },
    });
    expect(tampered).not.toContain("admin.users.read");
    expect(tampered).not.toContain("admin.users.update");
    expect(tampered).toContain("planner.healthcare.access");
    expect(tampered).not.toContain("planner.healthcare.step.site");
  });

  it("gives admins dashboard capabilities without planner or super-admin access", () => {
    const permissions = resolveViewerPermissions({
      role: "admin",
      status: "active",
      verticals: ["healthcare"],
    });
    expect(permissions).toContain("admin.overview.read");
    expect(permissions).toContain("admin.entity.rooms.update");
    expect(permissions).toContain("api.plans.pdf");
    expect(permissions).toContain("account.read");
    expect(permissions).not.toContain("admin.users.read");
    expect(permissions).not.toContain("admin.roles.update");
    expect(permissions).not.toContain("planner.healthcare.access");
  });

  it("applies allow and deny overrides with deny winning", () => {
    const permissions = resolveViewerPermissions({
      role: "planner",
      status: "active",
      verticals: ["healthcare"],
      overrides: [
        { permission: "planner.healthcare.step.rooms.edit", effect: "deny" },
        { permission: "planner.healthcare.action.save", effect: "deny" },
        { permission: "planner.healthcare.action.save", effect: "allow" },
        { permission: "admin.overview.read", effect: "allow" },
        // Planner override outside granted verticals is ignored.
        { permission: "planner.hospitality.access", effect: "allow" },
        // Always-granted account.read cannot be denied.
        { permission: "account.read", effect: "deny" },
      ],
    });

    expect(permissions).not.toContain("planner.healthcare.step.rooms.edit");
    expect(permissions).not.toContain("planner.healthcare.action.save");
    expect(permissions).toContain("planner.healthcare.step.site.edit");
    expect(permissions).toContain("admin.overview.read");
    expect(permissions).not.toContain("planner.hospitality.access");
    expect(permissions).toContain("account.read");
  });

  it("regards stored planner permissions as ineligible when the vertical is revoked", () => {
    const permissions = resolveViewerPermissions({
      role: "planner",
      status: "active",
      verticals: [],
      overrides: [{ permission: "planner.healthcare.access", effect: "allow" }],
    });
    expect([...permissions].sort()).toEqual(["account.read", "api.plans.pdf"]);
  });

  it("supports wildcard deny overrides and ignores non-assignable overrides", () => {
    const permissions = resolveViewerPermissions({
      role: "planner",
      status: "active",
      verticals: ["healthcare"],
      overrides: [
        { permission: "planner.healthcare.summary.*", effect: "deny" },
        { permission: "admin.users.read", effect: "allow" },
        { permission: "not.real", effect: "allow" },
      ],
    });
    expect(permissions.some((key) => key.startsWith("planner.healthcare.summary."))).toBe(
      false,
    );
    expect(permissions).toContain("planner.healthcare.step.site");
    expect(permissions).not.toContain("admin.users.read");
  });

  it("falls back to code defaults when the role template map omits a role", () => {
    expect(
      resolveViewerPermissions({
        role: "reviewer",
        status: "active",
        verticals: ["healthcare"],
        roleCapabilities: {},
      }),
    ).toEqual(["account.read"]);

    expect(
      resolveViewerPermissions({
        role: "reviewer",
        status: "active",
        verticals: ["healthcare"],
        roleCapabilities: { reviewer: [] },
      }),
    ).toEqual(["account.read"]);

    const custom = resolveViewerPermissions({
      role: "reviewer",
      status: "active",
      verticals: ["healthcare"],
      roleCapabilities: { reviewer: ["planner.access"] },
      overrides: [{ permission: "planner.healthcare.step.site", effect: "allow" }],
    });
    expect(new Set(custom)).toEqual(
      new Set([
        "planner.healthcare.access",
        "planner.healthcare.step.site",
        "account.read",
      ]),
    );
  });

  it("exposes a default resolution helper", () => {
    expect(
      [...defaultViewerPermissions({ role: "planner", status: "active" })].sort(),
    ).toEqual(["account.read", "api.plans.pdf"]);
    expect(
      defaultViewerPermissions({
        role: "super_admin",
        status: "active",
      }),
    ).toEqual(["*"]);
  });
});

describe("capability sections and planner capability map", () => {
  it("lists every capability once across labelled sections", () => {
    const sections = getCapabilitySections();
    const ids = sections.flatMap((section) =>
      section.options.map((option) => option.id),
    );
    expect(ids.length).toBe(CAPABILITY_DEFINITIONS.length);
    expect(new Set(ids).size).toBe(ids.length);
    expect(sections.map((section) => section.id)).toContain("planner-access");
    expect(sections.map((section) => section.id)).toContain("admin-entity-rooms");
    expect(sections.map((section) => section.id)).toContain("general");
    const superAdmin = sections.find((section) => section.id === "admin-users");
    expect(superAdmin?.options.every((option) => option.superAdminOnly)).toBe(
      true,
    );
  });

  it("builds the per-vertical planner capability map from permissions", () => {
    const permissions = resolveViewerPermissions({
      role: "planner",
      status: "active",
      verticals: ["healthcare"],
      overrides: [
        { permission: "planner.healthcare.step.site.edit", effect: "deny" },
        { permission: "planner.healthcare.action.reset", effect: "deny" },
        { permission: "planner.healthcare.summary.costs", effect: "deny" },
      ],
    });
    const caps = getPlannerCapabilities(permissions, "healthcare");
    expect(caps.access).toBe(true);
    expect(caps.steps.site).toBe(true);
    expect(caps.edit.site).toBe(false);
    expect(caps.edit.floors).toBe(true);
    expect(caps.edit.roomsAdd).toBe(true);
    expect(caps.edit.roomsRemove).toBe(true);
    expect(caps.summary.capacity).toBe(true);
    expect(caps.summary.costs).toBe(false);
    expect(caps.actions.save).toBe(true);
    expect(caps.actions.reset).toBe(false);
    expect(caps.actionPlanEdit).toBe(true);
    expect(caps.actionPlanExport).toBe(true);

    const other = getPlannerCapabilities(permissions, "hospitality");
    expect(other.access).toBe(false);
    expect(other.steps.site).toBe(false);
    expect(other.edit.site).toBe(false);
    expect(other.actions.save).toBe(false);

    const wildcard = getPlannerCapabilities(["*"], "universities");
    expect(wildcard).toEqual(allPlannerCapabilities());
  });

  it("exposes full and read-only capability maps with consistent keys", () => {
    const full = allPlannerCapabilities();
    const readOnly = readOnlyPlannerCapabilities();
    expect(Object.keys(full.steps)).toEqual([...PLANNER_STEP_ROUTE_IDS]);
    expect(Object.keys(full.summary)).toEqual([...PLANNER_SUMMARY_TAB_IDS]);
    expect(Object.keys(full.actions)).toEqual([...PLANNER_ACTION_ROUTE_IDS]);
    expect(Object.keys(full.edit)).toEqual([
      "site",
      "floors",
      "rooms",
      "roomsAdd",
      "roomsRemove",
      "staffing",
      "fitout",
    ]);

    expect(Object.values(full.steps).every(Boolean)).toBe(true);
    expect(Object.values(full.summary).every(Boolean)).toBe(true);
    expect(Object.values(full.actions).every(Boolean)).toBe(true);
    expect(Object.values(full.edit).every(Boolean)).toBe(true);
    expect(full.actionPlanEdit).toBe(true);
    expect(full.actionPlanExport).toBe(true);

    expect(Object.values(readOnly.steps).every(Boolean)).toBe(true);
    expect(Object.values(readOnly.summary).every(Boolean)).toBe(true);
    expect(Object.values(readOnly.actions).every((value) => !value)).toBe(true);
    expect(Object.values(readOnly.edit).every((value) => !value)).toBe(true);
    expect(readOnly.actionPlanEdit).toBe(false);
    expect(readOnly.actionPlanExport).toBe(false);

    for (const step of PLANNER_STEP_ROUTE_IDS) {
      expect(PLANNER_STEP_LABELS[step]).toBeTruthy();
      // All planner capability keys resolve inside each vertical.
      expect(
        getPlannerCapabilities(["*"], "healthcare").steps[step],
      ).toBe(true);
      expect(getPlannerRouteId("healthcare")).toBe("planner.healthcare");
      expect(getPlannerStepRouteId("healthcare", step)).toBe(
        `planner.healthcare.step.${step}`,
      );
      expect(getPlannerSummaryRouteId("healthcare", "capacity")).toBe(
        "planner.healthcare.summary.capacity",
      );
      expect(getPlannerActionRouteId("healthcare", "save")).toBe(
        "planner.healthcare.action.save",
      );
    }
  });
});
