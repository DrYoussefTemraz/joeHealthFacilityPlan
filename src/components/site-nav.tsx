"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { plannerVerticals } from "@/lib/planner-verticals";
import { canAccessRoute } from "@/lib/routes/access";
import {
  getActiveNavRouteId,
  getPlannerVerticalForRouteId,
  getSiteNavItems,
  type SiteNavItem,
} from "@/lib/routes/registry";

import { Icon } from "./icons";

const siteLinks = getSiteNavItems({ group: "site" });
const plannerLinks = getSiteNavItems({ group: "planner" });

function useActiveRouteId() {
  const pathname = usePathname();

  return getActiveNavRouteId(pathname);
}

function visibleLinks(
  links: SiteNavItem[],
  permissions: string[] | undefined,
) {
  if (!permissions) {
    return links;
  }
  return links.filter((link) =>
    canAccessRoute(link.routeId, { permissions }),
  );
}

function plannerLinkLabel(link: SiteNavItem) {
  const vertical = getPlannerVerticalForRouteId(link.routeId);
  return vertical
    ? plannerVerticals[vertical].theme.switcherLabel
    : link.label;
}

/** Centered pill navigation shown in the single-row header on wide screens. */
export function DesktopNav({
  permissions,
}: {
  permissions?: string[];
} = {}) {
  const activeRouteId = useActiveRouteId();
  const links = visibleLinks(siteLinks, permissions);

  return (
    <nav
      aria-label="Main"
      className="flex items-center gap-0.5 rounded-full border border-border/80 bg-card/70 p-1 text-[13px] font-medium shadow-sm backdrop-blur 2xl:gap-1"
    >
      {links.map((link) => {
        const active = link.routeId === activeRouteId;

        return (
          <Link
            key={link.routeId}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand 2xl:px-2.5 ${
              active
                ? "bg-brand-soft text-brand ring-1 ring-brand/20"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Permission-filtered planner section bar. Renders only the planner verticals
 * the viewer may open, and nothing at all when none are available.
 */
export function PlannerNav({
  permissions,
}: {
  permissions?: string[];
} = {}) {
  const activeRouteId = useActiveRouteId();
  const links = visibleLinks(plannerLinks, permissions);

  if (links.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Planner sections"
      className="flex min-w-0 items-center gap-2"
    >
      <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        Planners
      </span>
      <ul className="flex min-w-0 flex-wrap items-center gap-1">
        {links.map((link) => {
          const active = link.routeId === activeRouteId;
          const vertical = getPlannerVerticalForRouteId(link.routeId);

          return (
            <li key={link.routeId}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                data-planner-vertical={
                  active ? (vertical ?? undefined) : undefined
                }
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                  active
                    ? "bg-brand-soft text-brand ring-1 ring-brand/20"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon
                  name={link.icon ?? "arrow-right"}
                  className="size-3.5 shrink-0"
                />
                {plannerLinkLabel(link)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Disclosure navigation menu shown in the header below the desktop
 * breakpoint. The menu panel drops below the trigger instead of forcing the
 * header to scroll horizontally.
 */
export function CompactNav({
  permissions,
}: {
  permissions?: string[];
} = {}) {
  const pathname = usePathname();
  const activeRouteId = useActiveRouteId();
  const links = visibleLinks(siteLinks, permissions);
  const plannerItems = visibleLinks(plannerLinks, permissions);
  const [menuState, setMenuState] = useState({ pathname, open: false });
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // Close on route changes by deriving open state from the current pathname.
  if (menuState.pathname !== pathname) {
    setMenuState({ pathname, open: false });
  }
  const open = menuState.pathname === pathname && menuState.open;

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setMenuState({ pathname, open: false });
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuState({ pathname, open: false });
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, pathname]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setMenuState({ pathname, open: !open })}
        className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <Icon name={open ? "close" : "menu"} className="size-4" />
      </button>

      {open ? (
        <div
          id={menuId}
          className="absolute right-0 top-full z-50 mt-4 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border border-border bg-card p-2 shadow-lg"
        >
          <nav aria-label="Main">
            <ul className="flex flex-col gap-0.5">
              {links.map((link) => {
                const active = link.routeId === activeRouteId;

                return (
                  <li key={link.routeId}>
                    <Link
                      href={link.href}
                      onClick={() =>
                        setMenuState({ pathname, open: false })
                      }
                      aria-current={active ? "page" : undefined}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                        active
                          ? "bg-brand-soft text-brand ring-1 ring-brand/20"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <Icon
                        name={link.icon ?? "arrow-right"}
                        className="size-4 shrink-0"
                      />
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {plannerItems.length > 0 ? (
            <nav
              aria-label="Planner sections"
              className="mt-2 border-t border-border pt-2 md:hidden"
            >
              <p className="px-3 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Planners
              </p>
              <ul className="flex flex-col gap-0.5">
                {plannerItems.map((link) => {
                  const active = link.routeId === activeRouteId;
                  const vertical = getPlannerVerticalForRouteId(link.routeId);

                  return (
                    <li key={link.routeId}>
                      <Link
                        href={link.href}
                        onClick={() =>
                          setMenuState({ pathname, open: false })
                        }
                        aria-current={active ? "page" : undefined}
                        data-planner-vertical={
                          active ? (vertical ?? undefined) : undefined
                        }
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                          active
                            ? "bg-brand-soft text-brand ring-1 ring-brand/20"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        <Icon
                          name={link.icon ?? "arrow-right"}
                          className="size-4 shrink-0"
                        />
                        {plannerLinkLabel(link)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
