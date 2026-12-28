import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { AdminBanner } from "@/components/admin/banner";
import { DeletePlanForm } from "@/components/admin/delete-plan-form";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/badge";
import {
  assetCategoryLabels,
  assetPriorityLabels,
  bathroomTypeLabels,
  roomCategoryLabels,
} from "@/components/labels";
import { DataTable, type DataTableRow } from "@/components/ui/data-table";
import { AdminPlanDetailSkeleton } from "@/components/loading/route-skeletons";
import { EmptyState } from "@/components/ui/empty-state";
import { StaffingOverviewContent } from "@/components/planner/staffing/staffing-overview-content";
import { getAdminPlan, plannerVerticalLabel } from "@/lib/admin/plans";
import { requireAdminRoutePage } from "@/lib/auth/guards";
import { viewerCan } from "@/lib/auth/roles";
import { getPlannerCatalog } from "@/lib/data";
import {
  formatArea,
  formatCurrency,
  formatDuration,
  formatEgp,
  formatPercent,
} from "@/lib/format";
import { buildPlanReport } from "@/lib/plans/report";
import type { RoomCategory } from "@/lib/types";

function formatDate(iso: string | null): string {
  if (!iso) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(iso));
}

function categoryLabel(value: string): string {
  return roomCategoryLabels[value as RoomCategory] ?? value;
}

function statusBadge(status: string) {
  return (
    <Badge variant={status === "completed" ? "good" : "neutral"}>
      {status === "completed" ? "Completed" : "Draft"}
    </Badge>
  );
}

