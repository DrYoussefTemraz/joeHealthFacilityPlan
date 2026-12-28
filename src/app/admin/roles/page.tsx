import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import {
  resetRoleTemplateFormAction,
  saveRoleTemplateFormAction,
} from "@/app/admin/actions/roles";
import { AdminBanner } from "@/components/admin/banner";
import { AdminPageHeader } from "@/components/admin/page-header";
import { AdminFormSkeleton } from "@/components/loading/route-skeletons";
import { requireSuperAdminPage } from "@/lib/auth/guards";
import {
  getAllRoleTemplates,
  type RoleTemplate,
} from "@/lib/auth/permission-store";
import {
  MANAGED_ROLES,
  getCapabilitySections,
  isManagedRole,
  roleTemplateLabel,
  type ManagedRole,
} from "@/lib/auth/permissions";

const buttonClass =
  "inline-flex items-center justify-center rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClass =
  "inline-flex items-center justify-center rounded-full border border-border bg-background px-4 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-60";

type SearchParams = Record<string, string | string[] | undefined>;

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default function AdminRolesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<AdminFormSkeleton />}>
      <AdminRolesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminRolesContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();
  const viewer = await requireSuperAdminPage("/admin/roles", "admin.roles");
  const query = await searchParams;
  const requestedRole = param(query.role);
  const selectedRole: ManagedRole = isManagedRole(requestedRole)
    ? requestedRole
    : "planner";
  const templates = await getAllRoleTemplates();
  const template =
    templates.find((candidate) => candidate.role === selectedRole) ??
    templates[0];
  const error = param(query.error);
  const saved = param(query.saved);

  const entryMap = new Map(
    template.entries.map((entry) => [entry.capability, entry]),
  );
  const sections = getCapabilitySections();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Users & access"
        title="Role permission templates"
        description={`Control the default capabilities for each role. Per-user allow/deny overrides still apply on top of these defaults. Signed in as ${viewer.email}.`}
      />

      {error ? (
        <AdminBanner variant="error" title="Action failed">
          {error}
        </AdminBanner>
      ) : null}
      {saved === "template" ? (
        <AdminBanner variant="success" title="Role template saved">
          The role defaults were updated. Changes apply on each user&apos;s next
          request.
        </AdminBanner>
      ) : null}
      {saved === "reset" ? (
        <AdminBanner variant="success" title="Role template reset">
          The role defaults were restored to the built-in template.
        </AdminBanner>
      ) : null}

      <nav aria-label="Role templates" className="flex flex-wrap gap-2">
        {MANAGED_ROLES.map((role) => {
          const active = role === template.role;
          return (
            <Link
              key={role}
              href={`/admin/roles?role=${role}`}
              aria-current={active ? "page" : undefined}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                active
                  ? "border-brand bg-brand-soft text-brand"
                  : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {roleTemplateLabel(role)}
            </Link>
          );
        })}
      </nav>

      <RoleTemplateEditor template={template} sections={sections} entryMap={entryMap} />

      <p className="rounded-2xl border border-border bg-muted/40 px-4 py-3 text-xs leading-5 text-muted-foreground">
        Super admin is immutable and always holds wildcard access to every
        current and future feature, including{" "}
        <code className="rounded bg-background/60 px-1 py-0.5">
          admin.users.*
        </code>{" "}
        and{" "}
        <code className="rounded bg-background/60 px-1 py-0.5">
          admin.roles.*
        </code>
        . Those super-admin-only capabilities are never offered to the other
        roles.
      </p>
    </div>
  );
}

function RoleTemplateEditor({
  template,
  sections,
  entryMap,
}: {
  template: RoleTemplate;
  sections: ReturnType<typeof getCapabilitySections>;
  entryMap: Map<
    string,
    RoleTemplate["entries"][number]
  >;
}) {
  const availableSections = sections
    .map((section) => ({
      ...section,
      options: section.options.filter(
        (option) =>
          entryMap.has(option.id) &&
          !option.superAdminOnly &&
          !option.alwaysGranted,
      ),
    }))
    .filter((section) => section.options.length > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            {roleTemplateLabel(template.role)}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {template.enabledCount} of {template.totalCount} capabilities
            enabled by default.
          </p>
        </div>
        <form action={resetRoleTemplateFormAction}>
          <input type="hidden" name="role" value={template.role} />
          <button type="submit" className={secondaryButtonClass}>
            Reset to defaults
          </button>
        </form>
      </div>

      <form action={saveRoleTemplateFormAction} className="space-y-4">
        <input type="hidden" name="role" value={template.role} />
        {availableSections.map((section) => (
          <fieldset
            key={section.id}
            className="rounded-2xl border border-border bg-card p-4 sm:p-5"
          >
            <legend className="px-1 text-sm font-semibold text-foreground">
              {section.label}
            </legend>
            {section.description ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {section.description}
              </p>
            ) : null}
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {section.options.map((option) => {
                const entry = entryMap.get(option.id);
                return (
                  <label
                    key={option.id}
                    className="flex items-start gap-2.5 rounded-xl border border-border bg-background px-3 py-2 text-xs"
                  >
                    <input
                      type="checkbox"
                      name="capability"
                      value={option.id}
                      defaultChecked={entry?.allowed ?? false}
                      className="mt-0.5 size-3.5 shrink-0 accent-brand"
                    />
                    <span>
                      <span className="block font-medium text-foreground">
                        {option.label}
                      </span>
                      {option.description ? (
                        <span className="mt-0.5 block text-muted-foreground">
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
        <div>
          <button type="submit" className={buttonClass}>
            Save {roleTemplateLabel(template.role)} template
          </button>
        </div>
      </form>
    </div>
  );
}

export const instant = false;
