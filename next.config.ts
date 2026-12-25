import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image needs only the traced files. "next start" does not support this output, so it is opt-in.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  // Hides the dev-only "Rendering…" badge. Errors are still shown.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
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
