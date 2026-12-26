type DatabaseEnvironment = Record<string, string | undefined>;

const DEFAULT_CONNECT_TIMEOUT_SECONDS = "15";
const DEFAULT_POOL_TIMEOUT_SECONDS = "15";
const DEFAULT_CONNECTION_LIMIT = "3";

/**
 * Resolves the runtime database URL for application queries.
 *
 * Neon's direct endpoint can take several seconds to wake, which exceeds
 * Prisma's default 5-second connect timeout when the page loader opens several
 * queries at once. Prefer the pooled endpoint, allow a longer connect timeout
 * and cap the pool size. Existing URL parameters are preserved.
 */
export function resolveRuntimeDatabaseUrl(
  env: DatabaseEnvironment = process.env,
): string | undefined {
  const raw = env.DATABASE_URL_POOLED?.trim() || env.DATABASE_URL?.trim();
  if (!raw) {
    return undefined;
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return raw;
  }

  if (!url.searchParams.has("connect_timeout")) {
    url.searchParams.set("connect_timeout", DEFAULT_CONNECT_TIMEOUT_SECONDS);
  }
  if (!url.searchParams.has("pool_timeout")) {
    url.searchParams.set("pool_timeout", DEFAULT_POOL_TIMEOUT_SECONDS);
  }
  if (!url.searchParams.has("connection_limit")) {
    url.searchParams.set("connection_limit", DEFAULT_CONNECTION_LIMIT);
  }
  if (url.hostname.includes("-pooler") && !url.searchParams.has("pgbouncer")) {
    url.searchParams.set("pgbouncer", "true");
  }

  return url.toString();
}
