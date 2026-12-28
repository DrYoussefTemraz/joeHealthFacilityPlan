import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { AdminBanner } from "@/components/admin/banner";
import { DeletePlanForm } from "@/components/admin/delete-plan-form";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/badge";
import { AdminListSkeleton } from "@/components/loading/route-skeletons";
import { DataTable, type DataTableRow } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import {
  listAdminPlans,
  plannerVerticalLabel,
} from "@/lib/admin/plans";
import { readPage, readParam, type AdminSearchParams } from "@/lib/admin/query";
import { requireAdminRoutePage } from "@/lib/auth/guards";
import { viewerCan } from "@/lib/auth/roles";
import { formatArea, formatCurrency } from "@/lib/format";

const PAGE_SIZE = 20;

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(iso));
}

function queryHref(params: {
  q: string;
  vertical: string;
  status: string;
  page: number;
}): string {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.vertical) search.set("vertical", params.vertical);
  if (params.status) search.set("status", params.status);
  if (params.page > 1) search.set("page", String(params.page));
  const value = search.toString();
  return value ? `/admin/plans?${value}` : "/admin/plans";
}

export default function AdminPlansPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  return (
    <Suspense fallback={<AdminListSkeleton />}>
      <AdminPlansContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminPlansContent({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await connection();
  const viewer = await requireAdminRoutePage("admin.plans", "/admin/plans");
  const canEdit = viewerCan(viewer, "admin.plans.update");
  const canDelete = viewerCan(viewer, "admin.plans.delete");
  const canPdf = viewerCan(viewer, "api.plans.pdf");

  const query = await searchParams;
  const q = readParam(query.q).slice(0, 200);
  const vertical = readParam(query.vertical);
  const status = readParam(query.status);
  const page = readPage(query.page);

  const { rows, total } = await listAdminPlans({
    q,
    vertical,
    status,
    page,
    pageSize: PAGE_SIZE,
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const saved = readParam(query.saved);
  const deleted = readParam(query.deleted);
  const error = readParam(query.error);
  const hasFilters = Boolean(q || vertical || status);

  const tableRows: DataTableRow[] = rows.map((row) => {
    const summary = row.summary;
    const detailHref = `/admin/plans/${encodeURIComponent(row.id)}`;

    return {
      id: row.id,
      header: true,
      cells: [
        <div key="plan" className="min-w-0">
          <Link
            href={detailHref}
            className="font-medium text-foreground underline-offset-2 hover:text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            {row.name}
          </Link>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {row.ownerName || "No owner name"}
            {row.ownerEmail ? ` · ${row.ownerEmail}` : ""}
          </p>
        </div>,
        <span key="vertical" className="whitespace-nowrap">
          {plannerVerticalLabel(row.vertical)}
        </span>,
        <div key="status" className="flex flex-col items-start gap-1">
          <Badge variant={row.status === "completed" ? "good" : "neutral"}>
            {row.status === "completed" ? "Completed" : "Draft"}
          </Badge>
          {row.completedAt ? (
            <span className="text-[11px] text-muted-foreground">
              {formatDate(row.completedAt)} UTC
            </span>
          ) : null}
        </div>,
        summary ? (
          <div key="summary" className="min-w-32 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">
              {summary.roomCount} rooms · {summary.floorCount} floors
            </p>
            <p>
              {formatArea(summary.areaSqm)} ·{" "}
              {formatCurrency(summary.assetCostCents)}
            </p>
            <p>
              {summary.staffingHeadcount} staff ·{" "}
              {summary.staffingFte.toFixed(1)} FTE
            </p>
          </div>
        ) : (
          <span key="summary" className="text-xs text-muted-foreground">
            No summary yet
          </span>
        ),
        <div key="revision" className="whitespace-nowrap text-xs">
          <p className="font-medium text-foreground">
            Rev {row.revision} ·{" "}
            {row.lastEditedBy === "admin" ? "Admin" : "Planner"}
          </p>
          <p className="text-muted-foreground">
            {formatDate(row.updatedAt)} UTC
          </p>
        </div>,
        <div
          key="actions"
          className="flex flex-wrap items-center justify-end gap-3 whitespace-nowrap"
        >
          <Link
            href={detailHref}
            className="text-xs font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            View
          </Link>
          {canEdit ? (
            <Link
              href={`${detailHref}/edit`}
              className="text-xs font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Edit
            </Link>
          ) : null}
          {canPdf ? (
            <a
              href={`/api/plans/${encodeURIComponent(row.id)}/pdf`}
              className="text-xs font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              PDF
            </a>
          ) : null}
          {canDelete ? (
            <DeletePlanForm
              id={row.id}
              label={row.name}
              returnTo={queryHref({ q, vertical, status, page })}
              compact
            />
          ) : null}
        </div>,
      ],
    };
  });

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow="Saved plans"
        title="Planner plans"
        description={`${new Intl.NumberFormat("en-US").format(total)} saved ${
          total === 1 ? "plan" : "plans"
        }${hasFilters ? " matching the current filters" : ""}. Review, override, export or delete database-saved planner work.`}
      />

      {saved ? (
        <AdminBanner variant="success">Plan saved successfully.</AdminBanner>
      ) : null}
      {deleted ? (
        <AdminBanner variant="success">Saved plan deleted.</AdminBanner>
      ) : null}
      {error ? <AdminBanner variant="error">{error}</AdminBanner> : null}

      <form
        method="get"
        action="/admin/plans"
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4"
      >
        <label className="min-w-48 flex-1">
          <span className="text-xs font-medium text-muted-foreground">
            Search plans or owners
          </span>
          <input
            name="q"
            defaultValue={q}
            placeholder="Plan name, owner name or email"
            className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand"
          />
        </label>
        <label>
          <span className="text-xs font-medium text-muted-foreground">
            Planner
          </span>
          <select
            name="vertical"
            defaultValue={vertical}
            className="mt-1 block rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <option value="">All planners</option>
            <option value="healthcare">Hospital</option>
            <option value="hospitality">Hotel</option>
            <option value="universities">University</option>
          </select>
        </label>
        <label>
          <span className="text-xs font-medium text-muted-foreground">
            Status
          </span>
          <select
            name="status"
            defaultValue={status}
            className="mt-1 block rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="completed">Completed</option>
          </select>
        </label>
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Filter
        </button>
        {hasFilters ? (
          <Link
            href="/admin/plans"
            className="inline-flex items-center justify-center rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Clear
          </Link>
        ) : null}
      </form>

      {rows.length === 0 ? (
        <EmptyState>
          {hasFilters
            ? "No saved plans match these filters."
            : "No plans have been saved from the planners yet."}
        </EmptyState>
      ) : (
        <>
          <DataTable
            caption="Saved planner plans"
            columns={[
              { key: "plan", label: "Plan" },
              { key: "vertical", label: "Planner" },
              { key: "status", label: "Status" },
              { key: "summary", label: "Summary" },
              { key: "revision", label: "Last edit" },
              { key: "actions", label: "Actions", align: "right" },
            ]}
            rows={tableRows}
          />

          {totalPages > 1 ? (
            <nav
              aria-label="Plan list pages"
              className="flex items-center justify-between gap-3 text-sm"
            >
              {page > 1 ? (
                <Link
                  href={queryHref({
                    q,
                    vertical,
                    status,
                    page: page - 1,
                  })}
                  className="rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  Previous
                </Link>
              ) : (
                <span />
              )}
              <span className="text-xs text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              {page < totalPages ? (
                <Link
                  href={queryHref({
                    q,
                    vertical,
                    status,
                    page: page + 1,
                  })}
                  className="rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  Next
                </Link>
              ) : (
                <span />
              )}
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}

export const instant = false;
