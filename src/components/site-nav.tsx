"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Icon } from "./icons";
import type { IconName } from "@/lib/types";

const navLinks: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/facilities", label: "Facilities", icon: "building" },
  { href: "/planner", label: "Hospital planner", icon: "hospital" },
  { href: "/planner/hotels", label: "Hotel planner", icon: "hotel" },
  {
    href: "/planner/universities",
    label: "University planner",
    icon: "university",
  },
  { href: "/#roadmap", label: "Roadmap", icon: "map" },
  { href: "/contact", label: "Contact", icon: "mail" },
];

function isActiveLink(pathname: string, href: string) {
  if (href.includes("#")) {
    return false;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

function useActiveHref() {
  const pathname = usePathname();

  return navLinks.reduce<string | null>((active, link) => {
    if (!isActiveLink(pathname, link.href)) {
      return active;
    }

    if (!active || link.href.length > active.length) {
      return link.href;
    }

    return active;
  }, null);
}

/** Centered pill navigation shown in the single-row header on wide screens. */
export function DesktopNav() {
  const activeHref = useActiveHref();

  return (
    <nav
      aria-label="Main"
      className="flex items-center gap-0.5 rounded-full border border-border/80 bg-card/70 p-1 text-[13px] font-medium shadow-sm backdrop-blur 2xl:gap-1"
    >
      {navLinks.map((link) => {
        const active = link.href === activeHref;

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand 2xl:px-2.5 ${
              active
                ? "bg-brand-soft text-brand ring-1 ring-brand/20"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon name={link.icon} className="size-3.5 shrink-0" />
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
export function CompactNav() {
  const activeHref = useActiveHref();

  return (
    <nav
      aria-label="Main"
      className="flex h-full items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {navLinks.map((link) => {
        const active = link.href === activeHref;

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
              active
                ? "bg-brand-soft text-brand ring-1 ring-brand/20"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon name={link.icon} className="size-3.5 shrink-0" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
