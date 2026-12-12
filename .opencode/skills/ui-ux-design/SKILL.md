---
name: UI/UX Design
description: Use when designing, reviewing, or improving interface layout, visual hierarchy, typography, spacing, color, responsive behavior, forms, tables, component states, or user flows in this project.
---

# UI/UX Design

Design interfaces that are clear, calm, consistent and easy to operate under real
working conditions. Prefer the existing product language over novelty.

## Project context

- Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS v4.
- There is no UI component library and no 3D library. Do not add one without
  discussing it first.
- This is a healthcare facility planning site with hospital and hotel planners.
  The planners are illustrative: costs, utilities, room sizes and recommended
  setups are not procurement, clinical or design guidance.
- Use the semantic tokens in `src/app/globals.css` and the patterns already used
  by `facility-card.tsx`, `stat.tsx`, `badge.tsx` and the planner components.
- Keep the existing visual language: `rounded-2xl` cards, `border-border`,
  compact badges, `text-sm`/`text-xs` helper copy and one brand accent.

## Workflow

1. Identify the user, the task and the decision the screen must support.
2. Inspect the closest existing page or component before inventing a pattern.
3. Write down the information hierarchy and the important states first.
4. Implement with semantic tokens and native controls.
5. Check mobile, desktop, light mode, dark mode, empty, loading, error and
   disabled states.
6. Load the `web-accessibility` skill for a deeper accessibility pass, and the
   `design-review` skill when you need a formal audit.

## Core principles

- **Hierarchy:** one clear primary action per view; make the next step obvious.
- **Grouping:** put related information together; separate unrelated groups with
  space, not extra borders.
- **Alignment:** align edges and baselines; avoid arbitrary offsets.
- **Contrast:** use size, weight and color deliberately; do not make everything
  bold or colorful.
- **Restraint:** fewer type sizes, fewer accent colors and fewer card layers.
- **Feedback:** every action gets a visible response; destructive actions need
  confirmation or undo.
- **Recognition over recall:** keep options visible; do not force users to
  remember values from another screen.
- **Error prevention:** validate early, preserve input, explain how to recover.
- **Consistency:** reuse spacing, labels, button styles and state language.

## Layout and spacing

- Use a consistent 4/8px spacing rhythm through Tailwind spacing utilities.
- Prefer a readable max width for prose and a wider grid for data-dense views.
- Use `flex`/`grid` with explicit gaps instead of margins on every child.
- Avoid nested cards. A card inside a card usually means the hierarchy is
  unclear; use a section, divider or muted background instead.
- Keep primary content above the fold on mobile and desktop.
- Let long tables scroll inside a bounded container; do not let the page body
  scroll horizontally.
- Test at 320, 375, 768, 1024 and 1440px wide.

## Typography

- Use the existing scale: `text-xs` for metadata, `text-sm` for body and helper
  copy, `text-lg`/`text-xl` for section or page titles, and larger sizes sparingly.
- Keep body line length around 60–75 characters when practical.
- Use `font-medium`/`font-semibold` for hierarchy; avoid all-caps for long labels.
- Use tabular figures for tables, totals and aligned numbers when available.
- Keep helper text attached to the control it explains; do not hide essential
  instructions in a tooltip.

## Color

- Use semantic tokens only: `bg-background`, `bg-card`, `bg-muted`,
  `border-border`, `text-foreground`, `text-muted-foreground`, `text-brand`,
  `bg-brand-soft`, `text-good`, `text-warn`, `text-crit` and their soft variants.
- Use the brand accent for the primary action and active state, not for every
  heading.
- Never rely on color alone to communicate status; add text, an icon or a label.
- Check contrast in both light and dark mode. Muted text still has to be readable.
- Use status colors for status, not decoration.

## Components and states

### Buttons and links

- One primary action per view. Secondary actions use a quieter style.
- Destructive actions use the critical color and a clear verb, not "OK".
- Icon-only buttons need an accessible name and a visible tooltip where useful.
- Do not use a link for an action or a button for navigation.
- Disabled controls need a reason nearby, or should be replaced by an explanation.

### Forms

