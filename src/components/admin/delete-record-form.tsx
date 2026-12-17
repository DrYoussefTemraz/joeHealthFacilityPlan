"use client";

import { deleteRecordAction } from "@/app/admin/actions/record";

export function DeleteRecordForm({
  entityKey,
  id,
  label,
  requiresPassword = false,
  compact = false,
}: {
  entityKey: string;
  id: string;
  label: string;
  requiresPassword?: boolean;
  compact?: boolean;
}) {
  return (
    <form
      action={deleteRecordAction}
      className={compact ? "flex items-center justify-end gap-2" : "flex flex-wrap items-center gap-2"}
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
      {requiresPassword ? (
        <label className="sr-only" htmlFor={`delete-password-${entityKey}-${id}`}>
          Delete password
        </label>
      ) : null}
      {requiresPassword ? (
        <input
          id={`delete-password-${entityKey}-${id}`}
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
      ) : null}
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
