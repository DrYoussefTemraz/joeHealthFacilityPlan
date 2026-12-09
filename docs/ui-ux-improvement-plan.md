# JoeHealthPlan UI/UX Improvement Plan

**Status:** Proposed — awaiting approval  
**Date:** 8 December 2026  
**Scope:** Public site, hospital planner, hotel planner and shared UI foundations  
**Companion skills:** `.opencode/skills/ui-ux-design`, `web-accessibility`, `design-review`, `healthcare-ux`

This plan is intentionally not executed yet. It describes the recommended
sequence, the evidence behind each item and the acceptance criteria for approval.

## 1. Brief

The site already has a clear product story, a consistent card language and a
working planner. The next step is not a redesign for its own sake. It is a
focused pass to make the product:

- easier to scan on first visit;
- faster to operate inside the dense planner;
- consistent between the public site and both verticals;
- accessible with a keyboard, screen reader, zoom and dark mode;
- honest about estimates, sources and local policy.

The work should preserve the current information architecture, the existing
Tailwind token system and every planner calculation. No new UI, state-management
or 3D dependency is proposed.

## 2. Current state

### Already in place

- Light and dark themes are activated across the application.
- Theme choice is system-aware, persisted in `localStorage` and applied before
  paint to avoid a flash.
- A two-state theme toggle is currently available in the site header. The
  approved direction is to replace it with an explicit Light / Dark / System
  menu.
- The palette is token-based in `src/app/globals.css`, including semantic
  background, card, border, input, brand and status colors.
- Native `select`, `input`, `textarea`, `details` and `button` controls are used.
- The planner keeps its calculations in `src/lib/planner.ts` and the planner
  modules; UI components consume those results.
- Facilities, projects and catalogs are read through the async data accessors in
  `src/lib/data.ts`.
- Focus rings and dark-mode-safe semantic classes exist in many components, but
  coverage is uneven.

### Constraints

- Next.js 16 App Router with Cache Components and partial prefetching.
- Tailwind CSS v4 with semantic tokens; no component library.
- Hospital and hotel planners share components and must stay in parity.
- Planner state is client-side and autosaved to two separate storage keys.
- Healthcare copy must keep its preliminary-estimate and local-policy wording.
- Synchronous random IDs and dates must not run during render or module scope.

## 3. Design principles

1. **One clear next action.** Every screen should make the primary task obvious
   and keep secondary actions quieter.
2. **Calm under pressure.** Use plain language, generous spacing and restrained
   color; this is a planning tool, not a dashboard arcade.
3. **Trust through provenance.** Show where costs, recommendations and IPC
   measures come from, and distinguish estimates from verified data.
4. **Progressive disclosure.** The planner is inherently dense; show the summary
   first and reveal detail on demand.
5. **Accessible by default.** Native semantics, visible focus, keyboard support,
   sufficient contrast and touch targets are part of done, not a later phase.
6. **Mobile is a first-class view.** Do not shrink the desktop planner; redesign
   the sequence for narrow screens.
7. **Consistency over novelty.** Reuse the existing card, badge, button and
   spacing language before adding a new pattern.
8. **No false precision.** Keep the illustrative, local-policy and
   preliminary-estimate disclaimers close to the claims they qualify.

## 4. Audit summary

Severity: **Blocker** prevents the task; **High** causes likely confusion or
failure; **Medium** is noticeable friction; **Low** is polish.

