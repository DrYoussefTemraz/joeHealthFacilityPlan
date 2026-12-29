import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { adminEntityIcons } from "@/components/admin/admin-icons";
import { AdminBanner } from "@/components/admin/banner";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/badge";
import { Icon } from "@/components/icons";
import { AdminOverviewSkeleton } from "@/components/loading/route-skeletons";
import { getDashboardStats } from "@/lib/admin/stats";
import { requireAdminRoutePage } from "@/lib/auth/guards";
import { viewerAccessContext } from "@/lib/auth/roles";
import { canAccessPermission } from "@/lib/routes/access";

import { reviewRequestStatusLabels } from "@/lib/admin/options";
import { supportRequestStatusLabels } from "@/lib/support-request";
import type { IconName } from "@/lib/types";

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(iso));
}

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<AdminOverviewSkeleton />}>
      <OverviewContent />
    </Suspense>
  );
}

async function OverviewContent() {
  await connection();
  const viewer = await requireAdminRoutePage("admin.overview", "/admin");
  const context = viewerAccessContext(viewer);
  const allowed = (permission: string) =>
    canAccessPermission(permission, context);
  const { stats, recent, recentSupport } = await getDashboardStats();

  const allCards: Array<{
    label: string;
    value: number;
    href: string;
    icon: IconName;
    detail: string;
  }> = [
    {
      label: "Facilities",
      value: stats.facilities,
      href: "/admin/facilities",
      icon: adminEntityIcons.facilities,
      detail: `${stats.zones} zones · ${stats.projects} projects`,
    },
    {
      label: "Zones",
      value: stats.zones,
      href: "/admin/zones",
      icon: adminEntityIcons.zones,
      detail: "Functional areas by facility",
    },
    {
      label: "Capital projects",
      value: stats.projects,
      href: "/admin/projects",
      icon: adminEntityIcons.projects,
      detail: "Budget and schedule records",
    },
    {
      label: "Assets",
      value: stats.assets,
      href: "/admin/assets",
      icon: adminEntityIcons.assets,
      detail: `${stats.healthcareAssets} hospital · ${stats.hospitalityAssets} hotel · ${stats.universityAssets} university`,
    },
    {
      label: "Rooms",
      value: stats.rooms,
      href: "/admin/rooms",
      icon: adminEntityIcons.rooms,
      detail: `${stats.healthcareRooms} hospital · ${stats.hospitalityRooms} hotel · ${stats.universityRooms} university`,
    },
    {
      label: "Staffing",
      value: stats.staffingLines,
      href: "/admin/staffing-lines",
      icon: adminEntityIcons["staffing-lines"],
      detail: `${stats.staffingDepartments} departments (${stats.healthcareStaffingDepartments} hospital · ${stats.hospitalityStaffingDepartments} hotel) · ${stats.staffRoles} roles`,
    },
    {
      label: "Services",
      value: stats.services,
      href: "/admin/services",
      icon: adminEntityIcons.services,
      detail: `${new Intl.NumberFormat("en-US").format(stats.activeServices)} active in the hospital planner`,
    },
    {
      label: "Saved plans",
      value: stats.plannerPlans,
      href: "/admin/plans",
      icon: "file-text",
      detail: `${stats.completedPlans} completed · ${stats.draftPlans} drafts`,
    },
    {
      label: "Review requests",
      value: stats.reviewRequests,
      href: "/admin/review-requests",
      icon: adminEntityIcons["review-requests"],
      detail: `${stats.openReviewRequests} awaiting triage`,
    },
    {
      label: "Support requests",
      value: stats.supportRequests,
      href: "/admin/support-requests",
      icon: adminEntityIcons["support-requests"],
      detail: `${stats.openSupportRequests} awaiting triage`,
    },
  ];
  const cards = allCards.filter(
    (card) =>
      card.href === "/admin/plans"
        ? allowed("admin.plans.read")
        : allowed(`admin.entity.${card.href.split("/").pop()}.read`),
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Data dashboard"
        title="Overview"
        description="Create, edit and remove the reference data behind the public site and planners."
        actions={
          allowed("admin.entity.assets.create") ||
          allowed("admin.entity.rooms.create") ? (
            <>
              {allowed("admin.entity.assets.create") ? (
                <Link
                  href="/admin/assets/new"
                  className="inline-flex items-center justify-center rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  New asset
                </Link>
              ) : null}
              {allowed("admin.entity.rooms.create") ? (
                <Link
                  href="/admin/rooms/new"
                  className="inline-flex items-center justify-center rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  New room
                </Link>
              ) : null}
            </>
          ) : null
        }
      />

      <section aria-label="Record counts" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="group rounded-2xl border border-border bg-card p-4 transition-colors hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-medium text-muted-foreground">
                {card.label}
              </p>
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"
              >
                <Icon name={card.icon} className="size-4" />
              </span>
            </div>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-foreground">
              {new Intl.NumberFormat("en-US").format(card.value)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{card.detail}</p>
            <p className="mt-3 text-xs font-medium text-brand opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              Manage →
            </p>
          </Link>
        ))}
      </section>

      {allowed("admin.entity.review-requests.read") ? (
        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">
              Latest review requests
            </h2>
            <Link
              href="/admin/review-requests"
              className="text-xs font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Open inbox
            </Link>
          </div>

          {recent.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              No review requests yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {recent.map((request) => (
                <li
                  key={request.id}
                  className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {request.name}{" "}
                      <span className="font-normal text-muted-foreground">
                        · {request.email}
                      </span>
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                      {request.message}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge
                      variant={
                        request.status === "new"
                          ? "brand"
                          : request.status === "closed"
                            ? "good"
                            : "warn"
                      }
                    >
                      {reviewRequestStatusLabels[request.status] ??
                        request.status}
                    </Badge>
                    <time
                      dateTime={request.createdAt}
                      className="text-xs text-muted-foreground"
                    >
                      {formatDate(request.createdAt)}
                    </time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {allowed("admin.entity.support-requests.read") ? (
        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">
              Latest support requests
            </h2>
            <Link
              href="/admin/support-requests"
              className="text-xs font-medium text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Open inbox
            </Link>
          </div>

          {recentSupport.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              No support requests yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {recentSupport.map((request) => (
                <li
                  key={request.id}
                  className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {request.subject}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {request.name} · {request.email}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge
                      variant={
                        request.status === "new"
                          ? "brand"
                          : request.status === "approved"
                            ? "good"
                            : request.status === "in-review"
                              ? "warn"
                              : "neutral"
                      }
                    >
                      {supportRequestStatusLabels[request.status] ??
                        request.status}
                    </Badge>
                    <time
                      dateTime={request.createdAt}
                      className="text-xs text-muted-foreground"
                    >
                      {formatDate(request.createdAt)}
                    </time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <AdminBanner variant="info" title="Re-seeding replaces the planner catalog">
        <code className="rounded bg-background/60 px-1 py-0.5 text-xs">
          npm run db:seed
        </code>{" "}
        deletes and recreates asset, room, preset, service, infection-control and
        design-requirement rows. Dashboard edits to those tables are discarded
        by a re-seed until the seed becomes non-destructive.
      </AdminBanner>
    </div>
  );
}

export const instant = false;
