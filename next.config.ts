import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    turbopackFileSystemCacheForDev: false,
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Allow placeholder product photos hosted on kelvo.in (including NAT64 IPv6 resolution).
    dangerouslyAllowLocalIP: true,
    remotePatterns: [{ protocol: "https", hostname: "kelvo.in", pathname: "/cdn/shop/files/**", search: "" }],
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