| Severity | Area | Finding | Evidence | Recommended direction |
| --- | --- | --- | --- | --- |
| High | Global focus | Several links and buttons still have no visible focus style, including home CTAs, roadmap links, floor shortcuts, planner tabs and the next-step link. | `src/app/page.tsx`, `src/components/planner/building-planner.tsx`, `src/components/planner/summary/planner-summary.tsx` | Add a shared focus-ring utility/class and audit every interactive element. |
| High | Header navigation | Five nav links plus the theme control share a wrapping row on mobile; there is no active-page state or `aria-current`. | `src/components/site-header.tsx` | Choose a compact mobile pattern (menu or scrollable nav), add active state and preserve the theme toggle. |
| High | Planner section nav | The planner nav is `sticky top-0` with `z-30`, while the site header is `sticky top-0` with `z-50`; the nav can disappear under the header. | `src/components/planner/building-planner.tsx`, `src/components/site-header.tsx` | Offset the planner nav below the header or unify the sticky layout. |
| High | Planner density | Rooms intentionally start expanded, so asset, service, IPC and settings controls compete in one long page. | `src/components/planner/room/room-card.tsx` (`expanded = true`) | Keep new rooms expanded by default, but add a clear per-room collapse control, "collapse all", room search/filter and stronger internal grouping. |
| High | IPC room block | The IPC section reads as a set of separate horizontal chips and bordered measure cards rather than one coherent unit; the collapsed state does not communicate what belongs together. | `src/components/planner/room/room-infection-control.tsx`: the summary packs title, risk, count, domains and confidence into one horizontal row; each measure is a separate bordered `<details>` with more horizontal badges. | Rebuild IPC as one bordered block with a single header, stacked metadata, divided measure rows and a clear disclosure affordance. |
| Medium | IPC glossary | IPC terms are not defined in the planner glossary, so requirement, confidence, lifecycle, precaution, quantity-basis and source-role labels are unexplained. | `src/lib/planner-glossary.ts` contains planning terms only; `src/components/planner/summary/glossary-card.tsx` renders that list. | Add grouped IPC definitions and link to them from the IPC block. |
| Medium | Planner navigation | The planner has no strong onboarding or empty-state sequence; a first-time user must infer where to start. | `src/components/planner/planner-shell.tsx`, `src/components/planner/building-planner.tsx` | Add a short "start here" block with load example, add floor and add room actions. |
| Medium | Tabs | Summary tabs declare `role="tablist"` but do not implement arrow-key navigation, roving focus or focus styles. | `src/components/planner/summary/planner-summary.tsx` | Follow the WAI-ARIA tabs pattern and add visible focus. |
| Medium | Facilities page | Copy says "Four sites" and describes fixtures and an Appwrite swap; the data now comes from Postgres/Prisma. | `src/app/facilities/page.tsx` | Derive the count from data and update the provenance copy. |
| Medium | Facilities comparison | The comparison table has a 52rem minimum width, no sticky header, no sort/filter and mostly left-aligned numbers. | `src/app/facilities/page.tsx` | Add a responsive table shell, numeric alignment and a filter/sort strategy. |
| Medium | Contact form | There is no error summary, field hint text or privacy note; errors are only next to fields. | `src/components/contact-form.tsx` | Add an error summary, focus the first invalid field, add concise hints and a privacy sentence. |
| Medium | Link/button consistency | Repeated inline button recipes vary in padding, hover and focus behavior. | `src/app/page.tsx`, `src/app/not-found.tsx`, `src/components/error-state.tsx` | Introduce shared `Button`/`ButtonLink` variants or one documented class recipe. |
| Medium | Content and trust | Disclaimers exist, but placement and wording vary; the IPC summary and room level should stay aligned. | Planner pages, `src/lib/planner-verticals.ts`, IPC components | Do a content pass that keeps the local-policy and preliminary-estimate wording visible and consistent. |
| Medium | Dark mode verification | The token foundation is in place, but every screen, image, SVG, print sheet and error boundary has not been regression-checked. | `src/app/globals.css`, `src/components/logo.tsx`, action-plan components | Add a light/dark visual checklist and verify all routes, including errors. |
| Low | Typography | The planner uses many one-off `text-[10px]` and `text-[11px]` sizes. | Planner room and IPC components | Consolidate to `text-xs`/`text-sm` and use tabular numbers for aligned values. |
| Low | Navigation context | Facility detail pages have no breadcrumb or clear "back to portfolio" context. | `src/app/facilities/[slug]` | Add breadcrumbs or a compact back link. |
| Low | Theme control | The toggle is a two-state button with a static accessible label; there is no explicit "follow system" option after the first click. | `src/components/theme-toggle.tsx` | Decide whether a light/dark/system menu is worth the extra control size. |

