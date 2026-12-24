"use client";

import { deleteAdminPlanAction } from "@/app/admin/actions/plans";

export function DeletePlanForm({
  id,
  label,
  returnTo = "/admin/plans",
  compact = false,
}: {
  id: string;
  label: string;
  returnTo?: string;
  compact?: boolean;
}) {
  return (
    <form
      action={deleteAdminPlanAction}
      className={
        compact
          ? "flex items-center justify-end gap-2"
          : "flex flex-wrap items-center gap-2"
      }
      onSubmit={(event) => {
        const confirmed = window.confirm(
          `Delete saved plan "${label}"? This cannot be undone.`,
        );

        if (!confirmed) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="__id" value={id} />
      <input type="hidden" name="__return" value={returnTo} />
      <label
        className="sr-only"
        htmlFor={`delete-plan-password-${id}`}
      >
        Delete password
      </label>
      <input
        id={`delete-plan-password-${id}`}
        name="__password"
        type="password"
        required
        autoComplete="off"
        placeholder="Delete password"
        className={
          compact
            ? "w-32 rounded-lg border border-input bg-background px-2 py-1 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand"
            : "w-44 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand"
        }
      />
      <button
        type="submit"
        className={
          compact
            ? "text-xs font-medium text-muted-foreground underline underline-offset-2 transition-colors hover:text-crit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            : "inline-flex items-center justify-center rounded-full border border-border px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:border-crit hover:text-crit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        }
      >
        Delete
      </button>
    </form>
  );
}
