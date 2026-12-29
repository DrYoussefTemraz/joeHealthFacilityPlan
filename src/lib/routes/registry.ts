import type { IconName, PlannerVertical } from "@/lib/types";

import { ADMIN_ENTITY_KEYS } from "@/lib/admin/keys";
import { PLANNER_VERTICAL_ORDER, plannerVerticals } from "@/lib/planner-verticals";

export type AppRouteKind =
  | "page"
  | "api"
  | "action"
  | "planner-step"
  | "admin-entity";

export type SiteNavGroup = "site" | "planner";

export type AppRouteNav = {
  label: string;
  /** Optional footer wording when it differs from the header label. */
  footerLabel?: string;
  group?: SiteNavGroup;
  icon?: IconName;
  order: number;
  hidden?: boolean;
};

export type AppRouteDefinition = {
  /** Stable unique identifier used by navigation, permissions and tests. */
  id: string;
  /** Canonical URL path pattern, hash route or action URI. Unique in the registry. */
  pattern: string;
  kind: AppRouteKind;
  parentId?: string;
  /** Stable permission key; roles map to these keys later. */
  permission: string;
  /**
   * True when the route is available without authentication/permission
   * checks. Permission-scoped areas (planners, admin, APIs) are false and
   * deny by default without a permission context (see `src/lib/routes/access.ts`).
   */
  public: boolean;
  /** Canonical route id when this entry is a legacy URL redirect. */
  redirectTo?: string;
  nav?: AppRouteNav;
};

export type PlannerStepRouteId =
  | "site"
  | "floors"
  | "rooms"
  | "staffing"
  | "fitout"
  | "review";

export type PlannerSummaryTabId =
  | "capacity"
  | "costs"
  | "services"
  | "hr"
  | "design"
  | "ipc"
  | "specialties"
  | "accessibility"
  | "glossary";

export type PlannerActionRouteId =
  | "save"
  | "complete"
  | "export-pdf"
  | "reset"
  | "load-example";

export const PLANNER_STEP_ROUTE_IDS: PlannerStepRouteId[] = [
  "site",
  "floors",
  "rooms",
  "staffing",
  "fitout",
  "review",
];

export const PLANNER_SUMMARY_TAB_IDS: PlannerSummaryTabId[] = [
  "capacity",
  "costs",
  "services",
  "hr",
  "design",
  "ipc",
  "specialties",
  "accessibility",
  "glossary",
];

export const PLANNER_ACTION_ROUTE_IDS: PlannerActionRouteId[] = [
  "save",
  "complete",
  "export-pdf",
  "reset",
  "load-example",
];

/**
 * Every planner vertical owns a sibling URL prefix and its own permission
 * namespace. Do not nest one vertical under another vertical's path: access to
 * the hospital planner must never imply access to hotel or university child
 * routes.
 */
const PLANNER_ROUTE_IDS: Record<PlannerVertical, string> = {
  healthcare: "planner.healthcare",
  hospitality: "planner.hospitality",
  universities: "planner.universities",
};

export const PLANNER_LEGACY_ROUTE_ID = "planner.legacy";

const PLANNER_NAV_META: Record<
  PlannerVertical,
  { icon: IconName; order: number }
> = {
  healthcare: { icon: "hospital", order: 20 },
  hospitality: { icon: "hotel", order: 30 },
  universities: { icon: "university", order: 40 },
};

function isKnownPlannerVertical(value: string): value is PlannerVertical {
  return (PLANNER_VERTICAL_ORDER as string[]).includes(value);
}

function plannerVerticalRoutes(): AppRouteDefinition[] {
  return PLANNER_VERTICAL_ORDER.map((vertical) => {
    const content = plannerVerticals[vertical];
    const nav = PLANNER_NAV_META[vertical];

    return {
      id: getPlannerRouteId(vertical),
      pattern: content.href,
      kind: "page",
      permission: `planner.${vertical}.access`,
      public: false,
      nav: {
        label: content.label,
        group: "planner",
        icon: nav.icon,
        order: nav.order,
      },
    };
  });
}