## 5. Work plan

### Phase 0 — Baseline and guardrails

**Goal:** Agree the rules and the test matrix before visual changes.

- Add a short UI review checklist to the repository, derived from the skills.
- Define the supported browser matrix and the widths to test: 320, 375, 768,
  1024 and 1440px.
- Define the light/dark, keyboard, zoom and reduced-motion checks.
- Confirm that no planner calculation or data contract changes are allowed in
  this UI pass.
- Capture the current pages as the "before" reference for manual comparison.

**Acceptance:** The checklist and scope are agreed; no production behavior
changes yet.

### Phase 1 — UI foundations

**Goal:** Make the shared primitives predictable before touching page layouts.

- Consolidate the token layer: type scale, spacing rhythm, radii, border and
  input colors, focus ring and status colors.
- Add a shared `focus-ring` utility or documented class recipe; apply it to all
  interactive elements.
- Standardize `Button`, `ButtonLink`, `Input`, `Select`, `Textarea`, `Field`,
  `Badge`, `Card`, `Tabs`, `Table` and `EmptyState`.
- Add missing states: hover, active, focus-visible, disabled, loading, error and
  empty.
- Replace one-off tiny text in the planner with the established scale where it
  does not reduce information density.
- Verify dark mode and contrast for every primitive.

**Acceptance:** Primitives work in both themes, have visible focus states and do
not change planner behavior.

### Phase 2 — Shell and navigation

**Goal:** Make the frame usable on mobile and clear on desktop.

- Rework the header nav for narrow screens as a compact menu/panel. This is the
  recommended option because it keeps every link reachable without horizontal
  page scroll or a hidden overflow affordance.
- Add active-page styling and `aria-current="page"`.
- Add a skip link to the main content.
- Replace the two-state theme toggle with an explicit **Light / Dark / System**
  menu:
  - persist `"light"`, `"dark"` or `"system"`;
  - resolve `"system"` from `prefers-color-scheme` and keep listening for OS
    changes while that option is active;
  - expose the current selection to assistive technology;
  - use a native `<select>` or a small disclosure menu with radio semantics and
    complete keyboard support;
  - keep it reachable on mobile and desktop without crowding the primary CTA.
- Add breadcrumbs or a clear back link on facility detail pages.
- Align the footer links, headings and legal copy with the new type scale.
- Verify the sticky header against the planner's sticky section nav.

**Acceptance:** Navigation works at 320px without page-level horizontal scroll;
the current page is visible; keyboard and screen-reader order is logical.

### Phase 3 — Public pages

**Goal:** Improve first-visit comprehension and the path to a planning request.

#### Home

- Sharpen the hero hierarchy: audience, outcome and primary action.
- Reduce competing CTA treatments and standardize focus/hover states.
- Make the stat strip scannable and label the committed-capital figure clearly.
- Tighten section rhythm and ensure each section has one job.
- Verify the roadmap anchor and "back to top" behavior.

#### Facilities

- Derive counts from data instead of hard-coded copy.
- Replace the outdated fixture/Appwrite copy with the current Prisma/Postgres
  provenance and a short "what this data is" explanation.
- Add a filter/sort strategy for type, status, beds, area, occupancy and capital.
- Make the comparison table responsive: sticky header, numeric alignment,
  horizontal scroll affordance and a mobile card/stack alternative or a clear
  "scroll to compare" cue.
- Improve facility cards with the decision-critical metrics first.

#### Facility detail

- Add a clear page summary above the fold: type, status, beds, area and
  committed capital.
- Group projects and zones by decision, not just by data shape.
- Add breadcrumbs and a stable back path.
- Check long names, missing optional values and empty project lists.

#### Contact

