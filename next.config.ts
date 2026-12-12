import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Gives `next dev` local copies of the Cloudflare bindings (the R2 image bucket)
initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {
  images: {
    // Unsplash placeholder photography for the demo. Replace with licensed R2-hosted assets before launch.
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
    unoptimized: true,
  },
};

export default nextConfig;
