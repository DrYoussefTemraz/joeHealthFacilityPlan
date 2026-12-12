---
name: Design Review
description: Use when reviewing a page, component or UI change for visual hierarchy, usability, accessibility, responsiveness, dark mode, content, interaction states and consistency; produces severity-ranked findings with evidence and recommended fixes.
---

# Design Review

Review the interface as a user would experience it, not just as code. Report
findings with evidence and a clear priority. Do not rewrite the implementation
unless the user asks for fixes.

## Review protocol

1. Identify the route, component and primary user task.
2. Read the surrounding code and the closest existing pattern before judging.
3. Inspect the rendered result at desktop and mobile widths.
4. Check light mode, dark mode and reduced motion.
5. Check keyboard use, focus visibility and zoom.
6. Check empty, loading, error, success and disabled states.
7. Check the content and the numbers.
8. Compare against the project's existing visual language.
9. Write findings in the format below.

## What to inspect

### Visual hierarchy

- Is the primary task obvious?
- Is there one primary action, or are several buttons competing?
- Are headings, labels, values and helper text clearly differentiated?
- Is spacing consistent, or are there arbitrary gaps and offsets?
- Are cards nested unnecessarily?
- Is the page too dense or too sparse for the task?

### Layout and responsiveness

- Does the layout work at 320, 375, 768, 1024 and 1440px?
- Does anything overflow, clip or force horizontal page scrolling?
- Do sidebars, summary panels and tables stack sensibly?
- Are touch targets large enough?
- Do long labels and large numbers still fit?
- Is the primary content above the fold?

### Typography and color

- Are type sizes and weights consistent with nearby screens?
- Is body text readable, with sensible line length?
- Is muted text still high enough contrast?
- Is color used for meaning only alongside text or an icon?
- Do light and dark mode both work?
- Are focus, hover, active and disabled states visible?

### Interaction and states

- What happens on submit, cancel, reset and reload?
- Are empty, loading, error, success and disabled states designed?
- Is destructive behavior confirmed or reversible?
- Is feedback immediate and unambiguous?
- Is duplicate submission prevented?
- Is focus managed after dialogs, deletions and route changes?
- Does the interface preserve user input after an error?

### Content

- Are labels written in the user's language?
- Do buttons use clear verbs?
- Do errors explain what happened and how to recover?
- Are units, currency and dates consistent?
- Are estimates and disclaimers still visible?
- Is any text misleading or overconfident?

### Consistency

- Does it reuse existing buttons, badges, cards, spacing and labels?
- Are similar actions named the same way across screens?
- Are status colors and badge variants used consistently?
- Does it follow the semantic token system?
- Does it introduce a new pattern that duplicates an existing one?

### Accessibility spot-check

- Keyboard-only path through the main task.
- Visible focus on every interactive element.
- Labels and errors linked to controls.
- Landmark and heading order.
- Contrast in both themes.
- Dialog focus trap and restore.
- Table headers and narrow-screen behavior.
- Reduced motion and 200% zoom.

Load the `web-accessibility` skill for a deeper audit.

## Project-specific checks

### Planner

- Adding a room places it on the chosen floor and resets the dropdown.
- Only compatible assets appear in the room picker, grouped in the vertical's
  five categories.
- Quantities, room totals, building summary and bill of materials agree.
- Reloading restores the saved building; Reset clears it.
- The hospital and hotel planners keep separate saved plans.
- Load example replaces the building only after confirmation.
- Empty states, mobile stacking and dark mode work.
- No hydration warnings and no random IDs generated during render.
- Costs, utilities, room sizes and infection-control measures keep the
  preliminary-estimate and local-policy wording.

### Infection control

- The IPC section appears only in hospital rooms.
- Citations show publisher, source, region, confidence and checked date.
- High-risk rooms show the intended flag and coverage target.
- The IPC summary tab agrees with the room-level data.
- The hotel planner has no IPC section or tab.
- The Egyptian ICU row remains region-specific and is not presented as a global
  mandate.

### Data and content

- Facility budgets, areas and percentages use the existing formatters.
- The planner does not expose review-request user data.
- No Prisma records or non-serializable values leak into cached data.
- Empty and error states do not expose internal details.

## Findings format

Use a short, scannable format:

```text
[High] The primary action is hidden below the fold on mobile
Where: /planner, room card header
Evidence: At 375px the "Add asset" button sits below the item list; the first
screen shows only the room title and metadata.
Impact: Users may not discover how to equip the room.
Fix: Move the primary action above the item list or into a sticky room header.
```

### Severity

- **Blocker:** prevents the task, causes data loss, or fails a core accessibility
  requirement.
- **High:** likely to confuse or block many users, or produces a misleading
  result.
- **Medium:** noticeable friction, inconsistency or missing state.
- **Low:** polish, minor spacing, wording or consistency issue.

## Review output

Finish with:

1. A one-paragraph overall assessment.
2. Blockers and high findings first.
3. Medium and low findings grouped by theme.
4. What was checked and what could not be checked.
5. A short list of recommended next actions.

Do not claim a page is accessible or verified from code inspection alone. State
what was tested and what still needs a browser or screen-reader check.

See `references/sources.md` for the review frameworks behind this skill.
