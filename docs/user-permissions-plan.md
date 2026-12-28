# User permissions, rules and sign-in access — phased plan and tracker

Goal: make access to every planner function and admin dashboard action
explicit and controllable by super admins, through editable role templates plus
per-user allow/deny overrides, while isolating planner verticals and keeping
guests on the public site only.

## Agreed decisions

| Topic | Decision |
| --- | --- |
| Guests / anonymous | Public site sections only (home, facilities, contact, login/signup). No planner links or URLs; `/planner/*` redirects to `/login`. |
| Pending / suspended | Account/pending pages only. Planner URLs redirect to `/pending`. |
| Read vs edit | Each planner step has a view capability; edit capabilities are separate. View-only steps render their real values with a "View only" badge and disabled controls. |
| Role templates | Super admin edits role-wide defaults (guest, planner, reviewer, admin); code defaults seed them. Super admin is immutable `*`. |
| Per-user overrides | Explicit allow and deny overrides on top of role defaults; deny wins. Planner overrides only apply inside granted verticals. |
| Vertical isolation | Active planners (and admins with planner access) only see/explore verticals granted in `PlannerVerticalAccess`. |
| Admin planner access | No planner access by default; only when explicitly granted (vertical + planner capabilities). |
| User management | `/admin/users` and all `admin.users.*` stay strictly super-admin-only. Role templates (`/admin/roles`) are also super-admin-only. |
| Reviewer comments | Permission keys are reserved in the catalogue; sharing/comments ship in the next phase. |

## Default role templates

| Role | Default capabilities |
| --- | --- |
| Guest | None beyond public pages |
| Pending / suspended | `account.read` only |
| Planner | All planner capabilities inside granted verticals (view/edit steps, add/remove rooms, actions, summary tabs, action plan, export PDF) + `account.read` |
| Reviewer | `account.read` (comments reserved for next phase) |
| Admin | All admin dashboard capabilities except `admin.users.*`/`admin.roles.*` + `api.plans.pdf` + `account.read`; no planner capabilities |
| Super admin | `*` |

## Phase 1 — Permission catalogue and resolution engine

- [x] `src/lib/auth/permissions.ts`: capability definitions, groups/labels, role defaults, capability→permission expansion, override resolution, planner capability helper, override validation.
- [x] `src/lib/auth/roles.ts`: add `permissions` to `AuthViewer`; derive `viewerPermissions`, access context, planner explore/write/action helpers from effective permissions; guest = no planner access.
- [x] Unit tests for resolution matrix, vertical gating, deny overrides, wildcards, status gates (`permissions.test.ts`, `roles.test.ts`).

## Phase 2 — Prisma models, store and viewer hydration

- [x] `RolePermission` model (`role`, `capability`, `allowed`, `updatedById`, timestamps; unique `(role, capability)`).
- [x] `UserPermission` model (`userId`, `permission`, `effect`, `grantedById`, timestamps; unique `(userId, permission)`).
- [x] Migration `20261227120000_add_role_and_user_permissions` created and applied.
- [x] `src/lib/auth/permission-store.ts`: role template load/seed/save, user override load/save, validation, `parseOverrideFormEntries`.
- [x] `getViewer()` hydrates effective permissions and override list from the database.
- [x] `updateUserAccessRecord` accepts overrides and saves verticals for planner/admin; clears overrides for super admins and pending/suspended accounts.
- [x] Store tests with mocked Prisma (`permission-store.test.ts`, `viewer.test.ts`).

## Phase 3 — Server-side enforcement

- [x] Planner actions (`save`, `complete`) require their specific planner action permissions; PDF route requires `api.plans.pdf` plus owner export or admin plan read.
- [x] Admin guard exposes per-permission checks (`requireAdminRoutePage`, `requireAdminShellPage`, `getSuperAdminRouteViewer`); admin record actions require `admin.entity.<key>.create/update/delete`; admin plan actions require `admin.plans.*`.
- [x] Admin layout/nav/pages filter by effective permissions; `/admin/users` and `/admin/roles` stay super-admin-only.
- [x] Account and admin tests updated, plus `admin/actions/roles.test.ts` and route-coverage coverage for role-template actions.

## Phase 4 — Planner access, vertical isolation and public navigation

- [x] Planner shell blocks guests (`/login`), pending/suspended (`/pending`) and ungranted verticals (`/account?denied=planner`); passes capabilities and allowed verticals to the client workspace.
- [x] Section route validates step permission before rendering; falls back to the first allowed step or a denied state.
- [x] Planner switcher shows only accessible verticals.
- [x] Site header/footer navigation and home planner links filter by permission; guests see public sections only.
- [x] Account page shows effective access summary and planner links only for accessible verticals.
- [x] Tests updated for guest/pending/planner vertical isolation (roles, guards, site-nav, planner-nav).

## Phase 5 — Planner read-only/edit UI capabilities

- [x] `BuildingPlanner` accepts `capabilities`; hides unauthorised steps; passes read-only/edit flags into steps; opens only allowed step.
- [x] `PlannerStepNav` filters steps; step header and action-plan panel show the single "View only" badge when viewable but not editable.
- [x] Site step read-only when `site.edit` is missing.
- [x] Floors & layout step: add/remove/rename floor, floor settings and non-room areas gated by `floors.edit`.
- [x] Rooms & beds step: add room, remove room and room settings gated by `rooms.add` / `rooms.remove` / `rooms.edit`; read-only values visible.
- [x] Fit-out step: asset/service edits gated by `fitout.edit`; read-only values visible.
- [x] Staffing step: department inclusion, assignments, counts and resets gated by `staffing.edit`.
- [x] Review step: summary tabs filtered by summary permissions; action plan edit and export/print gated; save/complete/PDF/load-example/reset in header and save bar gated.
- [x] Persistence only saves/completes when permitted (`readOnly` guard); local-only copy distinguishes `readonly` (view only) from `nosave` (edit locally, cannot save).
- [x] Component tests for view-only and edit states (`read-only-ui.test.tsx`, `room-settings.test.tsx`, `staffing-workspace.test.tsx`).

## Phase 6 — Admin UI for role templates and per-user overrides

- [x] `/admin/roles` page: super admin edits guest/planner/reviewer/admin templates and resets to defaults (`admin.roles.read` / `admin.roles.update`).
- [x] `/admin/users`: per-user three-state permission editor (role default / allow / deny) grouped by area and vertical, saved with role/status/verticals; template defaults shown beside each control.
- [x] User list shows override counts; account page access summary reflects effective permissions.
- [x] Route registry entries (`admin.roles`, `admin.roles.save`, `admin.roles.reset`), route-coverage test updates, admin action tests.

## Phase 7 — Documentation and verification

- [x] Update `AGENTS.md` and `README.md` for the new permission model, guest/pending rules, vertical isolation and admin permission UI.
- [x] `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run test:coverage`, `npm run build`.
- [x] Live spot checks against a production build (51/51 passed): guest public-only and `/planner/*` + `/admin` redirect to `/login`; pending/suspended redirect to `/pending`; reviewer and admin-without-grant blocked from planners; hospital-only planner sees no hotel/university planner and cannot open ungranted steps; view-only step shows a single **View only** badge with disabled inputs; edit-without-save shows the `nosave` notice; denied PDF returns 404; admin without entity permission cannot open that page and the overview hides ungranted review requests; admin with only an explicit planner grant gets view-only access scoped to that vertical; super admin opens `/admin/roles` and `/admin/users`; temporary test users and plan were removed afterwards.