- Every input has a visible label; placeholders are not labels.
- Use the right input type and `autocomplete` value.
- Put helper text before the error state and keep it short.
- Show errors next to the field and in a summary when the form is long.
- Preserve user input after a failed submission.
- Mark optional fields when most fields are required; do not mark every required
  field with an asterisk unless the form convention already does.
- Use native `input`, `select`, `textarea`, `details` and `button` first.

### Tables

- Right-align numeric values; left-align text.
- Use a clear header row and keep units in the header or nearby.
- Provide an empty state that explains what will appear and what to do next.
- On mobile, allow horizontal scrolling inside the table container or switch to a
  stacked summary; do not shrink text below a readable size.
- Keep row actions close to the row they affect.

### Empty, loading, error and success states

- Empty: explain why it is empty and give the next action.
- Loading: use a skeleton or a short status message; avoid indefinite spinners
  for content that can be rendered immediately.
- Error: say what happened, what was preserved and what to do next.
- Success: confirm the change without blocking the next task.
- Disabled: explain the prerequisite rather than leaving a dead control.

### Dialogs and destructive actions

- Use a dialog only for a focused decision or a short form.
- Label the dialog, trap focus, close on Escape and return focus to the trigger.
- Confirm destructive actions with the object name and the consequence.
- Prefer undo for reversible actions.

## Content and microcopy

- Use plain language and the user's words, not internal jargon.
- Button labels are verbs: "Add room", "Save plan", "Reset building".
- Error messages say what is wrong and how to fix it.
- Use consistent units and formats; use `formatCurrency`, `formatArea` and the
  existing formatters instead of ad-hoc strings.
- Keep the preliminary-estimate and local-policy disclaimers visible where the
  planner presents costs, utilities or infection-control measures.

## Responsive behavior

- Design mobile-first; do not merely squeeze the desktop layout.
- Touch targets should be at least 44x44px where practical; WCAG 2.2 requires at
  least 24x24px.
- Avoid hover-only actions; provide a focus and touch equivalent.
- Stack sidebars and summary panels below the main content on small screens.
- Test the longest labels and the largest numbers, not only the happy path.

## Dark mode

- Use semantic tokens; never hard-code light-only colors.
- Check borders, muted text, focus rings and status colors in dark mode.
- Avoid pure black backgrounds and pure white text; use the existing tokens.
- Check images, charts and SVGs that assume a light background.

## Interaction feedback

- Acknowledge actions immediately; keep long operations visibly in progress.
- Prevent duplicate submissions while a request is pending.
- Use optimistic UI only when rollback is clear.
- Keep focus and scroll position stable after updates.
- Avoid layout shift when validation messages or counts appear.

## Project conventions

- Use `focus-visible:ring-2 focus-visible:ring-brand` on new interactive elements.
- Prefer native controls for accessibility; add ARIA only when native semantics
  are insufficient.
- Keep calculation logic in `src/lib/planner.ts` and the planner modules; do not
  duplicate totals or bill-of-materials logic in components.
- Planner state is client-side and saved to localStorage. Keep the hospital and
  hotel storage keys separate.
- Do not generate random IDs during render or module scope; do it in event
  handlers.
- Load `web-accessibility` before shipping an interactive change.

## Anti-patterns

- Tiny muted text used for essential information.
- Low-contrast gray-on-gray helper copy.
- A border around every section, producing a "box inside a box" look.
- Multiple competing primary buttons.
- Icon-only actions without a label or tooltip.
- Placeholder-only labels.
- Color-only status or validation.
- Hover-only controls.
- A modal for a simple inline task.
- Shrinking text or removing labels to make a table fit.
- Hiding the focus outline without a visible replacement.

## Review checklist

- [ ] Is the primary task and primary action obvious?
- [ ] Is the information grouped and ordered correctly?
- [ ] Are spacing, type sizes and colors consistent with nearby screens?
- [ ] Are empty, loading, error, success and disabled states covered?
- [ ] Does it work at 320px without horizontal page scroll?
- [ ] Does it work in light and dark mode?
- [ ] Are labels, helper text and error messages clear?
- [ ] Are focus states visible and keyboard paths complete?
- [ ] Are destructive actions confirmed or reversible?
- [ ] Are estimates and disclaimers still visible where required?

See `references/sources.md` for the principles and public sources behind this
skill.
