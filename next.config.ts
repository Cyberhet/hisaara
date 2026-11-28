import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Dynamic rendering only: every page reads live DB state, so Cache
     Components (which requires "use cache" + Suspense everywhere) adds
     friction without benefit here. */
  output: "standalone",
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
