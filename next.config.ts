import type { NextConfig } from "next";
import { securityHeaders } from "./src/lib/security/headers";

const policy = { supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL, development: process.env.NODE_ENV === "development" };

const nextConfig: NextConfig = {
  // The Docker image needs only the traced files. "next start" does not support this output, so it is opt-in.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  // Hides the dev-only "Rendering…" badge. Errors are still shown.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  headers: async () => [
    { source: "/:path*", headers: securityHeaders(policy) },
    // Workers follow the policy of their own file. Only they may use eval, which running a candidate's JavaScript needs.
    { source: "/:folder(_next/static|coding)/:file*", headers: securityHeaders({ ...policy, mayEval: true }) },
    // Large files that keep their names: the Python runtime, the face model and the avatar. A browser keeps them for a
    // day, then uses its copy once more while it asks for a new one.
    { source: "/:folder(pyodide|mediapipe|avatar)/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
  ],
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
