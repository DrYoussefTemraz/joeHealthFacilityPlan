import {
  getRouteById,
  type AppRouteDefinition,
} from "./registry";

/**
 * Permission access contract. Protected routes deny by default: callers must
 * supply the current actor's permission context (see `viewerAccessContext` in
 * `src/lib/auth/roles.ts`). Public routes remain accessible without a context.
 */
export type RouteAccessContext = {
  /**
   * Permission keys granted to the current actor. Supports `*` (everything)
   * and dot-segment wildcards such as `planner.healthcare.*` or
   * `admin.entity.rooms.*`. Granting one planner vertical never matches
   * another vertical's namespace.
   */
  permissions?: ReadonlySet<string> | readonly string[];
  /** Optional override for custom policy evaluation. */
  hasPermission?: (
    permission: string,
    route: AppRouteDefinition | null,
  ) => boolean;
};

export class RouteAccessError extends Error {
  readonly routeId: string;
  readonly permission: string | null;

  constructor(routeId: string, permission: string | null) {
    super(
      permission
        ? `Access to route "${routeId}" requires permission "${permission}"`
        : `Unknown route "${routeId}"`,
    );
    this.name = "RouteAccessError";
    this.routeId = routeId;
    this.permission = permission;
  }
}

/**
 * Matches a granted permission against a required key. Dot boundaries keep
 * `planner.healthcare.*` from matching `planner.hospitality.*`.
 */
export function permissionMatches(
  granted: string,
  required: string,
): boolean {
  if (granted === "*" || granted === required) {
    return true;
  }
  if (granted.endsWith(".*")) {
    const prefix = granted.slice(0, -2);
    return required.startsWith(`${prefix}.`);
  }
  return false;
}

function hasPermissionInSet(
  permissions: ReadonlySet<string> | readonly string[],
  permission: string,
): boolean {
  for (const granted of permissions) {
    if (permissionMatches(granted, permission)) {
      return true;
    }
  }
  return false;
}

export function canAccessRoute(
  routeId: string,
  context?: RouteAccessContext | null,
): boolean {
  const route = getRouteById(routeId);
  if (!route) {
    return false;
  }
  if (route.public) {
    return true;
  }
  if (!context) {
    // Deny by default when no permission context was supplied.
    return false;
  }
  if (context.hasPermission) {
    return context.hasPermission(route.permission, route);
  }
  if (context.permissions) {
    return hasPermissionInSet(context.permissions, route.permission);
  }
  // A context without a permission set has no grants.
  return false;
}

export function canAccessPermission(
  permission: string,
  context?: RouteAccessContext | null,
): boolean {
  if (!context) {
    return false;
  }
  if (context.hasPermission) {
    return context.hasPermission(permission, null);
  }
  if (context.permissions) {
    return hasPermissionInSet(context.permissions, permission);
  }
  return false;
}

/** Server-side guard for layouts, pages, route handlers and Server Actions. */
export function requireRouteAccess(
  routeId: string,
  context?: RouteAccessContext | null,
): void {
  if (!canAccessRoute(routeId, context)) {
    const route = getRouteById(routeId);
    throw new RouteAccessError(routeId, route?.permission ?? null);
  }
}

/** Server-side guard for a specific permission (for actions that are not routes). */
export function requirePermission(
  permission: string,
  context?: RouteAccessContext | null,
): void {
  if (!canAccessPermission(permission, context)) {
    throw new RouteAccessError(permission, permission);
  }
}

export function filterAccessibleRoutes<T extends { id: string }>(
  routes: readonly T[],
  context?: RouteAccessContext | null,
): T[] {
  return routes.filter((route) => canAccessRoute(route.id, context));
}
