import type { ReactNode } from "react";

import { adminNavGroups } from "@/lib/admin/registry";
import { canAccessRoute } from "@/lib/routes/access";
import {
  getAdminEntityRouteId,
  getRouteById,
  getRouteHref,
} from "@/lib/routes/registry";

import { adminEntityIcons, adminGroupIcons } from "./admin-icons";
import { AdminNav, type AdminNavGroup } from "./admin-nav";

const plansRoute = getRouteById("admin.plans");
const usersRoute = getRouteById("admin.users");
const rolesRoute = getRouteById("admin.roles");

function routeAllowed(
  routeId: string,
  permissions: string[] | undefined,
): boolean {
  if (!permissions) {
    return true;
  }
  return canAccessRoute(routeId, { permissions });
}

export function buildAdminNavGroups(options: {
  canManageUsers: boolean;
  /** Effective viewer permissions; omitted in legacy callers shows all. */
  permissions?: string[];
}): AdminNavGroup[] {
  const groups: AdminNavGroup[] = [
    {
      group: "Saved plans",
      icon: "file-text",
      links:
        plansRoute && routeAllowed(plansRoute.id, options.permissions)
          ? [
              {
                routeId: plansRoute.id,
                href: plansRoute.pattern,
                label: "Planner plans",
                icon: "file-text",
              },
            ]
          : [],
    },
    ...adminNavGroups
      .map((entry) => ({
        group: entry.group,
        icon: adminGroupIcons[entry.group],
        links: entry.entities
          .map((entity) => {
            const routeId = getAdminEntityRouteId(entity.key);
            return {
              routeId,
              href: getRouteHref(routeId),
              label: entity.label,
              icon: adminEntityIcons[
                entity.key as keyof typeof adminEntityIcons
              ],
            };
          })
          .filter((link) => routeAllowed(link.routeId, options.permissions)),
      }))
      .filter((group) => group.links.length > 0),
  ];

  if (options.canManageUsers) {
    const links = [];
    if (usersRoute) {
      links.push({
        routeId: usersRoute.id,
        href: usersRoute.pattern,
        label: "Users & invitations",
        icon: "users" as const,
      });
    }
    if (rolesRoute) {
      links.push({
        routeId: rolesRoute.id,
        href: rolesRoute.pattern,
        label: "Role templates",
        icon: "shield" as const,
      });
    }
    if (links.length > 0) {
      groups.push({
        group: "Users & access",
        icon: "users",
        links,
      });
    }
  }

  return groups.filter((group) => group.links.length > 0);
}

export function AdminShell({
  children,
  canManageUsers = false,
  permissions,
}: {
  children: ReactNode;
  canManageUsers?: boolean;
  permissions?: string[];
}) {
  const navGroups = buildAdminNavGroups({ canManageUsers, permissions });

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-10">
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-card p-3">
            <div className="rounded-xl bg-muted/60 px-3 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                JoeHealthPlan
              </p>
              <p className="text-sm font-semibold text-foreground">
                Data dashboard
              </p>
            </div>
            <AdminNav groups={navGroups} />
          </div>
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
