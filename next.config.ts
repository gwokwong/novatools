import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This app is cookie-session based with per-user DB reads in server
  // components, so classic dynamic rendering (no cacheComponents) is the right
  // model for now.
  cacheComponents: false,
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
