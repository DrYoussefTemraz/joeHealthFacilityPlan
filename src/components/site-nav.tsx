"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { canAccessRoute } from "@/lib/routes/access";
import {
  getActiveNavRouteId,
  getPlannerVerticalForRouteId,
  getSiteNavItems,
} from "@/lib/routes/registry";

import { Icon } from "./icons";

const navLinks = getSiteNavItems();

function useActiveRouteId() {
  const pathname = usePathname();

  return getActiveNavRouteId(pathname);
}

function visibleNavLinks(permissions: string[] | undefined) {
  if (!permissions) {
    return navLinks;
  }
  return navLinks.filter((link) =>
    canAccessRoute(link.routeId, { permissions }),
  );
}

/** Centered pill navigation shown in the single-row header on wide screens. */
export function DesktopNav({
  permissions,
}: {
  permissions?: string[];
} = {}) {
  const activeRouteId = useActiveRouteId();
  const links = visibleNavLinks(permissions);

  return (
    <nav
      aria-label="Main"
      className="flex items-center gap-0.5 rounded-full border border-border/80 bg-card/70 p-1 text-[13px] font-medium shadow-sm backdrop-blur 2xl:gap-1"
    >
      {links.map((link) => {
        const active = link.routeId === activeRouteId;
        const plannerVertical = active
          ? getPlannerVerticalForRouteId(link.routeId)
          : null;

        return (
          <Link
            key={link.routeId}
            href={link.href}
            aria-current={active ? "page" : undefined}
            data-planner-vertical={plannerVertical ?? undefined}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand 2xl:px-2.5 ${
              active
                ? "bg-brand-soft text-brand ring-1 ring-brand/20"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon name={link.icon ?? "arrow-right"} className="size-3.5 shrink-0" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Horizontal scrollable navigation strip shown under the brand row on screens
 * narrower than the desktop breakpoint. Every item stays on one line and the
 * row scrolls sideways instead of collapsing into a menu.
 */
export function CompactNav({
  permissions,
}: {
  permissions?: string[];
} = {}) {
  const activeRouteId = useActiveRouteId();
  const links = visibleNavLinks(permissions);

  return (
    <nav
      aria-label="Main"
      className="flex h-full items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {links.map((link) => {
        const active = link.routeId === activeRouteId;
        const plannerVertical = active
          ? getPlannerVerticalForRouteId(link.routeId)
          : null;

        return (
          <Link
            key={link.routeId}
            href={link.href}
            aria-current={active ? "page" : undefined}
            data-planner-vertical={plannerVertical ?? undefined}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
              active
                ? "bg-brand-soft text-brand ring-1 ring-brand/20"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon name={link.icon ?? "arrow-right"} className="size-3.5 shrink-0" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
