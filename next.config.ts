import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The App Router lives under src/app to keep the workspace organized.
  // Tell Next.js to resolve routes from src instead of the legacy root app/.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
