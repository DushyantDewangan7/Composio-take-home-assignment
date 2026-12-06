import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // YouTube thumbnails are plain <img> tags, so no image domains are needed.
  poweredByHeader: false,
};

export default nextConfig;
