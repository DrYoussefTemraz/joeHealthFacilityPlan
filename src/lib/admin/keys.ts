/**
 * Client-safe list of admin entity keys. The proxy and the registry both use
 * this so a new entity only needs to be added here and to the registry.
 */
export const ADMIN_ENTITY_KEYS = [
  "facilities",
  "zones",
  "projects",
  "assets",
  "bed-classes",
  "rooms",
  "services",
  "service-specialties",
  "service-departments",
  "service-categories",
  "staffing-departments",
  "staff-roles",
  "staffing-lines",
  "university-fields",
  "university-programs",
  "review-requests",
  "support-requests",
  "faq-items",
] as const;

export type AdminEntityKey = (typeof ADMIN_ENTITY_KEYS)[number];

export function isAdminEntityKey(value: string): value is AdminEntityKey {
  return (ADMIN_ENTITY_KEYS as readonly string[]).includes(value);
}
