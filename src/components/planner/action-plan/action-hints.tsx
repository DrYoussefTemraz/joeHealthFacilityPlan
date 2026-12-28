"use client";

import type { ActionHint } from "@/lib/planner";

type ActionHintsProps = {
  hints: ActionHint[];
  readOnly?: boolean;
  onInsert: (hint: ActionHint) => void;
};

export function ActionHints({
  hints,
  readOnly = false,
  onInsert,
}: ActionHintsProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <h3 className="text-sm font-semibold">Suggested from your plan</h3>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        Insert a hint as a process shape, then reword or reposition it.
      </p>

      {hints.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-border bg-muted/50 p-3 text-xs text-muted-foreground">
          No suggestions right now — the main planning steps are covered.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {hints.map((hint) => (
            <li key={hint.id}>
              <button
                type="button"
                disabled={readOnly}
                onClick={() => onInsert(hint)}
                className="group flex w-full items-start gap-2 rounded-xl border border-border bg-background p-3 text-left outline-none transition-colors hover:border-brand focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:border-border"
              >
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand"
                >
                  +
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold">
                    {hint.title}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-muted-foreground">
                    {hint.detail}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
