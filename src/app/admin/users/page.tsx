import { headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";

import {
  createInvitationFormAction,
  createPasswordResetFormAction,
  createPasswordResetRequestLinkFormAction,
  dismissPasswordResetRequestFormAction,
  revokeInvitationFormAction,
  revokeUserSessionsFormAction,
  updateUserAccessFormAction,
} from "@/app/admin/actions/users";
import { AdminBanner } from "@/components/admin/banner";
import { AdminPageHeader } from "@/components/admin/page-header";
import { CopyLinkField } from "@/components/auth/copy-link-button";
import { Badge } from "@/components/badge";
import { AdminFormSkeleton } from "@/components/loading/route-skeletons";
import { requireSuperAdminPage } from "@/lib/auth/guards";
import {
  listRecentInvitations,
  listUsersWithAccess,
} from "@/lib/auth/invitations";
import {
  loadRoleCapabilityMap,
} from "@/lib/auth/permission-store";
import {
  getCapabilitySections,
  permissionForCapability,
  sanitizeVerticals,
  type CapabilityOption,
  type CapabilitySection,
  type PermissionOverride,
} from "@/lib/auth/permissions";
import { listPendingPasswordResetRequests } from "@/lib/auth/password-reset";
import {
  USER_ROLES,
  roleLabel,
  statusLabel,
  type UserRole,
  type UserStatus,
} from "@/lib/auth/roles";
import { plannerVerticals } from "@/lib/planner-verticals";
import { getPlannerVerticals } from "@/lib/routes/registry";

const inputClass =
  "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand";

const labelClass = "text-xs font-medium text-muted-foreground";

const buttonClass =
  "inline-flex items-center justify-center rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClass =
  "inline-flex items-center justify-center rounded-full border border-border bg-background px-4 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-60";

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(iso));
}

function verticalLabel(vertical: string): string {
  const key = vertical as keyof typeof plannerVerticals;
  return plannerVerticals[key]?.theme.switcherLabel ?? vertical;
}

function statusVariant(status: UserStatus) {
  return status === "active" ? "good" : status === "suspended" ? "crit" : "warn";
}

function resetRequestAccountLabel(
  status: UserStatus | "missing",
): string {
  switch (status) {
    case "active":
      return "Active";
    case "pending":
      return "Pending approval";
    case "suspended":
      return "Suspended";
    case "missing":
      return "Account missing";
  }
}

function resetRequestAccountVariant(status: UserStatus | "missing") {
  switch (status) {
    case "active":
      return "good" as const;
    case "suspended":
      return "crit" as const;
    case "pending":
      return "warn" as const;
    case "missing":
      return "neutral" as const;
  }
}

function inviteRoleLabel(role: string): string {
  return USER_ROLES.includes(role as UserRole)
    ? roleLabel(role as UserRole)
    : role;
}

