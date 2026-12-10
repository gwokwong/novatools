import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This app is cookie-session based with per-user DB reads in server
  // components, so classic dynamic rendering (no cacheComponents) is the right
  // model for now.
  cacheComponents: false,
  experimental: {
    // Twelve 10 MB headshot inputs expand when encoded as base64 JSON.
    proxyClientMaxBodySize: "170mb",
    // Image processing may outlast the default 30-second proxy timeout.
    proxyTimeout: 12 * 60 * 1000,
  },
  async rewrites() {
    return [{
      source: "/api/:path*",
      destination: `${process.env.GO_API_URL ?? `http://127.0.0.1:${process.env.GO_PORT ?? "8080"}`}/api/:path*`,
    }];
  },
  // Development only: the default bottom-left badge covers the navigation
  // rail's language and theme controls.
  devIndicators: { position: "bottom-right" },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        // Redundant with frame-ancestors below; kept for user agents without CSP.
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        {
          key: "Content-Security-Policy",
          // Deliberately no script-src: Next.js injects its own inline scripts.
          // These directives close clickjacking and form/plugin exfiltration
          // without breaking them.
          value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
        },
      ],
    }];
  },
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
