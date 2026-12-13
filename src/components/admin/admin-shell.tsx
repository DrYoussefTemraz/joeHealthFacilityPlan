import type { ReactNode } from "react";

import { adminNavGroups } from "@/lib/admin/registry";

import { AdminNav, type AdminNavGroup } from "./admin-nav";

const navGroups: AdminNavGroup[] = adminNavGroups.map((entry) => ({
  group: entry.group,
  links: entry.entities.map((entity) => ({
    href: `/admin/${entity.key}`,
    label: entity.label,
  })),
}));

export function AdminShell({ children }: { children: ReactNode }) {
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
