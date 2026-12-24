"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { getPlannerActionRouteId } from "@/lib/routes/registry";
import type { PlannerPlanMeta, PlannerVertical } from "@/lib/types";

import type { PlanPersistence, PlanSaveState } from "./hooks/use-plan-persistence";

type PlannerSaveBarProps = {
  vertical: PlannerVertical;
  mode: "planner" | "admin";
  persistence: PlanPersistence;
  onComplete: () => void;
};

const stateStyles: Record<
  PlanSaveState,
  { label: string; className: string; dotClassName: string }
> = {
  unsaved: {
    label: "Not saved yet",
    className: "bg-muted text-muted-foreground",
    dotClassName: "bg-muted-foreground",
  },
  dirty: {
    label: "Unsaved changes",
    className: "bg-warn-soft text-warn",
    dotClassName: "bg-warn",
  },
  saving: {
    label: "Saving to database…",
    className: "bg-brand-soft text-brand",
    dotClassName: "bg-brand animate-pulse",
  },
  saved: {
    label: "Saved to database",
    className: "bg-good-soft text-good",
    dotClassName: "bg-good",
  },
  error: {
    label: "Save failed",
    className: "bg-crit-soft text-crit",
    dotClassName: "bg-crit",
  },
  conflict: {
    label: "Update conflict",
    className: "bg-crit-soft text-crit",
    dotClassName: "bg-crit",
  },
};

function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) {
    return "";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(iso));
}

function metaDetail(meta: PlannerPlanMeta | null): string {
  if (!meta) {
    return "Changes are saved automatically to the database once you start editing.";
  }

  const editedBy =
    meta.lastEditedBy === "admin" ? "administrator" : "planner";
  const parts = [
    `Revision ${meta.revision}`,
    `last edited by ${editedBy} ${formatTimestamp(meta.updatedAt)} UTC`,
  ];

  if (meta.status === "completed" && meta.completedAt) {
    parts.push(`completed ${formatTimestamp(meta.completedAt)} UTC`);
  }

  return parts.join(" · ");
}

export function PlannerSaveBar({
  vertical,
  mode,
  persistence,
  onComplete,
}: PlannerSaveBarProps) {
  const {
    meta,
    saveState,
    errorMessage,
    conflict,
    pdfHref,
    canDownloadPdf,
    ownerName,
    ownerEmail,
    setOwnerName,
    setOwnerEmail,
    retrySave,
    loadLatest,
    saveAsCopy,
  } = persistence;

  const state = stateStyles[saveState];
  const isCompleted = meta?.status === "completed";
  const busy = saveState === "saving";

  return (
    <div className="space-y-3" aria-label="Database save status">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${state.className}`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${state.dotClassName}`}
              />
              {isCompleted && saveState === "saved" ? "Completed" : state.label}
            </span>
            {meta ? (
              <span className="text-xs text-muted-foreground">
                {metaDetail(meta)}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {mode === "admin"
              ? "Admin override mode: saving updates this plan and records you as the last editor."
              : "Autosaved to the database for this browser. Add owner details so the planning office can follow up."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {saveState === "error" ? (
            <Button variant="secondary" size="sm" onClick={retrySave}>
              Retry save
            </Button>
          ) : null}

          {mode === "planner" && !isCompleted ? (
            <Button
              size="sm"
              data-route-id={getPlannerActionRouteId(vertical, "complete")}
              onClick={onComplete}
              disabled={busy || saveState === "conflict"}
              title="Save the latest plan and mark it complete"
            >
              <Icon name="save" className="mr-1.5 size-4" />
              Save &amp; complete
            </Button>
          ) : null}

          {canDownloadPdf && pdfHref ? (
            <a
              href={pdfHref}
              download
              data-route-id={getPlannerActionRouteId(vertical, "export-pdf")}
              className="inline-flex items-center justify-center rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Icon name="download" className="mr-1.5 size-4" />
              Download PDF
            </a>
          ) : (
            <span
              aria-disabled="true"
              title={
                mode === "admin"
                  ? "The plan is not saved yet."
                  : "Save your latest changes before downloading the PDF."
              }
              className="inline-flex cursor-not-allowed items-center justify-center rounded-full border border-border bg-muted/40 px-3 py-1.5 text-xs font-semibold text-muted-foreground opacity-70"
            >
              <Icon name="download" className="mr-1.5 size-4" />
              Download PDF
            </span>
          )}
        </div>
      </div>

      {mode === "planner" ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block">
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Owner name (optional)
            </span>
            <input
              value={ownerName}
              onChange={(event) => setOwnerName(event.currentTarget.value)}
              placeholder="Prepared by"
              maxLength={160}
              className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-brand"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Owner email (optional)
            </span>
            <input
              type="email"
              value={ownerEmail}
              onChange={(event) => setOwnerEmail(event.currentTarget.value)}
              placeholder="name@organisation.com"
              maxLength={254}
              className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-brand"
            />
          </label>
        </div>
      ) : null}

      {errorMessage ? (
        <p
          role="alert"
          className="rounded-xl border border-crit/40 bg-crit-soft px-3 py-2 text-xs text-crit"
        >
          {errorMessage}
        </p>
      ) : null}

      {conflict && saveState === "conflict" ? (
        <div
          role="alert"
          className="rounded-xl border border-crit/40 bg-crit-soft/70 p-3 text-xs text-crit"
        >
          <p className="font-semibold">{conflict.message}</p>
          <p className="mt-1">
            Latest saved revision: {conflict.latest.revision} · last edited by{" "}
            {conflict.latest.lastEditedBy === "admin"
              ? "administrator"
              : "planner"}{" "}
            {formatTimestamp(conflict.latest.updatedAt)} UTC
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={loadLatest}>
              Load latest version
            </Button>
            {mode === "planner" ? (
              <Button size="sm" onClick={() => void saveAsCopy()}>
                Save my work as a copy
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {meta?.adminNotes ? (
        <div className="rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Admin notes: </span>
          {meta.adminNotes}
        </div>
      ) : null}
    </div>
  );
}