function plannerChildRoutes(): AppRouteDefinition[] {
  const routes: AppRouteDefinition[] = [];

  for (const vertical of PLANNER_VERTICAL_ORDER) {
    const parentId = getPlannerRouteId(vertical);
    const href = plannerVerticals[vertical].href;
    const permissionBase = `planner.${vertical}`;

    for (const step of PLANNER_STEP_ROUTE_IDS) {
      routes.push({
        id: getPlannerStepRouteId(vertical, step),
        pattern: `${href}/${step}`,
        kind: "planner-step",
        parentId,
        permission: `${permissionBase}.step.${step}`,
        public: false,
      });
    }

    for (const tab of PLANNER_SUMMARY_TAB_IDS) {
      routes.push({
        id: getPlannerSummaryRouteId(vertical, tab),
        pattern: `${href}#summary/${tab}`,
        kind: "action",
        parentId,
        permission: `${permissionBase}.summary.${tab}`,
        public: false,
      });
    }

    for (const action of PLANNER_ACTION_ROUTE_IDS) {
      routes.push({
        id: getPlannerActionRouteId(vertical, action),
        pattern: `action:planner/${vertical}/${action}`,
        kind: "action",
        parentId,
        permission: `${permissionBase}.action.${action}`,
        public: false,
      });
    }
  }

  return routes;
}

function adminEntityRoutes(): AppRouteDefinition[] {
  const routes: AppRouteDefinition[] = [];

  for (const key of ADMIN_ENTITY_KEYS) {
    const baseId = `admin.entity.${key}`;
    const permissionBase = `admin.entity.${key}`;

    routes.push(
      {
        id: baseId,
        pattern: `/admin/${key}`,
        kind: "admin-entity",
        parentId: "admin.overview",
        permission: `${permissionBase}.read`,
        public: false,
      },
      {
        id: `${baseId}.new`,
        pattern: `/admin/${key}/new`,
        kind: "admin-entity",
        parentId: baseId,
        permission: `${permissionBase}.create`,
        public: false,
      },
      {
        id: `${baseId}.edit`,
        pattern: `/admin/${key}/[id]`,
        kind: "admin-entity",
        parentId: baseId,
        permission: `${permissionBase}.update`,
        public: false,
      },
      {
        id: `${baseId}.save`,
        pattern: `action:admin/${key}/save`,
        kind: "action",
        parentId: baseId,
        permission: `${permissionBase}.update`,
        public: false,
      },
      {
        id: `${baseId}.delete`,
        pattern: `action:admin/${key}/delete`,
        kind: "action",
        parentId: baseId,
        permission: `${permissionBase}.delete`,
        public: false,
      },
    );
  }

  return routes;
}