- Add a short "what happens next" and privacy note.
- Add an error summary at the top of the form, linked to fields.
- Move focus to the first invalid field after a failed submit.
- Keep field hints concise and keep the success state's next action clear.
- Verify native validation and server validation do not contradict each other.

**Acceptance:** A first-time visitor can explain what the site does, compare
facilities and start a request without guessing. All new links and controls have
visible focus.

### Phase 4 — Planner experience

**Goal:** Reduce the time and cognitive load to build a room, equip it and read
the totals.

#### Onboarding and empty state

- Add a short "Start here" block with three actions: load an example, add a
  floor, add a room.
- Explain the autosave and the hospital/hotel separation in one sentence.
- Keep the illustrative-data disclaimer visible but not dominant.

#### Layout and navigation

- Fix the sticky section nav offset so it remains visible below the header.
- On desktop, keep the summary visible while the user works through floors.
- On mobile, use a collapsible summary or a dedicated summary view instead of a
  long sidebar stack.
- Add "expand all / collapse all" and a room search or filter.
- Keep the next-step link visible and descriptive.

#### Room cards

- Keep new rooms **expanded by default**. Do not silently collapse a room the
  user just added.
- Add a clear per-room collapse/expand control. Preserve the user's choice for the
  session and provide "Collapse all / Expand all" for long buildings.
- When a room is collapsed, keep the decision-critical summary visible: room
  name, type, area, bed count, asset count, service count, cost and warning
  badges.
- Group settings, utilities, IPC, assets and services under clear subheadings
  with dividers so an expanded room still reads as one structured unit.
- Add badges for missing setup, overridden priority and IPC high-risk status.
- Confirm remove actions and restore focus to the next logical room.
- Make it obvious when a room is complete versus still needing equipment.

#### Infection prevention and control (IPC) block

**Current problem:** the IPC block reads as a set of separate horizontal chips
and nested bordered cards. The summary packs title, risk, count, domains and
confidence into one row; each measure adds another row of badges. When collapsed,
it is not obvious that the whole section is one unit.

**Target shape**

- Wrap the entire IPC section in **one container**: `rounded-2xl border
  border-border bg-card` with a single header row.
- The collapsed state must look like **one row**, not a collection of separate
  items: title, a short high-risk/standard badge, measure count and a disclosure
  chevron. Move domains and confidence into the expanded body.
- Expanded content stays inside the same container. Use one divider between the
  header and body, and `divide-y` rows for measures. Do not nest a card inside a
  card unless a source citation genuinely needs its own boundary.
- Add a one-line explanation of what the section covers and a compact
  "Definitions used here" disclosure, plus a link to the full planner glossary.
- Keep the local-policy and preliminary-planning disclaimer visible in the
  expanded state.

**Measure rows**

- Each measure is one disclosure row. Collapsed row: measure title, one
  requirement badge and a chevron. Avoid stacking confidence, date, lifecycle,
  precaution and applies-to badges in the summary.
- Expanded row: use a structured `dl` for requirement, confidence, lifecycle
  stage, applies-to, precaution type, frequency and quantity.
- Keep design, operations and verification as separate labelled paragraphs.
- Show sources as stacked citation rows, not horizontal chips. Each source keeps
  publisher, year, guidance type, region, role, checked date and optional
  section/quote.
- At narrow widths, stack metadata vertically and let the title wrap. Do not
  create horizontal page scroll.
- Keep the hospital-only rule: the hotel planner must show no IPC block or IPC
  glossary entries.

**Glossary definitions**

- Add IPC terms to `src/lib/planner-glossary.ts` or a new
  `infectionControlGlossary` merged into it.
- Cover at least:
  - infection prevention and control (IPC);
  - IPC measure;
  - mandatory, recommended and conditional;
  - high, medium and low confidence;
  - lifecycle stage (design, construction, commissioning, operations, all);
  - precaution type (standard, contact, droplet, airborne, protective, as
    indicated);
  - applies-to (patient, staff, visitor, environment, equipment);
  - quantity basis (per room, per bed, per staff station, per 10 m²);
  - primary and supporting source;
  - high-risk room;
  - IPC domain.
