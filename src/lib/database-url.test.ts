import { describe, expect, it } from "vitest";

import { resolveRuntimeDatabaseUrl } from "@/lib/database-url";

describe("resolveRuntimeDatabaseUrl", () => {
  it("prefers the pooled URL and adds Neon/Prisma runtime defaults", () => {
    const resolved = resolveRuntimeDatabaseUrl({
      DATABASE_URL: "postgresql://user:pass@direct.example/neondb?sslmode=require",
      DATABASE_URL_POOLED:
        "postgresql://user:pass@ep-demo-pooler.example/neondb?sslmode=require",
    });

    expect(resolved).toBeDefined();
    const url = new URL(resolved!);
    expect(url.hostname).toBe("ep-demo-pooler.example");
    expect(url.searchParams.get("sslmode")).toBe("require");
    expect(url.searchParams.get("connect_timeout")).toBe("15");
    expect(url.searchParams.get("pool_timeout")).toBe("15");
    expect(url.searchParams.get("connection_limit")).toBe("3");
    expect(url.searchParams.get("pgbouncer")).toBe("true");
  });

  it("falls back to the direct URL without forcing pgbouncer", () => {
    const resolved = resolveRuntimeDatabaseUrl({
      DATABASE_URL: "postgresql://user:pass@direct.example/neondb",
    });

    expect(resolved).toBeDefined();
    const url = new URL(resolved!);
    expect(url.hostname).toBe("direct.example");
    expect(url.searchParams.get("connect_timeout")).toBe("15");
    expect(url.searchParams.get("pgbouncer")).toBeNull();
  });

  it("keeps explicit timeout, pool and pgbouncer overrides", () => {
    const resolved = resolveRuntimeDatabaseUrl({
      DATABASE_URL_POOLED:
        "postgresql://user:pass@ep-demo-pooler.example/neondb?connect_timeout=30&pool_timeout=20&connection_limit=8&pgbouncer=false",
    });

    const url = new URL(resolved!);
    expect(url.searchParams.get("connect_timeout")).toBe("30");
    expect(url.searchParams.get("pool_timeout")).toBe("20");
    expect(url.searchParams.get("connection_limit")).toBe("8");
    expect(url.searchParams.get("pgbouncer")).toBe("false");
  });

  it("returns undefined when no database URL is configured", () => {
    expect(resolveRuntimeDatabaseUrl({})).toBeUndefined();
    expect(
      resolveRuntimeDatabaseUrl({
        DATABASE_URL: "   ",
        DATABASE_URL_POOLED: "",
      }),
    ).toBeUndefined();
  });
});
