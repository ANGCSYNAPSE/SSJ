import type { MetadataRoute } from "next";
import { PUBLIC_URL } from "@/lib/seo";

/** /robots.txt: every public page may be crawled; sign-in, account and API addresses are left out. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/profile",
          "/notifications",
          "/complete-profile",
          "/complete-registration",
          "/forgot-password",
          "/reset-password",
          "/card/",
          "/certificate-preview",
        ],
      },
    ],
    sitemap: `${PUBLIC_URL}/sitemap.xml`,
    host: PUBLIC_URL,
  };
}