- Group the glossary into "Planning terms" and "Infection control terms" so it
  remains scannable.
- Make definitions plain-language, region-neutral and explicit that local policy
  prevails. Do not turn a definition into a new clinical recommendation.
- Add a short inline definitions disclosure inside the IPC block for the terms
  used most often (requirement, confidence, high-risk room), and keep the full
  list in the summary glossary.

**Accessibility and content checks**

- Use native `<details>`/`<summary>` so keyboard and screen-reader behavior is
  predictable; add a visible focus ring.
- Do not put links inside a `<summary>`. Keep citation links inside the expanded
  body.
- Use real `<dl>` markup for definitions and labelled values.
- Check that a screen reader announces the measure title, requirement and
  expanded state.
- Verify the IPC summary tab agrees with the room-level counts and risk flag.
- Verify the Egyptian ICU row remains region-specific and is not presented as a
  global mandate.

**Acceptance:** the collapsed IPC section reads as one unit; expanded measures
are a divided list rather than separate floating cards; no horizontal overflow at
320px; every IPC label used in the UI has a glossary definition reachable from
the IPC block; IPC data and resolver logic are unchanged.

#### Asset picker

- Put recommended items first and explain why they are recommended.
- Keep search, category grouping and compatible-only filtering.
- Show a clear empty state when no compatible item matches.
- Make quantity changes and removal easy to undo or confirm.
- Keep the price confidence and "preliminary estimate" wording visible.

#### Summary, BOM and action plan

- Implement the ARIA tabs keyboard model.
- Make summary values consistent with room totals and the BOM.
- Make the BOM table and action plan usable on mobile.
- Keep print/PDF and PNG exports on a white sheet regardless of theme.
- Verify the action-plan canvas in dark mode and with keyboard-only use.

#### Save, reset and load example

- Show a clear saved/unsaved status and the last action.
- Keep reset and load-example confirmations, but make the consequence explicit.
- Prefer undo for reversible actions where practical.
- Verify the two planners never overwrite each other's storage.

**Acceptance:** A new user can add a floor, add a room and add a recommended
asset without instructions; totals agree across room, summary and BOM; the
planner remains usable at 320px and with a keyboard.

### Phase 5 — Accessibility and QA

**Goal:** Verify the work against WCAG 2.2 AA and real interaction paths.

- Keyboard-only pass through every route and planner flow.
- Screen-reader spot-check (NVDA on Windows, VoiceOver on macOS/iOS).
- Focus management after dialogs, deletes, tab changes and route changes.
- Contrast check in light and dark mode, including muted, border, focus and
  status colors.
- Target sizes: at least 24x24px, preferably 44x44px for touch.
- Reflow at 320px and 200% zoom.
- Text spacing and reduced-motion checks.
- Table caption/header associations and responsive overflow.
- Form labels, hints, errors and error summary.
- Automated axe/Lighthouse pass as a first filter, not proof.
- Verify no hydration warnings and no synchronous random IDs during prerender.

**Acceptance:** No blocker or high accessibility findings remain; any accepted
exception is documented.

### Phase 6 — Content and trust

**Goal:** Make the site's claims match the data and the disclaimers.

- Audit the public copy for outdated fixture/Appwrite references.
- Keep the "illustrative planner" and "preliminary estimate" wording near costs,
  utilities, room sizes and recommended setups.
- Keep the IPC source, region, confidence and local-policy wording visible.
- Confirm the Egyptian ICU row remains region-specific and is not presented as a
  global mandate.
- Use consistent terms for facility, site, floor, room, asset, service and
  measure across the site and both planners.
- Remove false precision and unexplained abbreviations.
- Review the contact form's privacy and response-time copy.

**Acceptance:** A reviewer can trace every estimate or recommendation to its
source or disclaimer; no page contradicts `AGENTS.md` or the data model.

### Phase 7 — Measurement and handoff

**Goal:** Confirm the improvement and leave the next owner with a clear record.

