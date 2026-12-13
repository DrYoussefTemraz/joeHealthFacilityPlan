"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type AdminNavLink = {
  href: string;
  label: string;
};

export type AdminNavGroup = {
  group: string;
  links: AdminNavLink[];
};

function isActive(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminNav({ groups }: { groups: AdminNavGroup[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin sections" className="mt-2">
      <Link
        href="/admin"
        aria-current={isActive(pathname, "/admin") ? "page" : undefined}
        className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
          isActive(pathname, "/admin")
            ? "bg-brand-soft text-brand"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
      >
        Overview
      </Link>

      <div className="mt-4 space-y-4">
        {groups.map((group) => (
          <div key={group.group}>
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {group.group}
            </p>
            <ul className="space-y-0.5">
              {group.links.map((link) => {
                const active = isActive(pathname, link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={`block rounded-xl px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                        active
                          ? "bg-brand-soft font-medium text-brand"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <Link
          href="/"
          className="block rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          ← Back to site
        </Link>
      </div>
    </nav>
  );
}