export const APP_ROUTES: AppRouteDefinition[] = [
  // Public site and navigation.
  {
    id: "public.home",
    pattern: "/",
    kind: "page",
    permission: "public.home.read",
    public: true,
  },
  {
    id: "public.home.roadmap",
    pattern: "/#roadmap",
    kind: "page",
    parentId: "public.home",
    permission: "public.home.read",
    public: true,
    nav: {
      label: "Roadmap",
      footerLabel: "Capital roadmap",
      group: "site",
      icon: "map",
      order: 50,
    },
  },
  {
    id: "public.facilities",
    pattern: "/facilities",
    kind: "page",
    permission: "public.facilities.read",
    public: true,
    nav: {
      label: "Facilities",
      group: "site",
      icon: "building",
      order: 10,
    },
  },
  {
    id: "public.facility.detail",
    pattern: "/facilities/[slug]",
    kind: "page",
    parentId: "public.facilities",
    permission: "public.facilities.read",
    public: true,
  },
  {
    id: "public.support",
    pattern: "/support",
    kind: "page",
    permission: "public.support.read",
    public: true,
    nav: {
      label: "Support",
      group: "site",
      icon: "wrench",
      order: 55,
    },
  },
  {
    id: "public.support.submit",
    pattern: "action:support/submit",
    kind: "action",
    parentId: "public.support",
    permission: "public.support.submit",
    public: true,
  },
  {
    id: "public.contact",
    pattern: "/contact",
    kind: "page",
    permission: "public.contact.read",
    public: true,
    nav: {
      label: "Contact",
      group: "site",
      icon: "mail",
      order: 60,
    },
  },
  {
    id: "public.contact.submit",
    pattern: "action:contact/submit",
    kind: "action",
    parentId: "public.contact",
    permission: "public.contact.submit",
    public: true,
  },

  // Authentication and account routes.
  {
    id: "public.login",
    pattern: "/login",
    kind: "page",
    permission: "public.login.read",
    public: true,
  },
  {
    id: "public.signup",
    pattern: "/signup",
    kind: "page",
    permission: "public.signup.read",
    public: true,
  },
  {
    id: "public.invite",
    pattern: "/invite/[token]",
    kind: "page",
    permission: "public.invite.read",
    public: true,
  },
  {
    id: "public.auth.signup",
    pattern: "action:auth/signup",
    kind: "action",
    parentId: "public.signup",
    permission: "public.signup.submit",
    public: true,
  },
  {
    id: "public.auth.accept-invite",
    pattern: "action:auth/accept-invite",
    kind: "action",
    parentId: "public.invite",
    permission: "public.invite.accept",
    public: true,
  },
  {
    id: "api.auth",
    pattern: "/api/auth/[...nextauth]",
    kind: "api",
    permission: "public.auth",
    public: true,
  },
  {
    id: "public.forgot-password",
    pattern: "/forgot-password",
    kind: "page",
    parentId: "public.login",
    permission: "public.forgot-password.read",
    public: true,
  },
  {
    id: "public.auth.forgot-password",
    pattern: "action:auth/forgot-password",
    kind: "action",
    parentId: "public.forgot-password",
    permission: "public.forgot-password.submit",
    public: true,
  },
  {
    id: "public.reset-password",
    pattern: "/reset-password/[token]",
    kind: "page",
    parentId: "public.login",
    permission: "public.reset-password.read",
    public: true,
  },
  {
    id: "public.auth.reset-password",
    pattern: "action:auth/reset-password",
    kind: "action",
    parentId: "public.reset-password",
    permission: "public.reset-password.submit",
    public: true,
  },
  {
    id: "account",
    pattern: "/account",
    kind: "page",
    permission: "account.read",
    public: false,
  },
  {
    id: "account.change-password",
    pattern: "action:auth/change-password",
    kind: "action",
    parentId: "account",
    permission: "account.read",
    public: false,
  },
  {
    id: "account.pending",
    pattern: "/pending",
    kind: "page",
    parentId: "account",
    permission: "account.read",
    public: false,
  },
  {
    id: "account.signout",
    pattern: "action:auth/signout",
    kind: "action",
    parentId: "account",
    permission: "account.read",
    public: false,
  },

  // Planner verticals, their child steps/tabs/actions and the legacy redirect.
  ...plannerVerticalRoutes(),
  {
    id: PLANNER_LEGACY_ROUTE_ID,
    pattern: "/planner",
    kind: "page",
    permission: "planner.healthcare.access",
    public: false,
    redirectTo: "planner.healthcare",
  },
  ...plannerChildRoutes(),

  // PDF export API.
  {
    id: "api.plan.pdf",
    pattern: "/api/plans/[id]/pdf",
    kind: "api",
    permission: "api.plans.pdf",
    public: false,
  },

  // Private support screenshot downloads (admin-only).
  {
    id: "api.support.attachment",
    pattern: "/api/support-attachments/[id]",
    kind: "api",
    parentId: "admin.entity.support-requests",
    permission: "admin.entity.support-requests.read",
    public: false,
  },

  // Admin dashboard routes.
  {
    id: "admin.overview",
    pattern: "/admin",
    kind: "page",
    permission: "admin.overview.read",
    public: false,
  },
  {
    id: "admin.plans",
    pattern: "/admin/plans",
    kind: "page",
    parentId: "admin.overview",
    permission: "admin.plans.read",
    public: false,
  },
  {
    id: "admin.plan.detail",
    pattern: "/admin/plans/[id]",
    kind: "page",
    parentId: "admin.plans",
    permission: "admin.plans.read",
    public: false,
  },
  {
    id: "admin.plan.edit",
    pattern: "/admin/plans/[id]/edit",
    kind: "page",
    parentId: "admin.plan.detail",
    permission: "admin.plans.update",
    public: false,
  },
  {
    id: "admin.plan.save",
    pattern: "action:admin/plans/save",
    kind: "action",
    parentId: "admin.plans",
    permission: "admin.plans.update",
    public: false,
  },
  {
    id: "admin.plan.update-meta",
    pattern: "action:admin/plans/update-meta",
    kind: "action",
    parentId: "admin.plan.detail",
    permission: "admin.plans.update",
    public: false,
  },
  {
    id: "admin.plan.delete",
    pattern: "action:admin/plans/delete",
    kind: "action",
    parentId: "admin.plan.detail",
    permission: "admin.plans.delete",
    public: false,
  },

  // Super-admin user and invitation management.
  {
    id: "admin.users",
    pattern: "/admin/users",
    kind: "page",
    parentId: "admin.overview",
    permission: "admin.users.read",
    public: false,
  },
  {
    id: "admin.users.update",
    pattern: "action:admin/users/update",
    kind: "action",
    parentId: "admin.users",
    permission: "admin.users.update",
    public: false,
  },
  {
    id: "admin.users.invite",
    pattern: "action:admin/users/invite",
    kind: "action",
    parentId: "admin.users",
    permission: "admin.users.invite",
    public: false,
  },
  {
    id: "admin.users.revoke-invite",
    pattern: "action:admin/users/revoke-invite",
    kind: "action",
    parentId: "admin.users",
    permission: "admin.users.invite",
    public: false,
  },
  {
    id: "admin.users.reset-password",
    pattern: "action:admin/users/reset-password",
    kind: "action",
    parentId: "admin.users",
    permission: "admin.users.update",
    public: false,
  },
  {
    id: "admin.users.reset-request-link",
    pattern: "action:admin/users/reset-request-link",
    kind: "action",
    parentId: "admin.users",
    permission: "admin.users.update",
    public: false,
  },
  {
    id: "admin.users.dismiss-reset-request",
    pattern: "action:admin/users/dismiss-reset-request",
    kind: "action",
    parentId: "admin.users",
    permission: "admin.users.update",
    public: false,
  },
  {
    id: "admin.users.revoke-sessions",
    pattern: "action:admin/users/revoke-sessions",
    kind: "action",
    parentId: "admin.users",
    permission: "admin.users.update",
    public: false,
  },
  {
    id: "admin.roles",
    pattern: "/admin/roles",
    kind: "page",
    parentId: "admin.overview",
    permission: "admin.roles.read",
    public: false,
  },
  {
    id: "admin.roles.save",
    pattern: "action:admin/roles/save",
    kind: "action",
    parentId: "admin.roles",
    permission: "admin.roles.update",
    public: false,
  },
  {
    id: "admin.roles.reset",
    pattern: "action:admin/roles/reset",
    kind: "action",
    parentId: "admin.roles",
    permission: "admin.roles.update",
    public: false,
  },

  ...adminEntityRoutes(),
];

