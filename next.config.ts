import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  rewrites: async () => [
    { source: "/", destination: "/fr" },
    { source: "/sources", destination: "/fr/sources" },
    { source: "/legal", destination: "/fr/legal" },
    { source: "/share/:path*", destination: "/fr/share/:path*" },
  ],
};

export default nextConfig;
