import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image needs only the traced files. "next start" does not support this output, so it is opt-in.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  // Hides the dev-only "Rendering…" badge. Errors are still shown.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  // Large files that keep their names: the Python runtime, the face model and the avatar. A browser keeps them for a
  // day, then uses its copy once more while it asks for a new one.
  headers: async () => [{ source: "/:folder(pyodide|mediapipe|avatar)/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] }],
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
