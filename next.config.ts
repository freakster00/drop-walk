import type { NextConfig } from "next";

const picture = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  headers: async () => [
    { source: "/sponsors/:path*", headers: picture },
    { source: "/mascot.webp", headers: picture },
  ],
};

export default config;
