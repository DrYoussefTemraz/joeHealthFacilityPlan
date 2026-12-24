# Database-saved plans and structured PDF export — phased plan and tracker

Status: complete
Owner: JoeHealthPlan
Last updated: 2026-12-24

## Goal

Move planner persistence from browser `localStorage` to the database so a
planner user can save a draft automatically, explicitly mark a plan complete,
and export a well-structured PDF of the plan for a specific site, floor, room,
staffing and supporting schedules. An administrator can review any saved plan,
override/edit it in the planner, edit its metadata and notes, delete it with
the admin delete password, or download its PDF.

## Agreed decisions

| Topic | Decision |
| --- | --- |
| Ownership before users | Anonymous HttpOnly cookie workspace token; only a reference token is kept in the browser. Plan content stays in Postgres. |
| Draft saving | Debounced database autosave after planner changes. No ongoing `localStorage` plan writes. |
| Completion | Explicit **Save & complete** action stores the latest building and marks the plan `completed`. |
| Existing browser drafts | Read legacy `localStorage` drafts once and offer **Import draft to database** or **Discard**. |
| Admin override | Admin list/view/edit/delete; admin edits save through the same planner UI with `lastEditedBy = "admin"` and increment the revision. |
| Conflict handling | Every save sends `expectedRevision`; a stale planner save is rejected with a conflict response. The planner can load the admin's latest version or save its work as a new copy. |
| Admin delete | Password-gated with `ADMIN_DELETE_PASSWORD` (same policy as existing destructive admin actions). |
| PDF export | Server-generated PDF with `@react-pdf/renderer` from the saved database record via a route handler. No print-dialog dependency. |
| PDF content | Cover, executive summary, site limits, floors, rooms, room detail appendix, staffing, bill of materials, services (healthcare), design/IPC (healthcare), university coverage (universities), accessibility, plan of action, plus preliminary-estimate disclaimers. |
| Money / area units | Money remains cents internally and is formatted as USD in PDF/UI; areas remain square metres. |

## Data model

Add `PlannerPlan` to `prisma/schema.prisma`:

- `id` cuid primary key
- `vertical` (`healthcare` | `hospitality` | `universities`)
- `name`
- `status` (`draft` | `completed`)
- `ownerName?`, `ownerEmail?`
- `data` JSON — full normalized `BuildingPlan`
- `summary` JSON? — server-computed KPIs snapshot for lists and quick review
- `revision` Int — starts at 1, increments on every save/override
- `lastEditedBy` (`planner` | `admin`)
- `editTokenHash?` — SHA-256 hash of the anonymous browser token
- `adminNotes?`
- `completedAt?`
- `createdAt`, `updatedAt`
- Indexes on `editTokenHash`, `vertical`, `status`, `updatedAt`

## Implementation map

| Path | Purpose |
| --- | --- |
| `src/lib/types.ts` | Serializable plan metadata/snapshot/conflict types |
| `src/lib/planner-plans.ts` | Server-only token hashing, plan mappers, normalized payload validation, KPI snapshot builder, ownership lookups |
| `src/app/planner/actions.ts` | Cookie-owned autosave, complete and fork-copy Server Actions |
| `src/app/admin/actions/plans.ts` | Admin override save, metadata update, password-gated delete |
| `src/app/api/plans/[id]/pdf/route.ts` | Authorized PDF download route handler |
| `src/lib/plans/pdf-document.tsx` | Structured React-PDF document |
| `src/components/planner/hooks/use-plan-persistence.ts` | Autosave queue, revision conflict state, completion, legacy import helpers |
| `src/components/planner/planner-save-bar.tsx` | Database status, complete button, PDF download, conflict/retry controls |
| `src/app/admin/plans/*` | Admin list, view, edit and metadata screens |
| `src/lib/admin/plans.ts` | Uncached admin queries/mutations for saved plans |
| `src/proxy.ts` | Allow `/admin/plans` routes through the admin route guard |
| `src/components/admin/*` | Admin nav link, overview card, delete form |
| `docs/planner-save-pdf-plan.md` | This tracker |

## Phase 1 — Schema, domain types and server helpers

- [x] Add `PlannerPlan` model and create/apply Prisma migration
- [x] Add `PlannerPlanStatus`, `PlannerPlanEditor`, `PlannerPlanMeta`,
      `SavedPlannerPlan`, `PlannerPlanSummary`, `PlannerPlanSaveResult`
