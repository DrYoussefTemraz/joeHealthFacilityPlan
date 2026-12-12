---
name: Web Accessibility
description: Use when implementing or reviewing accessibility in this project, including semantic HTML, keyboard navigation, focus, labels, ARIA, contrast, target size, forms, tables, dialogs, reduced motion and WCAG 2.2 AA checks.
---

# Web Accessibility

Target **WCAG 2.2 level AA** as the baseline. Use native HTML first; add ARIA
only when native semantics cannot express the pattern.

## Workflow

1. Start with semantic HTML and a logical heading structure.
2. Make every task possible with the keyboard alone.
3. Add visible focus, labels and error text.
4. Check contrast and target size in light and dark mode.
5. Test at 200% zoom and 320px reflow width.
6. Use automated tools as a first pass, then test manually.

## Semantic structure

- Use one `<h1>` per page and do not skip heading levels for styling.
- Use `<header>`, `<nav>`, `<main>`, `<aside>` and `<footer>` landmarks.
- Use `<button>` for actions and `<a href>` for navigation.
- Use lists for lists, tables for tabular data and `<fieldset>`/`<legend>` for
  related form controls.
- Give every page a descriptive title and set the correct `lang`.
- Keep the DOM order aligned with the visual order.

## Keyboard

- Every interactive element must be reachable and operable with the keyboard.
- Do not add a keyboard trap; Escape closes dialogs and menus.
- Keep a visible focus indicator. This project uses
  `focus-visible:ring-2 focus-visible:ring-brand`.
- Do not remove the outline without an equally visible replacement.
- Use logical focus order; avoid positive `tabIndex` values.
- Provide a skip link when the page has repeated navigation.
- Composite widgets such as tabs, menus, comboboxes and grids should follow the
  WAI-ARIA Authoring Practices keyboard model.
- Do not rely on hover-only actions. Provide focus and touch equivalents.

## Focus management

- Move focus into a dialog when it opens and return it to the trigger on close.
- After a route change or a major update, move focus to the new heading or main
  region.
- After deleting a row, move focus to the next logical item or the list heading.
- Do not move focus on every render; only when the user's context changes.

## Forms

- Every control has a visible `<label>` associated with `id`/`htmlFor`.
- Placeholders are not labels.
- Use the correct `type`, `inputMode` and `autocomplete` values.
- Mark required fields in text, not only with color or an asterisk.
- Link helper text with `aria-describedby`.
- On error, set `aria-invalid="true"`, link the error with `aria-describedby`
  and keep the user's input.
- Provide an error summary at the top of long forms; link each summary item to
  the field.
- Use `aria-live="polite"` for status messages; use `assertive` only for urgent
  errors.
- Group related controls with `fieldset`/`legend`.
- Do not disable submit without explaining the prerequisite.

## Images, icons and media

- Informative images need meaningful `alt` text; decorative images use `alt=""`.
- Inline SVG icons used as controls need an accessible name via visually hidden
  text, `aria-label` or a `<title>`.
- Decorative SVG icons use `aria-hidden="true"` and `focusable="false"`.
- Provide captions and transcripts for prerecorded media; avoid autoplay.
- Provide audio descriptions when visual information is essential.

## Color and contrast

- Normal text: at least **4.5:1** against its background.
- Large text (18pt, or 14pt bold): at least **3:1**.
- UI components, focus indicators and meaningful graphics: at least **3:1**
  against adjacent colors.
- Do not use color alone to convey status, errors or required fields.
- Check both light and dark mode, including muted text and borders.
- Check hover, focus, visited and disabled states.

## Target size

- WCAG 2.2 requires at least **24x24 CSS pixels** for pointer targets, with
  exceptions such as inline links.
- Prefer at least **44x44px** for touch controls in this project.
- Increase spacing around small icon buttons rather than shrinking the hit area.

## Zoom, reflow and text spacing

- Text must remain readable at **200% zoom**.
- Content must reflow without horizontal page scrolling at a width equivalent to
  **320 CSS pixels**, except for content that genuinely needs two dimensions
  such as a data table; tables may scroll inside their own container.
- Do not use fixed heights that clip text when the user increases text size.
- Support increased letter, word, line and paragraph spacing without loss of
  content.

## Tables

- Use a `<caption>` or a nearby heading that describes the table.
- Use `<th>` with `scope="col"` or `scope="row"`.
- Keep header cells associated with data cells; avoid merged cells when a simpler
  layout works.
- For sortable columns, use `aria-sort` and a button in the header.
- Allow horizontal scrolling inside a labelled container on narrow screens.
- Do not use tables for layout.

## Dialogs, menus and disclosure

- Dialogs need `role="dialog"`, `aria-modal="true"` and an accessible name.
- Trap focus inside the dialog, close on Escape and restore focus.
- Use `aria-expanded` and `aria-controls` for disclosure buttons.
- Tabs use `role="tablist"`, `role="tab"`, `role="tabpanel"` and
  `aria-selected`; arrow keys move between tabs.
- Menus are for actions, not navigation lists; use the APG menu pattern only when
  the interaction truly behaves like a menu.

## ARIA rules

- Prefer native semantics; do not add ARIA that duplicates them.
- Do not add a role that changes expected keyboard behavior without implementing
  that behavior.
- Every custom control needs an accessible name, role, state and value.
- Keep `aria-expanded`, `aria-selected`, `aria-checked`, `aria-current` and
  `aria-disabled` in sync with the visible state.
- Use `aria-live` sparingly; too many live regions make the page noisy.
- Hidden content that should be unavailable to assistive technology uses
  `hidden`, `display:none` or `aria-hidden="true"` appropriately.

## Motion and timing

- Respect `prefers-reduced-motion`; this project already reduces animation and
  smooth scrolling in `globals.css`.
- Provide pause/stop controls for moving content that lasts more than five
  seconds.
- Do not flash more than three times per second.
- Avoid time limits; if one is unavoidable, let the user extend it.

## Testing

- Keyboard only: Tab, Shift+Tab, Enter, Space, Escape, arrow keys.
- Screen reader spot-check: NVDA on Windows, VoiceOver on macOS/iOS, or the
  browser's accessibility tree.
- Zoom to 200% and check reflow at 320px.
- Check light mode, dark mode, high contrast and reduced motion.
- Run an automated check (axe, Lighthouse or the browser accessibility panel) but
  treat it as a first pass, not proof.
- Check that focus is visible on every interactive element and never obscured by
  sticky headers or overlays.

## Common failures in this project

- Icon-only buttons without an accessible name.
- Removing focus rings on custom controls.
- Placeholder-only labels in planner forms.
- Muted text that falls below contrast in dark mode.
- Tables that force the whole page to scroll horizontally on mobile.
- Dialogs that do not trap or restore focus.
- Status changes that are visual only.
- Hover-only row actions.
- Error messages that are not linked to the field.

## Review checklist

- [ ] Semantic landmarks and heading order are correct.
- [ ] Every action works with the keyboard and has visible focus.
- [ ] Form controls have labels, instructions and linked errors.
- [ ] Contrast passes in light and dark mode.
- [ ] Target sizes are at least 24x24px, preferably 44x44px for touch.
- [ ] Tables have captions, headers and a usable narrow-screen layout.
- [ ] Dialogs and composite widgets follow an accessible pattern.
- [ ] Status messages are announced without overwhelming the user.
- [ ] Reduced motion and zoom/reflow behave correctly.
- [ ] Automated checks are clean and manual checks are complete.

See `references/sources.md` for the standards and guidance behind this skill.
