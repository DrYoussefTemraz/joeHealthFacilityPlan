"use client";

import { deleteRecordAction } from "@/app/admin/actions/record";

export function DeleteRecordForm({
  entityKey,
  id,
  label,
  compact = false,
}: {
  entityKey: string;
  id: string;
  label: string;
  compact?: boolean;
}) {
  return (
    <form
      action={deleteRecordAction}
      onSubmit={(event) => {
        const confirmed = window.confirm(
          `Delete ${label}? This cannot be undone.`,
        );

        if (!confirmed) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="__entity" value={entityKey} />
      <input type="hidden" name="__id" value={id} />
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