type SearchParams = Record<string, string | string[] | undefined>;

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<AdminFormSkeleton />}>
      <AdminUsersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminUsersContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();
  const viewer = await requireSuperAdminPage("/admin/users");
  const query = await searchParams;
  const [users, invitations, resetRequests, roleCapabilityMap] =
    await Promise.all([
      listUsersWithAccess(),
      listRecentInvitations(30),
      listPendingPasswordResetRequests(),
      loadRoleCapabilityMap(),
    ]);
  const permissionSections = getCapabilitySections();

  const error = param(query.error);
  const saved = param(query.saved);
  const inviteToken = param(query.inviteToken);
  const inviteEmail = param(query.inviteEmail);
  const resetToken = param(query.resetToken);
  const resetEmail = param(query.resetEmail);

  const configuredOrigin = process.env.AUTH_URL?.trim().replace(/\/+$/, "");
  let origin = configuredOrigin;
  if (!origin) {
    const headerStore = await headers();
    const host =
      headerStore.get("x-forwarded-host") ??
      headerStore.get("host") ??
      "localhost:3000";
    const proto =
      headerStore.get("x-forwarded-proto") ??
      (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
    origin = `${proto}://${host}`;
  }

  const pendingInvites = invitations.filter(
    (invitation) => invitation.status === "pending",
  );
  const activeCount = users.filter((user) => user.status === "active").length;
  const pendingCount = users.filter((user) => user.status === "pending").length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Users & access"
        title="Users, roles and invitations"
        description={`Approve planner accounts, assign roles, grant planner verticals, review "Forgot password?" requests and generate one-time invitation or password-reset links. Signed in as ${viewer.email}.`}
      />

      {error ? (
        <AdminBanner variant="error" title="Action failed">
          {error}
        </AdminBanner>
      ) : null}
      {saved === "user" ? (
        <AdminBanner variant="success" title="User updated">
          Role, status, planner vertical access and permission overrides were
          saved. Changes take effect immediately.
        </AdminBanner>
      ) : null}
      {saved === "revoked" ? (
        <AdminBanner variant="success" title="Invitation revoked">
          The invitation link can no longer be used.
        </AdminBanner>
      ) : null}
      {saved === "sessions" ? (
        <AdminBanner variant="success" title="Sessions signed out">
          Every existing sign-in cookie for that user is now invalid. They must
          sign in again.
        </AdminBanner>
      ) : null}
      {saved === "reset-request-dismissed" ? (
        <AdminBanner variant="success" title="Reset request dismissed">
          The request was removed from the queue. The account owner was not
          sent a reset link.
        </AdminBanner>
      ) : null}

      {inviteToken ? (
        <AdminBanner variant="info" title="Copy the invitation link now">
          <p>
            This link is shown once and cannot be recovered. It expires in seven
            days and is for {inviteEmail || "the invited email"}.
          </p>
          <div className="mt-3">
            <CopyLinkField
              label="Invitation link"
              value={`${origin}/invite/${encodeURIComponent(inviteToken)}`}
            />
          </div>
        </AdminBanner>
      ) : null}

      {resetToken ? (
        <AdminBanner variant="info" title="Copy the password reset link now">
          <p>
            This link is shown once and cannot be recovered. It expires in 24
            hours and is for {resetEmail || "the selected user"}.
          </p>
          <div className="mt-3">
            <CopyLinkField
              label="Password reset link"
              value={`${origin}/reset-password/${encodeURIComponent(resetToken)}`}
            />
          </div>
        </AdminBanner>
      ) : null}

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            Password reset requests ({resetRequests.length} pending)
          </h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Submitted from <strong>Forgot password?</strong> by active accounts
            of any role. Generate a one-time link, copy it into your manual
            reply, then dismiss or let it clear automatically after it is used.
            The account is re-checked for active status before a link is issued.
          </p>
        </div>
        {resetRequests.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-muted/40 px-4 py-6 text-sm text-muted-foreground">
            No pending password reset requests.
          </p>
        ) : (
          <ul className="space-y-3">
            {resetRequests.map((request) => {
              const active = request.accountStatus === "active";
              return (
                <li
                  key={request.id}
                  className="rounded-2xl border border-border bg-card p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="break-all text-sm font-semibold text-foreground">
                          {request.email}
                        </p>
                        <Badge
                          variant={resetRequestAccountVariant(
                            request.accountStatus,
                          )}
                        >
                          {resetRequestAccountLabel(request.accountStatus)}
                        </Badge>
                        {request.role ? (
                          <Badge variant="neutral">
                            {roleLabel(request.role)}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Requested {formatDate(request.createdAt)} UTC
                        {!active
                          ? " · account is no longer active, so a link cannot be issued"
                          : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <form action={createPasswordResetRequestLinkFormAction}>
                        <input
                          type="hidden"
                          name="requestId"
                          value={request.id}
                        />
                        <input
                          type="hidden"
                          name="email"
                          value={request.email}
                        />
                        <button
                          type="submit"
                          className={buttonClass}
                          disabled={!active}
                          title={
                            active
                              ? `Create a one-time password reset link for ${request.email}`
                              : "The account is no longer active"
                          }
                        >
                          Create reset link
                        </button>
                      </form>
                      <form action={dismissPasswordResetRequestFormAction}>
                        <input
                          type="hidden"
                          name="requestId"
                          value={request.id}
                        />
                        <button type="submit" className={secondaryButtonClass}>
                          Dismiss
                        </button>
                      </form>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-foreground">
          Invite a user
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Invited users activate with the invited role and planner verticals.
          Permissions start from the role template and can be overridden per
          user after acceptance. Reviewer accounts only see shared plans when
          plan sharing lands.
        </p>
        <form
          action={createInvitationFormAction}
          className="mt-4 grid gap-4 sm:grid-cols-2"
        >
          <label className="block">
            <span className={labelClass}>Email</span>
            <input
              type="email"
              name="email"
              required
              maxLength={254}
              placeholder="name@organisation.com"
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Role</span>
            <select name="role" defaultValue="planner" className={inputClass}>
              <option value="planner">Planner</option>
              <option value="reviewer">Reviewer / client</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <fieldset className="sm:col-span-2">
            <legend className={labelClass}>
              Planner verticals (grant planner access to planner and admin
              roles)
            </legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {getPlannerVerticals().map((vertical) => (
                <label
                  key={vertical}
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground"
                >
                  <input
                    type="checkbox"
                    name="verticals"
                    value={vertical}
                    defaultChecked={vertical === "healthcare"}
                    className="size-3.5 accent-brand"
                  />
                  {plannerVerticals[vertical].label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="sm:col-span-2">
            <button type="submit" className={buttonClass}>
              Create one-time invitation link
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Accounts ({users.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              {activeCount} active · {pendingCount} pending approval
            </p>
          </div>
        </div>

        {users.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-muted/40 px-4 py-6 text-sm text-muted-foreground">
            No accounts yet. The first super admin is created with the bootstrap
            CLI.
          </p>
        ) : (
          <ul className="space-y-3">
            {users.map((user) => {
              const displayName = user.name || user.email || "Unnamed user";
              return (
                <li
                  key={user.id}
                  className="rounded-2xl border border-border bg-card p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-foreground">
                          {displayName}
                        </p>
                        <Badge
                          variant={user.role === "super_admin" ? "brand" : "neutral"}
                        >
                          {roleLabel(user.role)}
                        </Badge>
                        <Badge variant={statusVariant(user.status)}>
                          {statusLabel(user.status)}
                        </Badge>
                        {user.hasPassword ? (
                          <Badge variant="neutral">Password</Badge>
                        ) : null}
                        {user.hasGoogle ? (
                          <Badge variant="neutral">Google</Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 break-all text-xs text-muted-foreground">
                        {user.email ?? "No email"} · created{" "}
                        {formatDate(user.createdAt)} UTC
                      </p>
                      {(user.role === "planner" || user.role === "admin") &&
                      user.verticals.length > 0 ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Verticals: {user.verticals.map(verticalLabel).join(", ")}
                        </p>
                      ) : null}
                      {user.overrides.length > 0 ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {user.overrides.length} permission override
                          {user.overrides.length === 1 ? "" : "s"}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <form action={createPasswordResetFormAction}>
                        <input type="hidden" name="userId" value={user.id} />
                        <input
                          type="hidden"
                          name="email"
                          value={user.email ?? ""}
                        />
                        <button
                          type="submit"
                          className={secondaryButtonClass}
                          title={
                            user.email
                              ? `Create a one-time password reset link for ${user.email}`
                              : "This account has no email address"
                          }
                          disabled={!user.email}
                        >
                          Reset password link
                        </button>
                      </form>
                      <form action={revokeUserSessionsFormAction}>
                        <input type="hidden" name="userId" value={user.id} />
                        <button
                          type="submit"
                          className={secondaryButtonClass}
                          title={`Sign out all existing sessions for ${displayName}`}
                        >
                          Sign out sessions
                        </button>
                      </form>
                    </div>
                  </div>

                  <details className="mt-4">
                    <summary className="cursor-pointer text-xs font-semibold text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                      Edit role, status, planner access and permissions
                    </summary>
                    <form
                      action={updateUserAccessFormAction}
                      className="mt-3 grid gap-4 border-t border-border pt-4 sm:grid-cols-2"
                    >
                      <input type="hidden" name="userId" value={user.id} />
                      <label className="block">
                        <span className={labelClass}>Role</span>
                        <select
                          name="role"
                          defaultValue={user.role}
                          className={inputClass}
                        >
                          {USER_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {roleLabel(role)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className={labelClass}>Status</span>
                        <select
                          name="status"
                          defaultValue={user.status}
                          className={inputClass}
                        >
                          <option value="pending">Pending approval</option>
                          <option value="active">Active</option>
                          <option value="suspended">Suspended</option>
                        </select>
                      </label>
                      <fieldset className="sm:col-span-2">
                        <legend className={labelClass}>
                          Planner verticals (applied for active planner and
                          admin accounts)
                        </legend>
                        <div className="mt-2 flex flex-wrap gap-3">
                          {getPlannerVerticals().map((vertical) => (
                            <label
                              key={vertical}
                              className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground"
                            >
                              <input
                                type="checkbox"
                                name="verticals"
                                value={vertical}
                                defaultChecked={user.verticals.includes(vertical)}
                                className="size-3.5 accent-brand"
                              />
                              {plannerVerticals[vertical].label}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <div className="sm:col-span-2">
                        <UserPermissionOverrides
                          user={user}
                          sections={permissionSections}
                          roleCapabilityMap={roleCapabilityMap}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <button type="submit" className={buttonClass}>
                          Save access and permissions
                        </button>
                      </div>
                    </form>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">
          Recent invitations ({pendingInvites.length} pending)
        </h2>
        {invitations.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-muted/40 px-4 py-6 text-sm text-muted-foreground">
            No invitations yet. Create a one-time link above to invite a planner,
            reviewer or admin.
          </p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {invitations.map((invitation) => (
              <li
                key={invitation.id}
                className="flex flex-wrap items-start justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="break-all text-sm font-medium text-foreground">
                      {invitation.email}
                    </p>
                    <Badge
                      variant={
                        invitation.status === "pending"
                          ? "warn"
                          : invitation.status === "accepted"
                            ? "good"
                            : "neutral"
                      }
                    >
                      {invitation.status}
                    </Badge>
                    <Badge variant="neutral">
                      {inviteRoleLabel(invitation.role)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {invitation.verticals.length > 0
                      ? `Verticals: ${invitation.verticals.map(verticalLabel).join(", ")} · `
                      : ""}
                    expires {formatDate(invitation.expiresAt)} UTC
                  </p>
                </div>
                {invitation.status === "pending" ? (
                  <form action={revokeInvitationFormAction}>
                    <input
                      type="hidden"
                      name="invitationId"
                      value={invitation.id}
                    />
                    <button type="submit" className={secondaryButtonClass}>
                      Revoke
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}


function UserPermissionOverrides({
  user,
  sections,
  roleCapabilityMap,
}: {
  user: {
    role: UserRole;
    status: UserStatus;
    verticals: string[];
    overrides: PermissionOverride[];
  };
  sections: CapabilitySection[];
  roleCapabilityMap: Record<string, string[]>;
}) {
  if (user.role === "super_admin") {
    return (
      <p className="rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-xs leading-5 text-muted-foreground">
        Super admins always hold wildcard access to every feature, including all
        planner verticals and user management. Per-user permission overrides do
        not apply.
      </p>
    );
  }

  if (user.status !== "active") {
    return (
      <p className="rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-xs leading-5 text-muted-foreground">
        Pending and suspended accounts only receive account access. Activate the
        account before its role and permission template can take effect.
      </p>
    );
  }

  const verticals = sanitizeVerticals(user.verticals);
  const roleDefaults = roleCapabilityMap[user.role] ?? [];
  const overrideMap = new Map(
    user.overrides.map((override) => [override.permission, override.effect]),
  );
  const defaultAllowed = (option: CapabilityOption, vertical?: string) => {
    if (!roleDefaults.includes(option.id)) {
      return false;
    }
    if (option.verticalScoped) {
      return vertical ? verticals.includes(vertical as never) : false;
    }
    return true;
  };

  const rows = sections.flatMap((section) =>
    section.options
      .filter((option) => !option.superAdminOnly && !option.alwaysGranted)
      .flatMap((option) => {
        if (!option.verticalScoped) {
          return [
            {
              key: option.id,
              label: option.label,
              description: option.description,
              defaultAllowed: defaultAllowed(option),
              current: overrideMap.get(option.id) ?? "",
            },
          ];
        }
        return verticals.map((vertical) => {
          const key = permissionForCapability(option.id, vertical);
          return {
            key,
            label: `${option.label} · ${plannerVerticals[vertical].theme.switcherLabel}`,
            description: option.description,
            defaultAllowed: defaultAllowed(option, vertical),
            current: overrideMap.get(key) ?? "",
          };
        });
      }),
  );
  const visibleSections = sections
    .map((section) => {
      const sectionKeys = new Set(
        section.options
          .filter((option) => !option.superAdminOnly && !option.alwaysGranted)
          .flatMap((option) =>
            option.verticalScoped
              ? verticals.map((vertical) =>
                  permissionForCapability(option.id, vertical),
                )
              : [option.id],
          ),
      );
      return {
        ...section,
        rows: rows.filter((row) => sectionKeys.has(row.key)),
      };
    })
    .filter((section) => section.rows.length > 0);

  if (visibleSections.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-xs leading-5 text-muted-foreground">
        Grant at least one planner vertical (or choose an admin/general
        capability) to configure permission overrides. Vertical-scoped planner
        capabilities are only shown for granted verticals.
      </p>
    );
  }

  return (
    <details className="rounded-2xl border border-border bg-background">
      <summary className="cursor-pointer px-3 py-2.5 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        Per-user permission overrides
        <span className="ml-2 font-normal text-muted-foreground">
          {user.overrides.length > 0
            ? `${user.overrides.length} active override${user.overrides.length === 1 ? "" : "s"}`
            : "None — uses the role template"}
        </span>
      </summary>
      <div className="space-y-3 border-t border-border p-3">
        <p className="text-xs leading-5 text-muted-foreground">
          Each capability can use the role template default, be explicitly
          allowed, or be explicitly denied. Deny wins over allow and role
          defaults. Vertical grants still gate every planner capability.
        </p>
        {visibleSections.map((section) => (
          <details
            key={section.id}
            className="rounded-xl border border-border bg-card"
          >
            <summary className="cursor-pointer px-3 py-2 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
              {section.label}
              <span className="ml-2 font-normal text-muted-foreground">
                {section.rows.length}
              </span>
            </summary>
            <div className="grid gap-2 border-t border-border p-3 sm:grid-cols-2">
              {section.rows.map((row) => (
                <label
                  key={row.key}
                  className="grid gap-1.5 rounded-lg border border-border bg-background px-2.5 py-2 text-xs"
                >
                  <span className="font-medium text-foreground">
                    {row.label}
                  </span>
                  {row.description ? (
                    <span className="text-[11px] leading-4 text-muted-foreground">
                      {row.description}
                    </span>
                  ) : null}
                  <select
                    name={`permission:${row.key}`}
                    defaultValue={row.current}
                    className={inputClass}
                    aria-label={`Permission override for ${row.label}`}
                  >
                    <option value="">
                      Role default (
                      {row.defaultAllowed ? "allowed" : "blocked"})
                    </option>
                    <option value="allow">Allow</option>
                    <option value="deny">Deny</option>
                  </select>
                </label>
              ))}
            </div>
          </details>
        ))}
      </div>
    </details>
  );
}
