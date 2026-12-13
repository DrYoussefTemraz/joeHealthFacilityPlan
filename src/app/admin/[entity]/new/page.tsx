import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/page-header";
import { AdminBanner } from "@/components/admin/banner";
import { EntityForm } from "@/components/admin/entity-form";
import { buildFormValues } from "@/lib/admin/form";
import { getAdminEntity } from "@/lib/admin/registry";
import { loadSetupAssets } from "@/lib/admin/setup-assets";

export default function NewEntityPage({
  params,
}: {
  params: Promise<{ entity: string }>;
}) {
  return (
    <Suspense fallback={<FormLoading />}>
      <NewEntityContent params={params} />
    </Suspense>
  );
}

async function NewEntityContent({
  params,
}: {
  params: Promise<{ entity: string }>;
}) {
  await connection();

  const { entity: entityKey } = await params;
  const entity = getAdminEntity(entityKey);

  if (!entity || !entity.allowCreate) {
    notFound();
  }

  const fields = await entity.loadFields();
  const initialValues = buildFormValues(fields, entity.defaults);
  const setupAssets = fields.some((field) => field.type === "setup")
    ? await loadSetupAssets()
    : undefined;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow={entity.group}
        title={`New ${entity.singular}`}
        description={`Add a record to ${entity.label.toLowerCase()}. Fields marked with * are required.`}
        actions={
          <Link
            href={`/admin/${entity.key}`}
            className="inline-flex items-center justify-center rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Back to list
          </Link>
        }
      />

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

      <EntityForm
        entityKey={entity.key}
        singular={entity.singular}
        fields={fields}
        initialValues={initialValues}
        mode="create"
        listHref={`/admin/${entity.key}`}
        allowRemove={false}
        setupAssets={setupAssets}
      />
    </div>
  );
}

function FormLoading() {
  return (
    <div className="space-y-4">
      <div className="h-20 animate-pulse rounded-2xl border border-border bg-card" />
      <div className="h-96 animate-pulse rounded-2xl border border-border bg-card" />
    </div>
  );
}

export const instant = false;
