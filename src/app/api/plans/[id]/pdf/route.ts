import { cookies } from "next/headers";

import { isAdminDashboardEnabled } from "@/lib/admin/guard";
import { getPlannerCatalog } from "@/lib/data";
import {
  PLANNER_COOKIE_NAME,
  getPlanRecordById,
  hashPlanToken,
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

  const row = await getPlanRecordById(id);
  if (!row) {
    return notFound();
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(PLANNER_COOKIE_NAME)?.value ?? "";
  const ownerMatches =
    token.length >= 20 &&
    row.editTokenHash !== null &&
    row.editTokenHash === hashPlanToken(token);
  const adminAllowed = isAdminDashboardEnabled();

  if (!ownerMatches && !adminAllowed) {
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
