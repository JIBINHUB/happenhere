import type { MetadataRoute } from "next";

/** robots.txt: everything public may be crawled; private areas are kept out; points Google to the sitemap. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/jibin", "/dashboard", "/organise/dashboard", "/login", "/checkout", "/tickets", "/invite", "/api/"] },
    sitemap: "https://brittix.com/sitemap.xml",
  };
}
