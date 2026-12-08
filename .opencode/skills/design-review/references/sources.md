# Sources and attribution

This skill is an original review workflow built from public usability,
accessibility and design-system guidance. It does not reproduce proprietary
checklists or long excerpts.

## Review frameworks

- Nielsen Norman Group, "10 Usability Heuristics for User Interface Design":
  https://www.nngroup.com/articles/ten-usability-heuristics/
- Nielsen Norman Group, "Usability Testing 101":
  https://www.nngroup.com/articles/usability-testing-101/
- Nielsen Norman Group, "Heuristic Evaluation":
  https://www.nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/
- GOV.UK Service Manual, user research and design guidance:
  https://www.gov.uk/service-manual
- 18F Methods: https://methods.18f.gov/

## Accessibility

- W3C WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C WAI-ARIA Authoring Practices: https://www.w3.org/WAI/ARIA/apg/
- The A11y Project checklist: https://www.a11yproject.com/checklist/
- web.dev Learn Accessibility: https://web.dev/learn/accessibility

## Visual and content quality

- Material Design 3: https://m3.material.io/
- Apple Human Interface Guidelines:
  https://developer.apple.com/design/human-interface-guidelines/
- GOV.UK Design System: https://design-system.service.gov.uk/
- U.S. Web Design System: https://designsystem.digital.gov/
- Don Norman, *The Design of Everyday Things*.
- Steve Krug, *Don't Make Me Think*.

## Project sources

- `AGENTS.md`: planner conventions, styling rules and verification checklist.
- `README.md`: product behavior, persistence and example-building rules.
- `src/app/globals.css`: semantic tokens and reduced-motion behavior.
- `src/lib/planner.ts` and `src/lib/planner/`: calculation and IPC rules used by
  the review checks.

## Source-handling rules

- Use these sources to structure the review, not to copy their wording.
- Treat automated accessibility results as a starting point.
- State clearly which checks were performed in the browser and which were only
  code inspections.
