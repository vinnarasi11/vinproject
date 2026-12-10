import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.INVITE_E2E_HOSTED === "true" ? { distDir: ".next/hosted-e2e" } : {}),
  experimental: {
    agentFeedback: true,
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
