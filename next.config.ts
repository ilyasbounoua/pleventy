import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  rewrites: async () => [
    { source: "/", destination: "/fr" },
    { source: "/email/:path*", destination: "/fr/email/:path*" },
    { source: "/sources", destination: "/fr/sources" },
    { source: "/share/:path*", destination: "/fr/share/:path*" },
  ],
};

export default nextConfig;