- [x] Add server-only `src/lib/planner-plans.ts`:
  - [x] cookie name, random token creation, SHA-256 hashing
  - [x] payload normalization via `migrateBuildingPlan` + size/count limits
  - [x] serializable DB record mapper
  - [x] catalog-based KPI snapshot (floors, rooms, beds/seats, area, asset cost, staffing FTE, services, accessibility)
  - [x] owner lookup by token hash + vertical
- [x] Ensure all return values are serializable (no Prisma records / `BigInt` / `Date`)

## Phase 2 — Planner persistence APIs and actions

- [x] `savePlannerPlanAction`:
  - [x] read/set HttpOnly `jhp_planner_token` cookie (Secure in production, SameSite=Lax, 1 year)
  - [x] create plan when no id, hash and store owner token
  - [x] update only when owner token matches
  - [x] reject stale `expectedRevision` with latest metadata/building
  - [x] fork-to-new-copy path issues a new token cookie
  - [x] recompute summary server-side and increment revision
- [x] `completePlannerPlanAction` atomically saves latest building and marks
      completed (sets `completedAt`); supports first save + complete
- [x] `adminSavePlannerPlanAction` guarded by `isAdminDashboardEnabled()`,
      saves as `lastEditedBy = "admin"`, honours revision checks, allows
      admin to override planner data
- [x] `updateAdminPlanMetaAction` updates owner/status/notes as admin
- [x] `deleteAdminPlanAction` requires admin guard + delete password

## Phase 3 — Planner UI: autosave, complete, PDF, legacy import

- [x] Refactor `useBuildingPlan` to accept a server-provided initial plan and
      stop writing full plans to `localStorage`
- [x] `usePlanPersistence`:
  - [x] debounced autosave to DB on building changes
  - [x] statuses: new/unsaved, dirty, saving, saved, completed, error, conflict
  - [x] retry failed save, queue changes made while a save is in flight
  - [x] conflict actions: load latest admin version / save as a new copy
  - [x] explicit Save & complete
  - [x] before-unload warning while changes are unsaved/saving/conflicted
- [x] `PlannerSaveBar` in the planner header area:
  - [x] database save status + revision/last edit time
  - [x] Save & complete button with confirmation
  - [x] Download PDF link enabled for saved, non-dirty plans
  - [x] conflict and error messages with recovery actions
- [x] Planner pages read saved plan by cookie on the server inside a
      `<Suspense>` boundary; pass serializable initial plan to the shell
- [x] One-time legacy `localStorage` draft detection with import/discard banner
- [x] Admin edit mode reuses `BuildingPlanner` with admin save action

## Phase 4 — Admin plans section

- [x] `src/lib/admin/plans.ts` uncached list/get/queries + stats
- [x] Add **Planner plans** link and icon in admin sidebar; update proxy guard
      for `/admin/plans`, `/admin/plans/[id]`, `/admin/plans/[id]/edit`
- [x] `/admin/plans` list: search, planner/status filters, pagination, summary
      columns (planner, owner, status, last editor, revision, updated), actions
      View / Edit / PDF / Delete
- [x] `/admin/plans/[id]` read-only structured review: metadata, notes, KPI
      snapshot, site, floors, rooms, staffing and action plan preview
- [x] `/admin/plans/[id]/edit`: admin metadata form (owner, status, notes) +
      shared planner editor in admin autosave mode
- [x] Add Planner plans overview card/count to `/admin` and update copy
- [x] Password-gated delete confirmation on list/detail/edit screens

## Phase 5 — Structured PDF export

- [x] Add `@react-pdf/renderer`
- [x] Build `src/lib/plans/pdf-document.tsx` with page header/footer, page
      numbers, repeated table headers and ASCII-safe text formatting
- [x] Include sections:
  - [x] Cover page
  - [x] Executive summary
  - [x] Site & building limits
  - [x] Floor schedule
  - [x] Room schedule grouped by floor/category
  - [x] Room detail appendix (area, capacity, bathroom/accessibility, assets, services, staffing department)
  - [x] Staffing departments/roles/lines with 48-hour FTE
  - [x] Bill of materials grouped by priority/category with totals
  - [x] Services schedule and charges (healthcare)
  - [x] Design requirements & IPC summary (healthcare)
  - [x] University programmes coverage (universities)
  - [x] Bathrooms & accessibility summary/checks
  - [x] Plan of action steps/connections
  - [x] Preliminary-estimate disclaimers
