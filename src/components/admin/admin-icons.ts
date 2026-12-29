import type { AdminGroup } from "@/lib/admin/types";
import type { AdminEntityKey } from "@/lib/admin/keys";
import type { IconName } from "@/lib/types";

/** One icon per admin section group. */
export const adminGroupIcons: Record<AdminGroup, IconName> = {
  Portfolio: "building",
  "Planner catalog": "layers",
  Services: "stethoscope",
  Staffing: "users",
  Inbox: "mail",
  "Public site": "book-open",
};

/** One icon per admin entity tab in the sidebar. */
export const adminEntityIcons: Record<AdminEntityKey, IconName> = {
  facilities: "building",
  zones: "grid",
  projects: "calendar",
  assets: "package",
  "bed-classes": "bed",
  rooms: "door",
  services: "stethoscope",
  "service-specialties": "sparkles",
  "service-departments": "layers",
  "service-categories": "list",
  "staffing-departments": "briefcase",
  "staff-roles": "users",
  "staffing-lines": "clipboard",
  "university-fields": "graduation-cap",
  "university-programs": "book-open",
  "review-requests": "mail",
  "support-requests": "wrench",
  "faq-items": "book-open",
};
