---
name: Healthcare UX
description: Use when designing or reviewing healthcare planning interfaces, clinical or staff workflows, patient-facing content, safety-critical actions, data provenance, privacy, or regulatory-sensitive healthcare UI.
---

# Healthcare UX

Healthcare interfaces carry consequences beyond a normal product: a confusing
label, a hidden prerequisite or a false precision can lead to a wrong planning
decision. Design for clarity, safety and trust.

This skill covers interface and content design. It is not clinical, legal or
procurement advice.

## Project context

JoeHealthPlan is a healthcare facility master-planning and capital-program site.
It includes illustrative hospital and hotel building planners. The planners are
not clinical decision support, procurement tools or construction documents.

- Costs, utilities, room sizes, recommended setups and infection-control measures
  are planning references.
- Unit prices carry `priceConfidence`; the baseline is mostly low-confidence
  expert estimates.
- Infection-control guidance is region-aware. Local policy prevails.
- The Egyptian ICU row is national guidance and a local monitoring indicator, not
  a global mandate.
- Review requests are user data and must never appear on a public page.

## Principles

### Safety and error prevention

- Make high-impact actions explicit: name the object and the consequence.
- Confirm destructive or irreversible actions, or provide undo.
- Prevent duplicate submissions and accidental resets.
- Keep defaults safe; do not pre-select a destructive option.
- Show prerequisites before the user commits, not after.
- Preserve entered data after validation or network errors.
- Make the current state visible: saved, unsaved, loading, failed, deleted.

### Clarity under pressure

- Use plain language, short sentences and specific verbs.
- Put the most important information first; do not bury it in helper text.
- Support scanning with headings, groups, tables and consistent labels.
- Avoid jargon and unexplained abbreviations.
- Show units next to numbers and keep formats consistent.
- Use progressive disclosure for detail, but keep the summary visible.

### Trust and provenance

- Show where numbers and recommendations come from.
- Separate verified data from estimates and assumptions.
- Show confidence, dates and source regions where the data model provides them.
- Do not present a planning estimate as a quotation, diagnosis or mandate.
- Keep disclaimers close to the claim they qualify; do not hide them in a footer.
- Make it clear who owns the plan and who can change it.

### Privacy and data minimisation

- Collect only what the task needs.
- Do not put personal or clinical data in URLs, localStorage, logs or client-side
  analytics.
- Keep review requests and other user data out of cached public pages.
- Use clear retention and access language where user data is collected.
- Do not imply HIPAA, GDPR or local compliance unless it has been verified.

### Accessibility and inclusion

- Healthcare users may be stressed, tired, older, low-vision, color-blind or
  using assistive technology.
- Target WCAG 2.2 AA; load the `web-accessibility` skill for the detailed checks.
- Avoid color-only status, tiny text and time pressure.
- Support keyboard, screen reader, zoom and reduced motion.
- Use language that works for patients, caregivers and staff as appropriate.

## Clinical and operational workflows

- Map the real sequence: before, during and after the task.
- Identify interruptions, handoffs and high-risk steps.
- Prefer checklists and clear defaults for repeated work.
- Do not optimise for fewer clicks at the cost of safety or understanding.
- Make it easy to review and correct before submitting.
- Show the result of an action without forcing the user to leave the screen.
- Avoid modal dialogs for routine data entry when an inline form is safer.
- Keep critical information visible while a dialog or side panel is open.

## Data-heavy screens

- Lead with the decision, then the detail.
- Use tables for comparison and cards for individual records.
- Right-align numbers and keep units in headers.
- Show totals and subtotals consistently; make it obvious what is included.
- Use empty states to explain what data is missing and why it matters.
- Do not use color alone for status or risk.
- Provide a printable or exportable view when the plan is discussed offline.

## Patient-facing vs staff-facing

- Patient-facing content needs warmer, simpler language and fewer assumptions
  about clinical knowledge.
- Staff-facing content can be denser, but must still support scanning and error
  recovery.
- Do not expose internal identifiers, staff notes or draft data to patients.
- Do not expose patient data to planning users.
- Label estimates, drafts and published states clearly.

## Content and tone

- Be direct and calm; avoid alarmist or promotional language.
- Explain what happened, why it matters and what to do next.
- Use "may", "estimate" and "confirm locally" where certainty is not available.
- Avoid false precision: do not show more decimal places than the data supports.
- Use consistent terms for the same concept across pages.
- Make dates and regions explicit when guidance varies by jurisdiction.

## Safety-critical review checklist

- [ ] Is the user, task and consequence of error clear?
- [ ] Are destructive or high-impact actions confirmed or reversible?
- [ ] Is the current state (saved, unsaved, failed) visible?
- [ ] Are prerequisites and constraints shown before submission?
- [ ] Are estimates separated from verified data and clearly labelled?
- [ ] Are source, region, confidence and date visible where relevant?
- [ ] Is local policy confirmation visible for infection-control guidance?
- [ ] Is user data kept out of public pages, URLs and client storage?
- [ ] Does the interface work under stress, on mobile and with assistive tech?
- [ ] Are empty, loading, error and success states safe and understandable?

## Anti-patterns

- Presenting a planning estimate as a firm cost or clinical recommendation.
- Hiding a jurisdiction-specific rule as a universal requirement.
- Using a red/green only status without text.
- Forcing a long modal workflow for a simple edit.
- Resetting a form after a validation error.
- Showing a spinner with no explanation for a long operation.
- Exposing review-request or patient data on a public page.
- Using technical jargon in patient-facing copy.
- Adding a compliance badge without verifying the claim.

See `references/sources.md` for the healthcare and public-sector guidance behind
this skill.
