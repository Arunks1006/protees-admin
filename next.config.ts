import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    turbopackFileSystemCacheForDev: false,
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Allow product photos hosted on external HTTPS CDNs and local protees-backend storage.
    dangerouslyAllowLocalIP: true,
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "localhost", port: "4000", pathname: "/storage/**", search: "" },
      { protocol: "http", hostname: "127.0.0.1", port: "4000", pathname: "/storage/**", search: "" },
      { protocol: "http", hostname: "localhost", port: "4000", pathname: "/uploads/**", search: "" },
      { protocol: "http", hostname: "127.0.0.1", port: "4000", pathname: "/uploads/**", search: "" },
    ],
  },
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
