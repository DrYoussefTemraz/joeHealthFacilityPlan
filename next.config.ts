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
  experimental: {
    agentUpgrade: "security",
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
