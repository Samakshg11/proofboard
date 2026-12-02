import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev and production builds must not share .next: `next build` deletes
  // chunks the running dev server still references, causing MODULE_NOT_FOUND.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  outputFileTracingRoot: process.cwd(),
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "*.onrender.com" },
      { protocol: "https", hostname: "raw.githubusercontent.com" },
    ],
  },
};

export default nextConfig;