const ROUTE_BY_ID = new Map(APP_ROUTES.map((route) => [route.id, route]));
const ROUTE_BY_PATTERN = new Map(
  APP_ROUTES.map((route) => [route.pattern, route]),
);

export function getRouteById(routeId: string): AppRouteDefinition | null {
  return ROUTE_BY_ID.get(routeId) ?? null;
}

export function getRouteByPattern(pattern: string): AppRouteDefinition | null {
  return ROUTE_BY_PATTERN.get(pattern) ?? null;
}

export function getRoutesByKind(kind: AppRouteKind): AppRouteDefinition[] {
  return APP_ROUTES.filter((route) => route.kind === kind);
}

/** URL-bearing route patterns start with `/`. Action and feature patterns do not. */
export function isUrlRoute(route: AppRouteDefinition): boolean {
  return route.pattern.startsWith("/");
}

export function getRouteHref(routeId: string): string {
  const route = getRouteById(routeId);
  if (!route || !isUrlRoute(route)) {
    throw new Error(`Route "${routeId}" is not a URL route`);
  }
  return route.pattern;
}

/**
 * Planner verticals discovered from the route registry's top-level planner
 * page routes. User-management checkboxes, vertical validation and permission
 * grants use this list so a newly registered planner becomes grantable without
 * hard-coding it in auth code or the database schema.
 */
export function getPlannerVerticals(): PlannerVertical[] {
  const verticals: PlannerVertical[] = [];

  for (const route of APP_ROUTES) {
    if (
      route.kind !== "page" ||
      route.parentId ||
      route.id === PLANNER_LEGACY_ROUTE_ID ||
      !route.pattern.startsWith("/planner/")
    ) {
      continue;
    }

    const match = /^planner\.([^.]+)\.access$/.exec(route.permission);
    if (!match) {
      continue;
    }

    const vertical = match[1] as PlannerVertical;
    if (!verticals.includes(vertical)) {
      verticals.push(vertical);
    }
  }

  return verticals;
}