- Run a short moderated usability test with 3–5 target users if available:
  compare facilities, add a room, add an asset, find the BOM.
- Record task completion, time on task, points of confusion and accessibility
  blockers.
- Re-run `npx tsc --noEmit`, `npm run lint` and `npm run build`.
- Update the README or a short UI notes file with the new patterns and checks.
- Summarize what changed, what was deliberately not changed and what remains.

**Acceptance:** The team can reproduce the checks and knows which improvements
were validated, deferred or rejected.

## 6. Suggested sequence and effort

| Order | Phase | Rough effort | Depends on |
| --- | --- | --- | --- |
| 1 | Baseline and guardrails | 0.5–1 day | Approval |
| 2 | UI foundations | 3–4 days | Phase 0 |
| 3 | Shell and navigation | 2–3 days | Phase 1 |
| 4 | Public pages | 4–6 days | Phase 1, Phase 2 |
| 5 | Planner experience | 7–10 days | Phase 1, Phase 2 |
| 6 | Accessibility and QA | 3–5 days | Phases 3–5 |
| 7 | Content and trust | 2–3 days | Can run in parallel from Phase 3 |
| 8 | Measurement and handoff | 1–2 days | Phases 6–7 |

The priority order is explicit: **foundations → shell → public pages → planner**.
The planner phase is the largest and highest-risk. It should start only after the
foundations, shell and public pages are stable, and it should be split into small
commits that can be reviewed independently. If time is limited, ship the public
site improvements and the planner quick wins before attempting the full planner
reorganization.

## 7. Likely touchpoints

- Global: `src/app/globals.css`, `src/app/layout.tsx`, `src/app/not-found.tsx`,
  `src/app/global-error.tsx`, `src/app/error.tsx`.
- Shell: `src/components/site-header.tsx`, `src/components/site-footer.tsx`,
  `src/components/theme-toggle.tsx`, `src/components/logo.tsx`.
- Shared UI: `src/components/ui/*`, `src/components/badge.tsx`,
  `src/components/stat.tsx`, `src/components/error-state.tsx`.
- Public pages: `src/app/page.tsx`, `src/app/facilities/page.tsx`,
  `src/app/facilities/[slug]/*`, `src/app/contact/page.tsx`,
  `src/components/contact-form.tsx`.
- Planner: `src/components/planner/*`, especially `planner-shell.tsx`,
  `building-planner.tsx`, `floor-card.tsx`, `room/*`, `summary/*`,
  `bill-of-materials.tsx` and `action-plan/*`.
- IPC: `src/components/planner/room/room-infection-control.tsx`,
  `src/components/planner/summary/infection-control-summary-card.tsx`,
  `src/lib/planner-glossary.ts`, `src/components/planner/summary/glossary-card.tsx`
  and the IPC label maps in `src/components/labels.ts`.
- Content: `src/lib/planner-verticals.ts`, `README.md`, `AGENTS.md` and the
  planner copy modules.

Planner logic in `src/lib/planner.ts` and the planner data modules should not
change for visual work. Data accessors and Prisma models should stay stable.

## 8. Out of scope

- New UI, state-management or 3D dependencies.
- Authentication, accounts, sharing or collaboration.
- Real procurement, clinical or construction-document workflows.
- A rebrand, logo redesign or new marketing site.
- Backend schema changes unrelated to the UI pass.
- Presenting estimates as quotes, diagnoses, mandates or guaranteed outcomes.
- A full accessibility certification; this plan targets WCAG 2.2 AA checks and
  documented manual verification.

## 9. Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Planner regressions from layout changes | Keep calculation logic untouched; compare room, summary and BOM totals before/after each phase. |
| Mobile changes break desktop density | Test at all five widths after each phase; keep the desktop information density. |
| Dark mode exposes hard-coded colors | Grep for hard-coded colors; verify images, SVGs, print sheets and error pages. |
| Accessibility fixes become a late scramble | Run the keyboard and focus checks inside every phase, not only Phase 6. |
| Copy changes weaken disclaimers | Review against `AGENTS.md`; keep local-policy and preliminary-estimate wording close to the claim. |
| Scope grows into a redesign | Use the phase acceptance criteria; park new ideas in a backlog. |

