import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { updateAdminPlanMetaFormAction } from "@/app/admin/actions/plans";
import { AdminBanner } from "@/components/admin/banner";
import { DeletePlanForm } from "@/components/admin/delete-plan-form";
import { AdminPageHeader } from "@/components/admin/page-header";
import { BuildingPlanner } from "@/components/planner/building-planner";
import { AdminPlanDetailSkeleton } from "@/components/loading/route-skeletons";
import { getAdminPlan, plannerVerticalLabel } from "@/lib/admin/plans";
import { requireAdminRoutePage } from "@/lib/auth/guards";
import { viewerCan } from "@/lib/auth/roles";
import { getPlannerCatalog } from "@/lib/data";
import { plannerVerticals } from "@/lib/planner-verticals";

export default function AdminPlanEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<AdminPlanDetailSkeleton />}>
      <AdminPlanEditContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminPlanEditContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();

  const { id } = await params;
  const viewer = await requireAdminRoutePage(
    "admin.plan.edit",
    `/admin/plans/${id}/edit`,
  );
  const canDelete = viewerCan(viewer, "admin.plans.delete");
  const canPdf =
    viewerCan(viewer, "api.plans.pdf") && viewerCan(viewer, "admin.plans.read");
  const plan = await getAdminPlan(id);
  if (!plan) {
    notFound();
  }

  const query = await searchParams;
  const savedParam = Array.isArray(query.saved) ? query.saved[0] : query.saved;
  const errorParam = Array.isArray(query.error) ? query.error[0] : query.error;
  const catalog = await getPlannerCatalog(plan.vertical);
  const content = plannerVerticals[plan.vertical];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow="Saved plans"
        title={`Edit ${plan.name}`}
        description={`${plannerVerticalLabel(plan.vertical)} planner · revision ${plan.revision} · last edited by ${plan.lastEditedBy === "admin" ? "administrator" : "planner"}. Changes here override the saved plan and bump its revision.`}
        actions={
          <>
            <Link
              href="/admin/plans"
              className="inline-flex items-center justify-center rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Back to plans
            </Link>
            <Link
              href={`/admin/plans/${encodeURIComponent(plan.id)}`}
              className="inline-flex items-center justify-center rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              View plan
            </Link>
            {canPdf ? (
              <a
                href={`/api/plans/${encodeURIComponent(plan.id)}/pdf`}
                className="inline-flex items-center justify-center rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Download PDF
              </a>
            ) : null}
          </>
        }
      />

      {savedParam === "meta" ? (
        <AdminBanner variant="success">
          Plan owner, status and notes updated.
        </AdminBanner>
      ) : null}
      {errorParam ? <AdminBanner variant="error">{errorParam}</AdminBanner> : null}

      <AdminBanner variant="info" title="Admin override">
        Saving in the planner editor below attributes the update to the
        administrator and increments the revision. Planner tabs with an older
        revision receive a conflict instead of silently overwriting your
        changes.
      </AdminBanner>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-foreground">
          Plan details and notes
        </h2>
        <form action={updateAdminPlanMetaFormAction} className="mt-4 space-y-4">
          <input type="hidden" name="__id" value={plan.id} />
          <input type="hidden" name="__revision" value={plan.revision} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-muted-foreground">
                Owner name
              </span>
              <input
                name="ownerName"
                defaultValue={plan.ownerName ?? ""}
                maxLength={160}
                className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-muted-foreground">
                Owner email
              </span>
              <input
                name="ownerEmail"
                type="email"
                defaultValue={plan.ownerEmail ?? ""}
                maxLength={254}
                className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-muted-foreground">
                Status
              </span>
              <select
                name="status"
                defaultValue={plan.status}
                className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <option value="draft">Draft</option>
                <option value="completed">Completed</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-muted-foreground">
              Admin notes
            </span>
            <textarea
              name="adminNotes"
              defaultValue={plan.adminNotes ?? ""}
              rows={4}
              maxLength={4000}
              placeholder="Internal review notes, decisions or follow-up actions"
              className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand"
            />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Save plan details
            </button>
          </div>
        </form>
        <div className="mt-4 border-t border-border pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Permanently remove this saved plan and its PDF access.
            </p>
            {canDelete ? (
              <DeletePlanForm
                id={plan.id}
                label={plan.name}
                returnTo={`/admin/plans/${encodeURIComponent(plan.id)}/edit`}
              />
            ) : null}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Planner override editor
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Edit the full building plan in the {plannerVerticalLabel(plan.vertical).toLowerCase()}{" "}
              planner. Draft changes autosave to the database as
              administrator.
            </p>
          </div>
        </div>

        <BuildingPlanner
          key={`${plan.id}-${plan.revision}`}
          catalog={catalog}
          storageKey={content.storageKey}
          defaultBuildingName={content.defaultBuildingName}
          disclaimer={content.disclaimer}
          mode="admin"
          initialPlan={plan}
          canExportPdf={canPdf}
        />
      </section>
    </div>
  );
}

export const instant = false;
