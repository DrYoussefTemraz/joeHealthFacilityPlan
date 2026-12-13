/**
 * The dashboard has no login yet, so production is closed by default. Set
 * ADMIN_DASHBOARD_OPEN=true only when there is a deliberate reason to expose it.
 */
export function isAdminDashboardEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.ADMIN_DASHBOARD_OPEN === "true"
  );
}
