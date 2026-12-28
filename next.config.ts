import type { NextConfig } from "next";

// Every page depends on who's signed in, so nothing is cached between people.
// That's why `cacheComponents` is left off.
const nextConfig: NextConfig = {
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
