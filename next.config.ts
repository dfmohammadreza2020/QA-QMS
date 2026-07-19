import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // keep native/wasm modules external (loaded from node_modules at runtime)
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
};

export default nextConfig;
