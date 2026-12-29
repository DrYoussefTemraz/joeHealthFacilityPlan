import type { NextConfig } from "next";

import { plannerVerticals } from "./src/lib/planner-verticals";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        // The hospital planner used to own `/planner`. It now lives beside the
        // hotel and university planners so every vertical has its own route
        // and permission prefix. Keep this legacy link working.
        source: "/planner",
        destination: plannerVerticals.healthcare.href,
        permanent: false,
      },
    ];
  },
  // The planner catalogs are prerendered from a remote Neon database. On a
  // cold compute or a slow link, the default 54-second `use cache` fill
  // timeout rejects a legitimate hospital-catalog load before Prisma can
  // finish. Give cache fills a bounded longer window without removing the
  // timeout entirely (build prerenders are clamped to 90% of the static page
  // generation timeout).
  staticPageGenerationTimeout: 600,
  experimental: {
    agentUpgrade: "security",
    useCacheTimeout: 600,
    // /support accepts up to two 1.5 MB screenshots in one Server Action.
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
