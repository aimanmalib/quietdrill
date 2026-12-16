import type { NextConfig } from "next";

// BUILD_STANDALONE=1 is set by the Dockerfile only; `next start` (used by e2e) wants the default output.
const nextConfig: NextConfig = {
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  poweredByHeader: false,
  devIndicators: false,
  // The drill is the first screen, so the starter's separate /try page only forwards to it.
  redirects: async () => [{ source: "/try", destination: "/", permanent: false }],
};

export default nextConfig;
