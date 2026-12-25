import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  rewrites: async () => [{ source: "/", destination: "/fr" }],
};

export default nextConfig;