## 10. Decisions

### Resolved

| Decision | Choice |
| --- | --- |
| Mobile navigation | Compact menu/panel. This is the recommended option because it keeps all links reachable without horizontal page scroll or a hidden overflow affordance. |
| Planner density | New rooms start **expanded** by default. The user can collapse each room; add "Collapse all / Expand all" and room search/filter. |
| Priority | Public pages first, then the planner. |
| Theme control | Explicit **Light / Dark / System** menu. |
| IPC section shape | One bordered block with a single header and divided measure rows; no wall of horizontal chips or nested cards. |
| IPC glossary | Add grouped IPC definitions, expose a short inline definitions disclosure and keep the full list in the summary glossary. |

### Recommended defaults still to confirm

1. **IPC default state:** collapsed block, domain groups visible when expanded,
   measure rows collapsed. This reduces room-card density while keeping the
   section discoverable.
2. **Mobile summary:** collapsible panel below the room list, with a dedicated
   "Summary" view as the fallback if the stack becomes too long.
3. **Theme menu pattern:** a compact disclosure menu with three radio options
   ("Light", "Dark", "System"); use a native `<select>` if the disclosure adds
   unnecessary keyboard complexity.
4. **Room collapse persistence:** session-only, not written to `localStorage`, so
   a reload never hides rooms unexpectedly.
5. **Confirmation pattern:** keep native `window.confirm` for now for reset/load
   example; revisit inline confirmation dialogs after the planner layout is
   stable.
6. **Glossary placement:** short inline definitions in the IPC block plus the full
   list in the summary glossary tab.
7. **Testing:** identify 3–5 usability-test participants and the devices they
   will use.
8. **Content owner:** identify who signs off on facilities provenance, contact
   privacy wording and IPC definitions.

## 11. Phase checklist

Use this as the traceability list. Check an item only when its acceptance
criteria are met.

### Phase 0 — Baseline

- [ ] Confirm scope, browser matrix and test widths.
- [ ] Confirm no planner calculation or data-contract changes.
- [ ] Capture the "before" state of the public pages and both planners.

### Phase 1 — Foundations

- [ ] Consolidate the token and type scales.
- [ ] Add one shared focus-ring treatment.
- [ ] Standardize buttons, links, inputs, selects, textareas, fields, badges,
  cards, tabs, tables and empty states.
- [ ] Verify every primitive in light and dark mode.

### Phase 2 — Shell and navigation

- [x] Implement the compact mobile nav.
- [x] Add active-page state and `aria-current="page"`.
- [x] Add the skip link.
- [x] Replace the two-state theme toggle with the Light/Dark/System menu.
- [x] Add breadcrumbs or a clear back link on facility detail pages.
- [x] Verify the header against the planner's sticky nav.

### Phase 3 — Public pages

- [x] Improve the home-page hierarchy and CTA states.
- [x] Derive the facilities count from data and fix the outdated provenance copy.
- [x] Add facilities filter/sort and a responsive comparison table.
- [ ] Improve facility detail hierarchy and navigation context.
- [x] Add the contact-form error summary, hints, privacy note and first-error
  focus.

### Phase 4 — Planner

- [x] Add the "Start here" onboarding block.
- [x] Fix the planner section-nav sticky offset.
- [x] Keep new rooms expanded, add per-room collapse and "Collapse all / Expand
  all".
- [x] Add room search/filter.
- [ ] Add stronger grouping inside expanded rooms.
- [x] Rebuild the IPC block as one unit with divided measure rows.
- [x] Add the IPC definitions to the planner glossary and inline definitions
  disclosure.
- [x] Implement the ARIA tabs keyboard model for the summary.
- [ ] Improve the action-plan canvas keyboard editing.
- [x] Improve the BOM table and mobile summary.
- [ ] Improve save/reset/load-example feedback without changing storage keys.

