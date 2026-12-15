import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native database drivers: keep them out of the bundler.
  serverExternalPackages: ["better-sqlite3", "libsql"],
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