export function getPlannerRouteId(vertical: PlannerVertical | string): string {
  if (!isKnownPlannerVertical(vertical)) {
    throw new Error(`Unknown planner vertical "${vertical}"`);
  }
  return PLANNER_ROUTE_IDS[vertical];
}

export function getPlannerRouteHref(vertical: PlannerVertical | string): string {
  return getRouteHref(getPlannerRouteId(vertical));
}

/** Resolves a planner parent route id back to its vertical, for nav theming. */
export function getPlannerVerticalForRouteId(
  routeId: string | null | undefined,
): PlannerVertical | null {
  if (!routeId) {
    return null;
  }
  for (const vertical of PLANNER_VERTICAL_ORDER) {
    if (PLANNER_ROUTE_IDS[vertical] === routeId) {
      return vertical;
    }
  }
  return null;
}

export function getPlannerStepRouteId(
  vertical: PlannerVertical | string,
  step: PlannerStepRouteId,
): string {
  return `${getPlannerRouteId(vertical)}.step.${step}`;
}

export function getPlannerStepHref(
  vertical: PlannerVertical | string,
  step: PlannerStepRouteId,
): string {
  return getRouteHref(getPlannerStepRouteId(vertical, step));
}

/**
 * Resolves a concrete `/planner/<vertical>/<step>` pathname to its step id.
 * The planner root (`/planner/<vertical>`) is not a step path and returns null.
 */
export function getPlannerStepFromPathname(
  vertical: PlannerVertical | string,
  pathname: string,
): PlannerStepRouteId | null {
  const root = getPlannerRouteHref(vertical);
  const normalized =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

  if (!normalized.startsWith(`${root}/`)) {
    return null;
  }

  const candidate = normalized.slice(root.length + 1);
  return (PLANNER_STEP_ROUTE_IDS as string[]).includes(candidate)
    ? (candidate as PlannerStepRouteId)
    : null;
}

export function getPlannerSummaryRouteId(
  vertical: PlannerVertical | string,
  tab: PlannerSummaryTabId,
): string {
  return `${getPlannerRouteId(vertical)}.summary.${tab}`;
}

export function getPlannerActionRouteId(
  vertical: PlannerVertical | string,
  action: PlannerActionRouteId,
): string {
  return `${getPlannerRouteId(vertical)}.action.${action}`;
}

export function getAdminEntityRouteId(
  key: string,
  view: "list" | "new" | "edit" | "save" | "delete" = "list",
): string {
  const base = `admin.entity.${key}`;
  if (view === "list") {
    return base;
  }
  return `${base}.${view}`;
}

export function getAdminEntityNavRoutes(): AppRouteDefinition[] {
  return ADMIN_ENTITY_KEYS.map((key) =>
    getRouteById(getAdminEntityRouteId(key)),
  ).filter((route): route is AppRouteDefinition => route !== null);
}

export type SiteNavItem = {
  routeId: string;
  href: string;
  label: string;
  icon?: IconName;
};

export function getSiteNavItems(options?: {
  footer?: boolean;
  includeHidden?: boolean;
  group?: SiteNavGroup;
}): SiteNavItem[] {
  return APP_ROUTES.filter(
    (route) =>
      route.nav &&
      isUrlRoute(route) &&
      !route.redirectTo &&
      (options?.includeHidden || !route.nav.hidden) &&
      (options?.group === undefined || route.nav.group === options.group),
  )
    .sort((a, b) => (a.nav?.order ?? 0) - (b.nav?.order ?? 0))
    .map((route) => ({
      routeId: route.id,
      href: route.pattern,
      label:
        options?.footer && route.nav?.footerLabel
          ? route.nav.footerLabel
          : (route.nav?.label ?? route.id),
      icon: route.nav?.icon,
    }));
}

