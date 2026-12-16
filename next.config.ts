import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Gives `next dev` local copies of the Cloudflare bindings (the R2 image bucket)
initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {
  // Keep pages you've just seen for a moment, so Back and re-opening an event are instant
  experimental: { staleTimes: { dynamic: 30, static: 180 } },
  images: { unoptimized: true },
  // Old addresses go to their one current page
  async redirects() {
    return [
      { source: "/login", destination: "/dashboard", permanent: true },
      { source: "/organise/dashboard", destination: "/dashboard?new=1", permanent: true },
      { source: "/onboarding", destination: "/tickets", permanent: true },
    ];
  },
  // The website's photos live in Leaf Storage (the brittix-images bucket, under site/); keep their old addresses working
  async rewrites() {
    return [
      { source: "/photos/:path*", destination: "/img/site/photos/:path*" },
      { source: "/people/:path*", destination: "/img/site/people/:path*" },
      { source: "/artists/:path*", destination: "/img/site/artists/:path*" },
      { source: "/events/:slug/:file([a-z0-9-]+\\.(?:jpg|png|webp))", destination: "/img/site/events/:slug/:file" },
    ];
  },
};

export default nextConfig;
