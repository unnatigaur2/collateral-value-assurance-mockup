import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  // This folder is its own project inside the repository.
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
