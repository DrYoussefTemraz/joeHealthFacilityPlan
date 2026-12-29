import type { FaqItem } from "./types";

/**
 * Ordered FAQ categories used by both the public support page and the admin
 * editor. Custom questions can use any of these sections; unknown categories
 * on older rows still render after the known ones.
 */
export const FAQ_CATEGORIES = [
  "Getting started",
  "Site & limits",
  "Floors & rooms",
  "Staffing & fit-out",
  "Review & outputs",
  "Support requests",
  "Accounts & access",
] as const;

export type FaqCategory = (typeof FAQ_CATEGORIES)[number];

export const FAQ_CATEGORY_OPTIONS = FAQ_CATEGORIES.map((category) => ({
  value: category,
  label: category,
}));

/**
 * Short starter FAQ seeded only when the FAQ table is empty. Admin and super
 * admin edits survive `npm run db:seed`.
 */
export const STARTER_FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-start-plan",
    category: "Getting started",
    sortOrder: 10,
    question: "How do I start a plan?",
    answer:
      "Sign in, open the planner you have access to and work through Site & limits → Floors & layout → Rooms & beds → Staffing & HR → Fit-out → Review. You can also load the example building first.",
  },
  {
    id: "faq-need-account",
    category: "Accounts & access",
    sortOrder: 10,
    question: "Do I need an account to use the planner?",
    answer:
      "Public pages and this FAQ are open to everyone. Saving plans and opening planner steps requires an approved account with access to that planner.",
  },
  {
    id: "faq-government-allowance",
    category: "Site & limits",
    sortOrder: 10,
    question: "How is the government building allowance calculated?",
    answer:
      "It is the Foot Print area multiplied by the permitted number of ground and upper floors. Parking and basements are excluded, and the future extension is a share of one floor's Foot Print.",
  },
  {
    id: "faq-floor-rooms",
    category: "Floors & rooms",
    sortOrder: 10,
    question: "Which rooms can I place on each floor?",
    answer:
      "Parking floors accept no rooms. Basements accept support, administrative and plant rooms. Ground and upper floors use the room categories for the selected planner.",
  },
  {
    id: "faq-room-minimum",
    category: "Floors & rooms",
    sortOrder: 20,
    question: "Why is my room marked below minimum area?",
    answer:
      "The minimum follows the room's effective bed count, and some rooms scale per bed. Use “Use minimum” in room settings to apply the higher applicable minimum where a standard applies.",
  },
  {
    id: "faq-fte",
    category: "Staffing & fit-out",
    sortOrder: 10,
    question: "How is staffing FTE calculated?",
    answer:
      "FTE = staff × hours per shift × shifts per week ÷ 48. Placed rooms pull in their department automatically; assign any unassigned room before completing the step.",
  },
  {
    id: "faq-missing-asset",
    category: "Staffing & fit-out",
    sortOrder: 20,
    question: "Why can't I see an asset in a room?",
    answer:
      "The picker only shows assets compatible with that room category and planner. Fixed fabric and fittings stay under Design requirements.",
  },
  {
    id: "faq-costs-final",
    category: "Review & outputs",
    sortOrder: 10,
    question: "Are the costs final?",
    answer:
      "No. Costs are preliminary illustrative estimates and many prices are low-confidence. Do not use them for procurement or a final budget.",
  },
  {
    id: "faq-save-export",
    category: "Review & outputs",
    sortOrder: 20,
    question: "How do I save or export my plan?",
    answer:
      "Open Review to see the summary and export the PDF. Saving to your account requires the matching planner save permission.",
  },
  {
    id: "faq-request-change",
    category: "Support requests",
    sortOrder: 10,
    question: "How do I request a new service or data edit?",
    answer:
      "Use the technical support form on this page. Include the planner, the exact name or code and up to two optional screenshots so the team can review it.",
  },
  {
    id: "faq-after-submit",
    category: "Support requests",
    sortOrder: 20,
    question: "What happens after I submit a support request?",
    answer:
      "The team discusses it. If a super admin approves the change, it is made in the admin dashboard and database. Submitting a request does not edit planner data automatically.",
  },
];

type FaqEntry = Pick<FaqItem, "id" | "question" | "answer" | "category" | "sortOrder">;

export function groupedFaqItems(
  items: FaqEntry[],
): Array<{ category: string; items: FaqEntry[] }> {
  const known = new Set<string>(FAQ_CATEGORIES);
  const categories = [
    ...FAQ_CATEGORIES,
    ...Array.from(
      new Set(
        items
          .map((item) => item.category)
          .filter((category) => !known.has(category)),
      ),
    ),
  ];

  return categories
    .map((category) => ({
      category,
      items: items
        .filter((item) => item.category === category)
        .sort(
          (left, right) =>
            left.sortOrder - right.sortOrder ||
            left.question.localeCompare(right.question),
        ),
    }))
    .filter((group) => group.items.length > 0);
}