- [x] Route handler `/api/plans/[id]/pdf`:
  - [x] authorize admin or owner cookie
  - [x] load canonical plan from DB, catalog and calculations fresh
  - [x] return `application/pdf` with safe filename, `no-store`
  - [x] export only saved data (client disables while dirty)

## Phase 6 — Verification and polish

- [x] Database migration applied; Prisma client generated
- [x] Planner autosave creates a plan; reload restores it from DB
- [x] Save & complete marks status completed with timestamp
- [x] Planner edits after completion still save and admin sees updated revision
- [x] Admin list/view/edit/delete works; admin edit sets `lastEditedBy = admin`
- [x] Stale planner tab receives conflict and can load latest or save a copy
- [x] Delete requires password; non-admin API/action access rejected
- [x] PDF downloads with all sections and valid content-type; unauthorized
      request cannot download another browser's plan
- [x] Legacy localStorage draft import works and removes the legacy key
- [x] Empty states, mobile layout, focus states, dark mode intact
- [x] `npx tsc --noEmit`, `npm run lint`, `npm run build` all clean
- [x] Update this tracker status log

## Verification log

- 2026-12-17: Plan created; dependency install completed.

- 2026-12-17: Added `PlannerPlan` Prisma model and migration
  `20261217111956_add_planner_plans` (applied to Neon); installed
  `@react-pdf/renderer@4.9.2`.
- 2026-12-17: Added planner plan API/actions, autosave persistence hook, save bar,
  legacy localStorage import banner, admin plans list/detail/edit/delete screens,
  proxy whitelist and admin navigation/stats.
- 2026-12-17: Added shared report builder and 14-section PDF document; fixed a
  React-PDF footer pagination crash (`unsupported number` caused by
  `position: absolute` + `bottom` on the fixed footer) by anchoring the footer
  with `top: 812`. Verified `/api/plans/[id]/pdf` returns `%PDF-`
  (`application/pdf`, `no-store, private`).
- 2026-12-24: Polished PDF output: removed duplicated "planner" in the cover
  brand line, corrected vertical nouns/titles, added `minPresenceAhead` on
  sections to avoid orphaned headings, fixed executive-summary spacing, and
  made university executive summary report student seats and programme-selection
  wording instead of bed counts.
- 2026-12-24: End-to-end browser flow passed (CDP against dev server):
  - Loading the example hospital creates a DB plan; no full plan is written to
    `localStorage`.
  - Reload restores the DB plan; autosave bumps revision; owner name/email
    persist.
  - **Save & complete** sets status `completed`; PDF link appears and downloads
    a valid 143 KB, 24-page PDF for a 27-room hospital.
  - Editing after completion still autosaves and keeps status `completed`.
  - Admin list shows the plan/owner; admin detail shows all required sections.
  - Admin planner editor override saves `lastEditedBy = "admin"`, bumps revision
    and renames the plan; subsequent planner edit conflicts (`Update conflict`).
  - Conflict recovery verified: **Load latest version** refreshes the planner;
    **Save my work as a copy** creates a distinct plan.
  - Admin metadata form saves owner/status/notes.
  - Delete rejects a wrong password with an error and deletes with the correct
    password, redirecting to `/admin/plans?deleted=1` with the success banner.
  - Legacy `localStorage` draft shows the one-time import banner; **Import draft
    to database** saves it, removes the legacy key and the plan appears in admin.
- 2026-12-24: Hotel (`hotel-select-service`, 39-page PDF) and university
  (`university-health-sciences-campus`, 28-page PDF) example plans verified:
  autosave, reload restore, PDF download 200 `%PDF-`, and rendered pages
  inspected for cover, executive summary, floors, rooms, room appendix, staffing,
  BOM, services, accessibility and action plan.
- 2026-12-24: Production access check (`next start`, `ADMIN_DASHBOARD_OPEN`
  unset): `/api/plans/[id]/pdf` without cookie, with a bogus cookie, with a
  mismatched owner cookie, or for a missing plan returns 404; matching owner
  cookie returns 200 `application/pdf`; `/admin/plans` returns 404.
- 2026-12-24: `npx tsc --noEmit`, `npm run lint` and `npm run build` pass.
  Temporary test scripts removed and test plans deleted from Neon.

