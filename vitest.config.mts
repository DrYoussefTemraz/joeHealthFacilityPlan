import path from "node:path";

import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  resolve: {
    alias: {
      "server-only": path.resolve(
        import.meta.dirname,
        "tests/stubs/server-only.ts",
      ),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    include: [
      "src/**/*.{test,spec}.{ts,tsx}",
      "tests/**/*.{test,spec}.{ts,tsx}",
    ],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: [
        "src/lib/planner/**/*.ts",
        "src/lib/planner.ts",
        "src/lib/routes/**/*.ts",
        "src/lib/service-codes.ts",
        "src/lib/staffing-data/validation.ts",
        "src/lib/plans/report.ts",
        "src/components/error-state.tsx",
        "src/components/route-error.tsx",
        "src/components/not-found-state.tsx",
        "src/components/loading/**/*.tsx",
        "src/components/planner/state/building-reducer.ts",
        "src/components/planner/state/building-migrations.ts",
        "src/components/planner/state/building-storage.ts",
      ],
      exclude: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}"],
      thresholds: {
        statements: 90,
        branches: 80,
        functions: 90,
        lines: 90,
      },
    },
  },
});