function splitPattern(pattern: string): { path: string; hash?: string } {
  const hashIndex = pattern.indexOf("#");
  if (hashIndex === -1) {
    return { path: pattern };
  }
  return {
    path: pattern.slice(0, hashIndex) || "/",
    hash: pattern.slice(hashIndex),
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function patternToRegExp(pathPattern: string): RegExp {
  const normalized =
    pathPattern.length > 1 && pathPattern.endsWith("/")
      ? pathPattern.slice(0, -1)
      : pathPattern;

  const source = normalized
    .split("/")
    .map((segment) => {
      if (/^\[[^\]]+\]$/.test(segment)) {
        return "[^/]+";
      }
      return escapeRegExp(segment);
    })
    .join("/");

  return new RegExp(`^${source || "/"}$`);
}

function normalizePath(pathname: string): string {
  const withoutQuery = pathname.split("?")[0] || "/";
  if (withoutQuery.length > 1 && withoutQuery.endsWith("/")) {
    return withoutQuery.slice(0, -1);
  }
  return withoutQuery;
}

/**
 * Finds the canonical URL route for a concrete pathname. Static routes win
 * over dynamic patterns with the same specificity. Hash-anchored child routes
 * are excluded because they describe features inside a page, not paths.
 */
export function matchRoutePath(pathname: string): AppRouteDefinition | null {
  const normalized = normalizePath(pathname);
  const matches: AppRouteDefinition[] = [];

  for (const route of APP_ROUTES) {
    if (!isUrlRoute(route) || route.pattern.includes("#")) {
      continue;
    }
    const { path } = splitPattern(route.pattern);
    if (patternToRegExp(path).test(normalized)) {
      matches.push(route);
    }
  }

  if (matches.length === 0) {
    return null;
  }

  return matches.sort((a, b) => {
    const aDynamic = a.pattern.includes("[") ? 1 : 0;
    const bDynamic = b.pattern.includes("[") ? 1 : 0;
    if (aDynamic !== bDynamic) {
      return aDynamic - bDynamic;
    }
    return b.pattern.length - a.pattern.length;
  })[0];
}

export function matchRoutePattern(
  pattern: string,
  pathname: string,
): boolean {
  if (!pattern.startsWith("/") || pattern.includes("#")) {
    return false;
  }
  const { path } = splitPattern(pattern);
  return patternToRegExp(path).test(normalizePath(pathname));
}

/**
 * Active-state rule for navigation links. Hash links are never marked active,
 * matching the existing site header/footer behaviour.
 */
export function isRouteActiveForPath(
  routeId: string,
  pathname: string,
): boolean {
  const route = getRouteById(routeId);
  if (!route || !isUrlRoute(route) || route.pattern.includes("#")) {
    return false;
  }
  const normalized = normalizePath(pathname);
  const patternPath = splitPattern(route.pattern).path;
  if (patternPath === "/") {
    return normalized === "/";
  }
  if (route.pattern.includes("[")) {
    return patternToRegExp(patternPath).test(normalized);
  }
  return (
    normalized === patternPath || normalized.startsWith(`${patternPath}/`)
  );
}

export function getActiveNavRouteId(pathname: string): string | null {
  const matched = matchRoutePath(pathname);
  if (matched?.redirectTo) {
    const target = getRouteById(matched.redirectTo);
    return target?.nav ? target.id : null;
  }

  let active: SiteNavItem | null = null;

  for (const item of getSiteNavItems()) {
    if (!isRouteActiveForPath(item.routeId, pathname)) {
      continue;
    }
    if (!active || item.href.length > active.href.length) {
      active = item;
    }
  }

  return active?.routeId ?? null;
}

export type RouteRegistryIssue = {
  type:
    | "duplicate-id"
    | "duplicate-pattern"
    | "missing-permission"
    | "missing-parent"
    | "missing-redirect-target";
  value: string;
};

/**
 * Structural invariants checked in tests and available to future generators.
 * Permissions may intentionally be shared by a page and its action (for
 * example planner solution access), so only IDs and patterns must be unique.
 */
export function validateRouteRegistry(
  routes: AppRouteDefinition[] = APP_ROUTES,
): RouteRegistryIssue[] {
  const issues: RouteRegistryIssue[] = [];
  const ids = new Set<string>();
  const patterns = new Set<string>();
  const knownIds = new Set(routes.map((route) => route.id));

  for (const route of routes) {
    if (ids.has(route.id)) {
      issues.push({ type: "duplicate-id", value: route.id });
    }
    ids.add(route.id);

    if (patterns.has(route.pattern)) {
      issues.push({ type: "duplicate-pattern", value: route.pattern });
    }
    patterns.add(route.pattern);

    if (!route.permission.trim()) {
      issues.push({ type: "missing-permission", value: route.id });
    }

    if (route.parentId && !knownIds.has(route.parentId)) {
      issues.push({ type: "missing-parent", value: route.id });
    }

    if (route.redirectTo && !knownIds.has(route.redirectTo)) {
      issues.push({ type: "missing-redirect-target", value: route.id });
    }
  }

  return issues;
}
