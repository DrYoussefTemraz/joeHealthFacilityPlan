import type { ReactNode } from "react";

import { Icon } from "@/components/icons";
import type { IconName } from "@/lib/types";

type SummaryCardProps = {
  title: string;
  icon?: IconName;
  action?: ReactNode;
  children: ReactNode;
};

export function SummaryCard({
  title,
  icon,
  action,
  children,
}: SummaryCardProps) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {icon ? (
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"
            >
              <Icon name={icon} className="size-4" />
            </span>
          ) : null}
          <h2 className="text-sm font-semibold">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