export default function AdminPlanDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<AdminPlanDetailSkeleton />}>
      <AdminPlanDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminPlanDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();

  const { id } = await params;
  const viewer = await requireAdminRoutePage(
    "admin.plan.detail",
    `/admin/plans/${id}`,
  );
  const canEdit = viewerCan(viewer, "admin.plans.update");
  const canDelete = viewerCan(viewer, "admin.plans.delete");
  const canPdf = viewerCan(viewer, "api.plans.pdf");
  const plan = await getAdminPlan(id);
  if (!plan) {
    notFound();
  }

  const query = await searchParams;
  const errorParam = Array.isArray(query.error) ? query.error[0] : query.error;
  const catalog = await getPlannerCatalog(plan.vertical);
  const report = buildPlanReport(
    plan.building,
    catalog,
    new Date(plan.updatedAt),
  );

  const roomRows: DataTableRow[] = report.rooms.map((room) => ({
    id: room.id,
    header: true,
    cells: [
      <div key="room" className="min-w-36">
        <p className="font-medium text-foreground">{room.name}</p>
        <p className="text-xs text-muted-foreground">{room.templateName}</p>
      </div>,
      <span key="floor">{room.floorName}</span>,
      <span key="category">{categoryLabel(room.category)}</span>,
      <div key="area" className="text-right">
        <p>{formatArea(room.areaSqm)}</p>
        {room.areaAssessment &&
        room.areaAssessment.status === "below-minimum" ? (
          <p className="text-[11px] text-crit">
            Min {formatArea(room.areaAssessment.minimumAreaSqm)}
          </p>
        ) : null}
      </div>,
      <span key="capacity" className="text-right">
        {room.bedCount > 0
          ? `${room.bedCount} ${room.bedCount === 1 ? "bed" : "beds"}`
          : room.studentSeats > 0
            ? `${room.studentSeats} ${room.studentSeats === 1 ? "seat" : "seats"}`
            : "—"}
      </span>,
      <span key="bathroom">
        {bathroomTypeLabels[room.bathroomType]}
        {room.accessibleBathroom ? " · accessible bath" : ""}
      </span>,
      <span key="accessible">{room.accessible ? "Yes" : "No"}</span>,
      <div key="assets" className="text-right">
        <p>{room.assets.reduce((total, asset) => total + asset.quantity, 0)} items</p>
        <p className="text-xs text-muted-foreground">
          {formatCurrency(
            room.assets.reduce(
              (total, asset) => total + asset.extendedCostCents,
              0,
            ),
          )}
        </p>
      </div>,
      <span key="services" className="text-right">
        {room.services.length}
      </span>,
      <span key="staffing">{room.staffingDepartmentName ?? "Unassigned"}</span>,
    ],
  }));

  const bomRows: DataTableRow[] = report.billOfMaterials.map((row, index) => ({
    id: `${row.asset.id}-${row.priority}-${index}`,
    header: true,
    cells: [
      row.asset.name,
      assetCategoryLabels[row.asset.category],
      <Badge key="priority" variant="neutral">
        {assetPriorityLabels[row.priority]}
      </Badge>,
      row.quantity,
      row.roomCount,
      formatCurrency(row.asset.unitCostCents),
      formatCurrency(row.extendedCostCents),
    ],
  }));

  const serviceRows: DataTableRow[] = report.serviceSchedule.map((row) => ({
    id: row.service.id,
    header: true,
    cells: [
      row.service.name,
      row.service.department,
      row.service.category,
      row.roomCount,
      formatDuration(row.durationMinutes),
      row.service.priceStatus === "Priced"
        ? formatEgp(row.chargeEgp)
        : row.service.priceStatus,
    ],
  }));

  const bomTotalCents = report.billOfMaterials.reduce(
    (total, row) => total + row.extendedCostCents,
    0,
  );
  const site = report.site;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Saved plans"
        title={plan.name}
        description={`${plannerVerticalLabel(plan.vertical)} planner · revision ${plan.revision} · last edited by ${plan.lastEditedBy === "admin" ? "administrator" : "planner"} ${formatDate(plan.updatedAt)} UTC`}
        actions={
          <>
            <Link
              href="/admin/plans"
              className="inline-flex items-center justify-center rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Back to plans
            </Link>
            {canEdit ? (
              <Link
                href={`/admin/plans/${encodeURIComponent(plan.id)}/edit`}
                className="inline-flex items-center justify-center rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                Edit plan
              </Link>
            ) : null}
            {canPdf ? (
              <a
                href={`/api/plans/${encodeURIComponent(plan.id)}/pdf`}
                className="inline-flex items-center justify-center rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Download PDF
              </a>
            ) : null}
            {canDelete ? (
              <DeletePlanForm
                id={plan.id}
                label={plan.name}
                returnTo={`/admin/plans/${encodeURIComponent(plan.id)}`}
              />
            ) : null}
          </>
        }
      />

      {errorParam ? <AdminBanner variant="error">{errorParam}</AdminBanner> : null}

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-foreground">
          Plan details and review status
        </h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs text-muted-foreground">Status</dt>
            <dd className="mt-0.5">{statusBadge(plan.status)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Planner</dt>
            <dd className="mt-0.5 font-medium">
              {plannerVerticalLabel(plan.vertical)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Owner</dt>
            <dd className="mt-0.5 font-medium">
              {plan.ownerName || "—"}
              {plan.ownerEmail ? (
                <span className="block text-xs font-normal text-muted-foreground">
                  {plan.ownerEmail}
                </span>
              ) : null}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Revision</dt>
            <dd className="mt-0.5 font-medium">
              {plan.revision} ·{" "}
              {plan.lastEditedBy === "admin" ? "Administrator" : "Planner"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Created</dt>
            <dd className="mt-0.5">{formatDate(plan.createdAt)} UTC</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Last updated</dt>
            <dd className="mt-0.5">{formatDate(plan.updatedAt)} UTC</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Completed</dt>
            <dd className="mt-0.5">{formatDate(plan.completedAt)} UTC</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Plan reference</dt>
            <dd className="mt-0.5 break-all font-mono text-xs">{plan.id}</dd>
          </div>
        </dl>
        <div className="mt-4 rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm">
          <p className="text-xs font-medium text-muted-foreground">
            Admin notes
          </p>
          <p className="mt-1 whitespace-pre-wrap">
            {plan.adminNotes || "No admin notes yet."}
          </p>
        </div>
      </section>

      <section aria-label="Key figures" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Floors" value={report.summary.floorCount} />
        <Metric label="Rooms & spaces" value={report.summary.roomCount} />
        <Metric
          label="Included beds"
          value={report.summary.includedBeds}
          detail={
            report.summary.studentSeats > 0
              ? `${report.summary.studentSeats} student seats`
              : `${report.summary.allBedSpaces} total bed spaces`
          }
        />
        <Metric
          label="Net room area"
          value={formatArea(report.summary.areaSqm)}
        />
        <Metric
          label="Asset cost estimate"
          value={formatCurrency(report.summary.assetCostCents)}
          detail={`${report.summary.assetQuantity} item quantities · preliminary`}
        />
        <Metric
          label="Staffing"
          value={`${report.staffing.totalHeadcount} staff`}
          detail={`${report.staffing.totalFte.toFixed(2)} FTE · ${report.staffing.departmentCount} departments`}
        />
        {report.serviceSummary ? (
          <Metric
            label="Services"
            value={`${report.serviceSummary.serviceCount} lines`}
            detail={`${formatEgp(report.serviceSummary.chargeEgp)} priced charges`}
          />
        ) : null}
        <Metric
          label="Accessibility"
          value={`${report.accessibility.accessibleRoomCount} rooms`}
          detail={`${report.accessibility.accessibleBathroomCount} accessible bathrooms`}
        />
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-foreground">
          Site and building limits
        </h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <Detail label="Land area" value={formatArea(site.landAreaSqm)} />
          <Detail
            label="Foot Print"
            value={`${formatArea(site.footprintAreaSqm)} (${formatPercent(site.footprintPercent)})`}
          />
          <Detail
            label="Allowed floors"
            value={`${site.allowedFloorCount} ground/upper`}
          />
          <Detail
            label="Government building allowance"
            value={formatArea(site.allowedBuildingAreaSqm)}
          />
          <Detail
            label="Future extension allowance"
            value={`${formatArea(site.futureExtensionAreaSqm)} (${formatPercent(site.futureExtensionPercent)})`}
          />
          <Detail
            label="Total allowed area"
            value={formatArea(site.totalAllowedBuildingAreaSqm)}
          />
          <Detail
            label="Total building area"
            value={formatArea(site.totalBuildingAreaSqm)}
          />
          <Detail
            label="Remaining allowed area"
            value={formatArea(site.remainingBuildingAreaSqm)}
          />
          <Detail
            label="Utilisation"
            value={formatPercent(site.utilizationPct)}
          />
          <Detail
            label="Accessible parking"
            value={`${report.accessibility.accessibleParkingSpaces} provided, ${report.accessibility.recommendedAccessibleParkingSpaces} recommended for ${report.accessibility.parkingSpaces} spaces`}
          />
          {plan.building.site.externalOxygenTank ? (
            <Detail
              label="External oxygen tank"
              value={`${plan.building.site.externalOxygenTank.volumeL.toLocaleString("en-US")} L · ${formatArea(plan.building.site.externalOxygenTank.areaSqm)}`}
            />
          ) : null}
        </dl>
        {site.isOverLimit || site.isOverFootprint || site.isOverLandArea ? (
          <div className="mt-3 space-y-1 rounded-xl border border-warn/40 bg-warn-soft px-3 py-2 text-xs text-warn">
            {site.isOverBuildingArea ? (
              <p>
                Building area exceeds the allowed total by{" "}
                {formatArea(site.overBuildingAreaSqm)}.
              </p>
            ) : null}
            {site.floorsOverFootprintCount > 0 ? (
              <p>
                {site.floorsOverFootprintCount} ground/upper floor(s) exceed the
                Foot Print.
              </p>
            ) : null}
            {site.floorsOverLandAreaCount > 0 ? (
              <p>
                {site.floorsOverLandAreaCount} parking/basement floor(s) exceed
                the land area by {formatArea(site.overLandAreaSqm)}.
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Floors</h2>
        {report.floors.length === 0 ? (
          <EmptyState>No floors have been added to this plan.</EmptyState>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {report.floors.map((floor) => (
              <div
                key={floor.id}
                className="rounded-2xl border border-border bg-card p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-foreground">
                      {floor.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Level {floor.level} · {floor.kind}
                    </p>
                  </div>
                  <Badge variant="neutral">
                    {floor.roomCount}{" "}
                    {floor.roomCount === 1 ? "room" : "rooms"}
                  </Badge>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Layout area</dt>
                    <dd className="font-medium">
                      {formatArea(floor.grossAreaSqm)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Net room area</dt>
                    <dd className="font-medium">
                      {formatArea(floor.netRoomAreaSqm)}
                    </dd>
                  </div>
                  {floor.parkingSpaces !== null ? (
                    <div>
                      <dt className="text-muted-foreground">Parking spaces</dt>
                      <dd className="font-medium">{floor.parkingSpaces}</dd>
                    </div>
                  ) : null}
                </dl>
                {floor.nonRoomAreas.length > 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Non-room:{" "}
                    {floor.nonRoomAreas
                      .map(
                        (line) => `${line.label} ${formatArea(line.areaSqm)}`,
                      )
                      .join(" · ")}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">
          Rooms and fit-out
        </h2>
        {roomRows.length === 0 ? (
          <EmptyState>No rooms have been placed in this plan.</EmptyState>
        ) : (
          <DataTable
            caption="Plan rooms and fit-out summary"
            columns={[
              { key: "room", label: "Room" },
              { key: "floor", label: "Floor" },
              { key: "category", label: "Category" },
              { key: "area", label: "Area", align: "right" },
              { key: "capacity", label: "Beds / seats", align: "right" },
              { key: "bathroom", label: "Bathroom" },
              { key: "accessible", label: "Accessible" },
              { key: "assets", label: "Assets", align: "right" },
              { key: "services", label: "Services", align: "right" },
              { key: "staffing", label: "Staffing dept" },
            ]}
            rows={roomRows}
          />
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              Staffing and HR
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Read-only view of the saved plan&apos;s departments, included
              rooms and included staff. FTE is weekly hours divided by 48;
              manual inclusions cover departments without a planned room.
            </p>
          </div>
          {canEdit ? (
            <Link
              href={`/admin/plans/${encodeURIComponent(plan.id)}/edit`}
              className="text-xs font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Edit in planner
            </Link>
          ) : null}
        </div>
        <StaffingOverviewContent summary={report.staffing} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">
          Bill of materials
        </h2>
        {bomRows.length === 0 ? (
          <EmptyState>No items have been added to rooms yet.</EmptyState>
        ) : (
          <DataTable
            caption="Plan bill of materials"
            columns={[
              { key: "item", label: "Item" },
              { key: "category", label: "Category" },
              { key: "priority", label: "Priority" },
              { key: "qty", label: "Qty", align: "right" },
              { key: "rooms", label: "Rooms", align: "right" },
              { key: "unit", label: "Unit cost", align: "right" },
              { key: "extended", label: "Extended", align: "right" },
            ]}
            rows={bomRows}
            footer={
              <tr>
                <td colSpan={6} className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Preliminary total
                </td>
                <td className="px-4 py-3 text-right font-semibold">
                  {formatCurrency(bomTotalCents)}
                </td>
              </tr>
            }
          />
        )}
      </section>

      {report.serviceSummary ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">
            Healthcare services
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric
              label="Service lines"
              value={report.serviceSummary.serviceCount}
              detail={`${report.serviceSummary.distinctServices} distinct services`}
            />
            <Metric
              label="Priced charges"
              value={formatEgp(report.serviceSummary.chargeEgp)}
              detail={`${report.serviceSummary.pricedServiceCount} priced · ${report.serviceSummary.unpricedServiceCount} unpriced · ${report.serviceSummary.notBillableServiceCount} not billable`}
            />
            <Metric
              label="Clinical services"
              value={report.serviceSummary.clinicalServiceCount}
            />
            <Metric
              label="Service duration"
              value={formatDuration(report.serviceSummary.totalDurationMinutes)}
            />
          </div>
          {serviceRows.length === 0 ? (
            <EmptyState>No services have been added to rooms yet.</EmptyState>
          ) : (
            <DataTable
              caption="Plan service schedule"
              columns={[
                { key: "service", label: "Service" },
                { key: "department", label: "Department" },
                { key: "category", label: "Category" },
                { key: "rooms", label: "Rooms", align: "right" },
                { key: "duration", label: "Duration", align: "right" },
                { key: "charge", label: "Charge", align: "right" },
              ]}
              rows={serviceRows}
            />
          )}
        </section>
      ) : null}

      {report.designRequirements ||
      report.egyCode ||
      report.infectionControl ? (
        <section className="grid gap-4 lg:grid-cols-2">
          {report.designRequirements ? (
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <h2 className="text-sm font-semibold text-foreground">
                iHFG design requirements
              </h2>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <Detail
                  label="Resolved requirement lines"
                  value={String(
                    report.designRequirements.resolvedRequirementCount,
                  )}
                />
                <Detail
                  label="Distinct requirements"
                  value={String(
                    report.designRequirements.distinctRequirementCount,
                  )}
                />
                <Detail
                  label="Rooms below minimum area"
                  value={String(
                    report.designRequirements.areaBelowMinimumCount,
                  )}
                />
                <Detail
                  label="Unmapped rooms"
                  value={String(report.designRequirements.unmappedRoomCount)}
                />
                <Detail
                  label="Critical (Mandatory)"
                  value={String(report.designRequirements.criticalCount)}
                />
                <Detail
                  label="Priority 1 / 2"
                  value={`${report.designRequirements.priority1Count} / ${report.designRequirements.priority2Count}`}
                />
              </dl>
              <p className="mt-3 text-xs text-muted-foreground">
                Planning prompts from the iHFG room data sheets; not a design
                approval or procurement specification.
              </p>
            </div>
          ) : null}

          {report.egyCode ? (
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <h2 className="text-sm font-semibold text-foreground">
                GAHAR-EgyCode room reference
              </h2>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <Detail
                  label="Rooms with code row"
                  value={`${report.egyCode.mappedRoomCount} / ${report.egyCode.roomCount}`}
                />
                <Detail
                  label="Direct / Partial / Not found"
                  value={`${report.egyCode.directCount} / ${report.egyCode.partialCount} / ${report.egyCode.notFoundCount}`}
                />
                <Detail
                  label="Rooms below code minimum"
                  value={String(report.egyCode.belowMinimumCount)}
                />
                <Detail
                  label="Reference-only bases"
                  value={String(report.egyCode.referenceOnlyCount)}
                />
                <Detail
                  label="New code-proposed rooms"
                  value={String(report.egyCode.newRoomCount)}
                />
                <Detail
                  label="General rules / Finish criteria"
                  value={`${report.egyCode.generalRuleCount} / ${report.egyCode.finishCount}`}
                />
              </dl>
              <p className="mt-3 text-xs text-muted-foreground">
                GAHAR-EgyCode room specifications shown beside the iHFG
                requirements; not a code-compliance certification.
              </p>
            </div>
          ) : null}

          {report.infectionControl ? (
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <h2 className="text-sm font-semibold text-foreground">
                Infection prevention and control
              </h2>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <Detail
                  label="Rooms covered"
                  value={`${report.infectionControl.coveredRoomCount} of ${report.infectionControl.roomCount}`}
                />
                <Detail
                  label="Resolved measure lines"
                  value={String(report.infectionControl.resolvedMeasureCount)}
                />
                <Detail
                  label="Distinct measures"
                  value={String(report.infectionControl.distinctMeasureCount)}
                />
                <Detail
                  label="High-risk rooms"
                  value={String(report.infectionControl.highRiskRoomCount)}
                />
                <Detail
                  label="High-risk below target"
                  value={String(
                    report.infectionControl.highRiskRoomsBelowTarget,
                  )}
                />
                <Detail
                  label="Missing IPC rooms"
                  value={String(report.infectionControl.missingIpcRoomCount)}
                />
              </dl>
              <p className="mt-3 text-xs text-muted-foreground">
                Preliminary planning prompts; confirm against local
                infection-control policy before design or procurement.
              </p>
            </div>
          ) : null}
        </section>
      ) : null}

      {report.universityCoverage ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">
            University programme coverage
          </h2>
          <p className="text-xs text-muted-foreground">
            {report.universityCoverage.selectedProgramCount} of{" "}
            {report.universityCoverage.programCount} programmes selected ·{" "}
            {report.universityCoverage.missingRoomCount} required room line(s)
            still missing.
          </p>
          {report.universityCoverage.selectedProgramCount === 0 ? (
            <EmptyState>
              No university programmes have been selected in this plan.
            </EmptyState>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {report.universityCoverage.programs
                .filter((program) => program.isSelected)
                .map((program) => (
                  <div
                    key={program.programId}
                    className="rounded-2xl border border-border bg-card p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-foreground">
                        {program.programName}
                      </p>
                      <Badge
                        variant={
                          program.missingRooms.length === 0 ? "good" : "warn"
                        }
                      >
                        {program.coveredRoomCount} / {program.requiredRoomCount}{" "}
                        covered
                      </Badge>
                    </div>
                    {program.missingRooms.length === 0 ? (
                      <p className="mt-2 text-xs text-good">
                        All required rooms are placed.
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                        {program.missingRooms.map((room) => (
                          <li key={room.templateId}>
                            {room.templateName}: {room.placedQuantity} of{" "}
                            {room.requiredQuantity} placed
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
            </div>
          )}
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">
          Bathrooms and accessibility
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric
            label="Rooms with bathroom"
            value={report.accessibility.roomsWithBathroomCount}
            detail={`${report.accessibility.ensuiteRoomCount} ensuite · ${report.accessibility.roomsWithoutBathroomCount} without`}
          />
          <Metric
            label="Accessible rooms"
            value={report.accessibility.accessibleRoomCount}
          />
          <Metric
            label="Accessible bathrooms"
            value={report.accessibility.accessibleBathroomCount}
            detail={`${report.accessibility.accessibleRestroomBlockCount} accessible restroom blocks`}
          />
          <Metric
            label="Accessible parking"
            value={report.accessibility.accessibleParkingSpaces}
            detail={`Guide ${report.accessibility.recommendedAccessibleParkingSpaces} for ${report.accessibility.parkingSpaces} spaces`}
          />
        </div>
        <ul className="grid gap-2 md:grid-cols-2">
          {report.accessibility.checks.map((check) => (
            <li
              key={check.id}
              className="rounded-2xl border border-border bg-card p-3 text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-foreground">{check.label}</p>
                <Badge
                  variant={
                    check.status === "ok"
                      ? "good"
                      : check.status === "attention"
                        ? "crit"
                        : "warn"
                  }
                >
                  {check.status === "ok"
                    ? "OK"
                    : check.status === "attention"
                      ? "Attention"
                      : "Recommend"}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {check.detail}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">
          Plan of action
        </h2>
        {report.actionFlow.nodes.length === 0 ? (
          <EmptyState>No plan-of-action steps have been added.</EmptyState>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Steps and shapes
              </h3>
              <ol className="mt-3 space-y-2 text-sm">
                {report.actionFlow.nodes.map((node, index) => (
                  <li
                    key={node.id}
                    className="rounded-xl border border-border bg-muted/30 px-3 py-2"
                  >
                    <span className="text-xs text-muted-foreground">
                      {index + 1}. {node.kindLabel}
                    </span>
                    <p className="font-medium text-foreground">{node.text}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-2xl border border-border bg-card p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Connections
              </h3>
              {report.actionFlow.edges.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  No arrows connect the steps yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm">
                  {report.actionFlow.edges.map((edge) => (
                    <li
                      key={edge.id}
                      className="rounded-xl border border-border bg-muted/30 px-3 py-2"
                    >
                      <span className="font-medium text-foreground">
                        {edge.fromText}
                      </span>{" "}
                      →{" "}
                      <span className="font-medium text-foreground">
                        {edge.toText}
                      </span>
                      {edge.label ? (
                        <span className="ml-2 text-xs text-muted-foreground">
                          ({edge.label})
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>

      <p className="text-xs text-muted-foreground">
        Saved plans are preliminary planning estimates. Costs, areas, staffing
        and design prompts are illustrative and are not procurement, clinical or
        design guidance. View generated by JoeHealthPlan.
      </p>
    </div>
  );
}

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-foreground">
        {value}
      </p>
      {detail ? (
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      ) : null}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}

export const instant = false;
