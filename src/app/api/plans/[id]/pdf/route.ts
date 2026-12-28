import { canUsePlannerCapability, viewerCan } from "@/lib/auth/roles";
import { getViewer } from "@/lib/auth/viewer";
import { getPlannerCatalog } from "@/lib/data";
import {
  getPlanRecordById,
  isPlannerVertical,
  toPlanMeta,
  toSavedPlan,
} from "@/lib/planner-plans";
import { renderPlanPdf } from "@/lib/plans/pdf-document";
import { buildPlanReport } from "@/lib/plans/report";

function notFound(): Response {
  return new Response("Plan not found", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

function safeFilename(name: string, id: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return `${slug || "plan"}-${id.slice(0, 8)}.pdf`;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;

  const viewer = await getViewer();
  if (
    !viewer ||
    viewer.status !== "active" ||
    !viewerCan(viewer, "api.plans.pdf")
  ) {
    return notFound();
  }

  const row = await getPlanRecordById(id);
  if (!row) {
    return notFound();
  }

  const vertical = isPlannerVertical(row.vertical) ? row.vertical : null;
  const ownsPlan =
    Boolean(vertical) &&
    row.ownerUserId === viewer.id &&
    canUsePlannerCapability(viewer, vertical!, "action.export-pdf");
  const canReadAsAdmin = viewerCan(viewer, "admin.plans.read");

  if (!ownsPlan && !canReadAsAdmin) {
    return notFound();
  }

  const plan = toSavedPlan(row);
  if (!plan) {
    return notFound();
  }

  try {
    const catalog = await getPlannerCatalog(plan.vertical);
    const report = buildPlanReport(plan.building, catalog, new Date());
    const bytes = await renderPlanPdf(report, toPlanMeta(row));
    const filename = safeFilename(plan.name, plan.id);

    return new Response(Buffer.from(bytes), {
      status: 200,
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${filename}"`,
        "cache-control": "no-store, private",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    console.error(`Failed to generate PDF for plan ${id}:`, error);
    return new Response("The PDF could not be generated.", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
}
