import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["puppeteer-core", "@sparticuz/chromium"],
  outputFileTracingIncludes: {
    "/surat/baru": [
      "./public/kop-surat/**/*",
      "./app/globals.css",
      "./node_modules/@sparticuz/chromium/bin/**/*",
    ],
    "/surat/[id]/edit": [
      "./public/kop-surat/**/*",
      "./app/globals.css",
      "./node_modules/@sparticuz/chromium/bin/**/*",
    ],
    "/api/surat/[id]/sync-drive": [
      "./public/kop-surat/**/*",
      "./app/globals.css",
      "./node_modules/@sparticuz/chromium/bin/**/*",
    ],
    "/api/auth/[...all]": [
      "./public/logo/logo.png",
      "./public/logo/digitalhub-logo.png",
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
