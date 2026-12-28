import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/page-header";
import { AdminBanner } from "@/components/admin/banner";
import { EntityForm } from "@/components/admin/entity-form";
import { AdminFormSkeleton } from "@/components/loading/route-skeletons";
import { buildFormValues } from "@/lib/admin/form";
import { getAdminEntity } from "@/lib/admin/registry";
import { requireAdminRoutePage } from "@/lib/auth/guards";
import { viewerCan } from "@/lib/auth/roles";
import { loadSetupAssets } from "@/lib/admin/setup-assets";

export default function EditEntityPage({
  params,
}: {
  params: Promise<{ entity: string; id: string }>;
}) {
  return (
    <Suspense fallback={<AdminFormSkeleton />}>
      <EditEntityContent params={params} />
    </Suspense>
  );
}

async function EditEntityContent({
  params,
}: {
  params: Promise<{ entity: string; id: string }>;
}) {
  await connection();

  const { entity: entityKey, id } = await params;
  const entity = getAdminEntity(entityKey);

  if (!entity || !entity.allowEdit) {
    notFound();
  }

  const viewer = await requireAdminRoutePage(
    `admin.entity.${entity.key}.edit`,
    `/admin/${entity.key}/${id}`,
  );
  const canDelete =
    entity.allowRemove &&
    viewerCan(viewer, `admin.entity.${entity.key}.delete`);

  const values = await entity.get(id);

  if (!values) {
    notFound();
  }

  const fields = await entity.loadFields();
  const setupAssets = fields.some((field) => field.type === "setup")
    ? await loadSetupAssets()
    : undefined;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow={entity.group}
        title={`Edit ${entity.singular}`}
        description={`Record identifier: ${id}`}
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
        initialValues={buildFormValues(fields, values)}
        mode="edit"
        id={id}
        listHref={`/admin/${entity.key}`}
        allowRemove={canDelete}
        removeRequiresPassword={entity.removeRequiresPassword}
        setupAssets={setupAssets}
        recordLabel={String(values.name ?? id)}
      />
    </div>
  );
}

export const instant = false;
