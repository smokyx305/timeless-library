import type { NextConfig } from "next";

const desktop = process.env.DESKTOP === "1";

const nextConfig: NextConfig = {
  output: desktop ? "export" : undefined,
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: !desktop,
  partialPrefetching: !desktop,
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