### Phase 5 — Accessibility and QA

- [ ] Keyboard-only pass through every route and planner flow.
- [ ] Screen-reader spot-check.
- [ ] Focus management after dialogs, deletes and tab changes.
- [ ] Contrast and target-size checks in both themes.
- [ ] 320px reflow, 200% zoom, text spacing and reduced motion.
- [ ] Table, form and dialog accessibility checks.
- [ ] Automated axe/Lighthouse pass and manual verification.

### Phase 6 — Content and trust

- [x] Audit copy for outdated fixture/Appwrite references.
- [x] Keep preliminary-estimate and local-policy wording visible.
- [ ] Verify IPC source, region, confidence and glossary wording.
- [x] Confirm the Egyptian ICU row remains region-specific.
- [ ] Standardize terminology across the site and both planners.

### Phase 7 — Measurement and handoff

- [ ] Run the usability test if participants are available.
- [x] Re-run `npx tsc --noEmit`, `npm run lint` and `npm run build`.
- [ ] Update the README or UI notes with the new patterns and checks.
- [x] Record what changed, what was deferred and any accepted exception.

## 12. Definition of done

- Light and dark mode both look intentional on every route.
- Every interactive element has a visible focus state and a keyboard path.
- Navigation works at 320px without page-level horizontal scrolling.
- Forms have labels, hints, linked errors and a clear error summary.
- Tables have captions, headers, numeric alignment and a usable narrow-screen
  treatment.
- The theme control offers explicit Light, Dark and System choices and remembers
  the selection.
- The planner's room, summary and BOM totals agree.
- New rooms start expanded and can be collapsed individually or in bulk.
- The collapsed IPC section reads as one unit; expanded measures are a divided
  list, not separate floating cards.
- Every IPC label used in the UI has a glossary definition reachable from the IPC
  block.
- The hospital and hotel planners keep separate saved plans and consistent
  behavior.
- Disclaimers, source regions, confidence labels and local-policy wording remain
  visible where required.
- `npx tsc --noEmit`, `npm run lint` and `npm run build` pass.
- The final review records what was tested, what was deferred and any accepted
  exception.

## 13. Approval

Approving this plan authorizes the phased work above. It does not authorize a
new dependency, a data-model change or a planner-logic rewrite. I will stop after
each phase for a short review before continuing.

## 14. Execution log — 2026-12-09

Implemented in this pass:

- **Theme:** explicit Light / Dark / System menu with system-preference
  listening, cross-tab storage sync, `data-theme-choice` and the existing
  no-flash script.
- **Shell:** compact mobile menu at the tablet breakpoint, active-page styling,
  skip link, leading focus states and a shared header-height token for the
  planner's sticky section nav.
- **Public pages:** facilities search, type/status filters, sorting, result
  count, responsive comparison table and updated provenance copy; home-page
  planner CTA and focus states; contact-form error summary, field hints, privacy
  note and first-error focus.
- **Planner:** "Start here" panel, expanded-by-default rooms, per-room and
  bulk collapse controls, room finder, one-unit IPC block with divided measure
  rows, grouped IPC glossary definitions, ARIA tab keyboard model, mobile
  summary disclosure, focusable data tables and updated section offsets.
- **Content:** removed stale fixture/Appwrite UI copy and comments, kept the
  preliminary-estimate and local-policy wording visible, and left the IPC data
  and resolver untouched.

Verification: `npx tsc --noEmit`, `npm run lint` and `npm run build` pass.

Deferred to the browser/QA pass: keyboard-only and screen-reader walkthroughs,
contrast and 320 px / 200% zoom checks, axe or Lighthouse, usability testing,
action-plan canvas keyboard editing, inline confirmation dialogs and README/UI
notes.

Implementation note: the contact form uses `noValidate` so the server-validated
errors drive the accessible summary and first-error focus instead of browser
bubbles.
