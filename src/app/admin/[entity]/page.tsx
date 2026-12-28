import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AdminBanner } from "@/components/admin/banner";
import { DeleteRecordForm } from "@/components/admin/delete-record-form";
import { AdminPageHeader } from "@/components/admin/page-header";
import { AdminListSkeleton } from "@/components/loading/route-skeletons";
import { DataTable, type DataTableRow } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminEntity } from "@/lib/admin/registry";
import { requireAdminRoutePage } from "@/lib/auth/guards";
import { viewerCan } from "@/lib/auth/roles";
import { readPage, readParam, type AdminSearchParams } from "@/lib/admin/query";
import type { AdminFilter } from "@/lib/admin/types";

const DEFAULT_PAGE_SIZE = 25;

export default function EntityListPage({
  params,
  searchParams,
}: {
  params: Promise<{ entity: string }>;
  searchParams: Promise<AdminSearchParams>;
}) {
  return (
    <Suspense fallback={<AdminListSkeleton />}>
      <EntityListContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EntityListContent({
  params,
  searchParams,
}: {
  params: Promise<{ entity: string }>;
  searchParams: Promise<AdminSearchParams>;
}) {
  await connection();

  const { entity: entityKey } = await params;
  const entity = getAdminEntity(entityKey);

  if (!entity) {
    notFound();
  }

  const viewer = await requireAdminRoutePage(
    `admin.entity.${entity.key}`,
    `/admin/${entity.key}`,
  );
  const canCreate =
    entity.allowCreate &&
    viewerCan(viewer, `admin.entity.${entity.key}.create`);
  const canEdit =
    entity.allowEdit && viewerCan(viewer, `admin.entity.${entity.key}.update`);
  const canDelete =
    entity.allowRemove && viewerCan(viewer, `admin.entity.${entity.key}.delete`);

  const query = await searchParams;
  const filters: Record<string, string> = {};
  const filterDefs: AdminFilter[] = (await entity.loadFilters?.()) ?? [];

  for (const filter of filterDefs) {
    const value = readParam(query[filter.name]);
    if (value) {
      filters[filter.name] = value;
    }
  }

  const page = readPage(query.page);
  const pageSize = entity.pageSize ?? DEFAULT_PAGE_SIZE;
  const q = readParam(query.q).slice(0, 200);

  let result = await entity.list({ q, page, pageSize, filters });
  let totalPages = Math.max(1, Math.ceil(result.total / pageSize));
  let safePage = Math.min(page, totalPages);

  if (safePage !== page) {
    result = await entity.list({ q, page: safePage, pageSize, filters });
    totalPages = Math.max(1, Math.ceil(result.total / pageSize));
    safePage = Math.min(safePage, totalPages);
  }

  const { rows, total } = result;
  const saved = readParam(query.saved);
  const deleted = readParam(query.deleted);
  const error = readParam(query.error);
  const hasFilters = Boolean(q) || Object.keys(filters).length > 0;

  const columns = [
    ...entity.columns.map((column) => ({
      key: column.key,
      label: column.label,
      align: column.align,
    })),
    ...(canEdit || canDelete
      ? [{ key: "actions", label: "Actions", align: "right" as const }]
      : []),
  ];

  const tableRows: DataTableRow[] = rows.map((row) => {
    const id = String(row[entity.idField] ?? "");
    const label = String(row.name ?? id);

    return {
      id,
      header: true,
      cells: [
        ...entity.columns.map((column) => column.cell(row)),
        <div
          key="actions"
          className="flex items-center justify-end gap-3 whitespace-nowrap"
        >
          {canEdit ? (
            <Link
              href={`/admin/${entity.key}/${encodeURIComponent(id)}`}
              className="text-xs font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Edit
            </Link>
          ) : null}
          {canDelete ? (
            <DeleteRecordForm
              entityKey={entity.key}
              id={id}
              label={`${entity.singular} "${label}"`}
              requiresPassword={entity.removeRequiresPassword}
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
        eyebrow={entity.group}
        title={entity.label}
        description={`${new Intl.NumberFormat("en-US").format(total)} ${
          total === 1 ? "record" : "records"
        }${hasFilters ? " matching the current filters" : ""}.`}
        actions={
          canCreate ? (
            <Link
              href={`/admin/${entity.key}/new`}
              className="inline-flex items-center justify-center rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              New {entity.singular}
            </Link>
          ) : null
        }
      />

      {saved ? (
        <AdminBanner variant="success">
          {entity.singular} {saved === "created" ? "created" : "updated"}{" "}
          successfully.
        </AdminBanner>
      ) : null}

      {deleted ? (
        <AdminBanner variant="success">
          {entity.singular} deleted.
        </AdminBanner>
      ) : null}

      {error ? <AdminBanner variant="error">{error}</AdminBanner> : null}

      {entity.note ? (
        <AdminBanner variant="info">{entity.note}</AdminBanner>
      ) : null}

      {entity.resettable ? (
        <AdminBanner variant="warning" title="Re-seeding replaces this table">
          <code className="rounded bg-background/60 px-1 py-0.5 text-xs">
            npm run db:seed
          </code>{" "}
          regenerates the catalog and discards dashboard edits to these rows.
        </AdminBanner>
      ) : null}

      <form
        method="get"
        action={`/admin/${entity.key}`}
        role="search"
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-3"
      >
        <label className="sr-only" htmlFor="admin-search">
          Search {entity.label.toLowerCase()}
        </label>
        <input
          id="admin-search"
          type="search"
          name="q"
          defaultValue={q}
          placeholder={entity.searchPlaceholder ?? "Search"}
          className="min-w-[220px] flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand"
        />

        {filterDefs.map((filter) => (
          <div key={filter.name} className="min-w-[150px] flex-1 sm:flex-none">
            <label className="sr-only" htmlFor={`filter-${filter.name}`}>
              {filter.label}
            </label>
            <select
              id={`filter-${filter.name}`}
              name={filter.name}
              defaultValue={filters[filter.name] ?? ""}
              className="w-full rounded-lg border border-input bg-background px-2.5 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand"
            >
              <option value="">All {filter.label.toLowerCase()}</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        ))}

        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Apply
        </button>

        {hasFilters ? (
          <Link
            href={`/admin/${entity.key}`}
            className="text-center text-xs font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Clear
          </Link>
        ) : null}
      </form>

      {tableRows.length === 0 ? (
        <EmptyState>
          {hasFilters
            ? "No records match the current search and filters."
            : `No ${entity.label.toLowerCase()} yet.`}
        </EmptyState>
      ) : (
        <DataTable
          caption={entity.label}
          columns={columns}
          rows={tableRows}
          className="max-h-[70vh] overflow-y-auto"
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Page {safePage} of {totalPages} · {pageSize} per page
        </p>
        <div className="flex items-center gap-2">
          <PageLink
            href={listHref(entity.key, q, filters, safePage - 1)}
            disabled={safePage <= 1}
          >
            Previous
          </PageLink>
          <PageLink
            href={listHref(entity.key, q, filters, safePage + 1)}
            disabled={safePage >= totalPages}
          >
            Next
          </PageLink>
        </div>
      </div>
    </div>
  );
}

function listHref(
  entityKey: string,
  q: string,
  filters: Record<string, string>,
  page: number,
): string {
  const params = new URLSearchParams();

  if (q) {
    params.set("q", q);
  }

  for (const [name, value] of Object.entries(filters)) {
    if (value) {
      params.set(name, value);
    }
  }

  if (page > 1) {
    params.set("page", String(page));
  }

  const query = params.toString();
  return `/admin/${entityKey}${query ? `?${query}` : ""}`;
}

function PageLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled: boolean;
  children: string;
}) {
  if (disabled) {
    return (
      <span
        aria-disabled="true"
        className="inline-flex cursor-not-allowed items-center rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground/60"
      >
        {children}
      </span>
    );
  }

  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      {children}
    </Link>
  );
}

export const instant = false;
