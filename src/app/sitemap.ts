import type { MetadataRoute } from "next";
import { PUBLIC_URL } from "@/lib/seo";
import { LISTING_PATH, blogPosts, listingsOf, publicEvents, type ListingKind } from "@/lib/seoData";
import { DEVOTION_ITEMS } from "@/lib/data/devotion";
import { OBSERVANCES } from "@/lib/data/observances";
import { MANDIRS } from "@/lib/mandirs";

/** /sitemap.xml: every public page, with the blog posts, events and directory profiles the backend has published. Rebuilt hourly. */
export const revalidate = 3600;

const PAGES: { path: string; priority: number; freq: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, freq: "daily" },
  { path: "/about", priority: 0.8, freq: "monthly" },
  { path: "/baba-shyam", priority: 0.9, freq: "monthly" },
  { path: "/mandir", priority: 0.8, freq: "monthly" },
  { path: "/aarti", priority: 0.9, freq: "weekly" },
  { path: "/aarti/darshan", priority: 0.8, freq: "weekly" },
  { path: "/initiatives", priority: 0.8, freq: "monthly" },
  { path: "/seva", priority: 0.8, freq: "weekly" },
  { path: "/events", priority: 0.9, freq: "daily" },
  { path: "/blog", priority: 0.8, freq: "daily" },
  { path: "/team", priority: 0.7, freq: "weekly" },
  { path: "/artists", priority: 0.7, freq: "weekly" },
  { path: "/temple-directory", priority: 0.7, freq: "weekly" },
  { path: "/dharamshala", priority: 0.7, freq: "weekly" },
  { path: "/organisations", priority: 0.7, freq: "weekly" },
  { path: "/contact", priority: 0.6, freq: "yearly" },
  { path: "/register", priority: 0.6, freq: "monthly" },
  { path: "/artist-registration", priority: 0.5, freq: "yearly" },
  { path: "/dancer-registration", priority: 0.5, freq: "yearly" },
  { path: "/musician-registration", priority: 0.5, freq: "yearly" },
  { path: "/temple-registration", priority: 0.5, freq: "yearly" },
  { path: "/mandal-registration", priority: 0.5, freq: "yearly" },
  { path: "/dharamshala-registration", priority: 0.5, freq: "yearly" },
  { path: "/signup", priority: 0.4, freq: "yearly" },
  { path: "/privacy-policy", priority: 0.3, freq: "yearly" },
  { path: "/terms", priority: 0.3, freq: "yearly" },
  { path: "/refund-policy", priority: 0.3, freq: "yearly" },
];

const at = (path: string) => `${PUBLIC_URL}${path === "/" ? "" : path}`;
const date = (v?: string | null) => (v && !Number.isNaN(Date.parse(v)) ? new Date(v) : undefined);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const kinds: ListingKind[] = ["artist", "dancer", "musician", "temple", "dharamshala", "mandal"];
  const [posts, events, ...listings] = await Promise.all([blogPosts(), publicEvents(), ...kinds.map(listingsOf)]);
  const now = new Date();

  return [
    ...PAGES.map((p) => ({ url: at(p.path), lastModified: now, changeFrequency: p.freq, priority: p.priority })),
    ...DEVOTION_ITEMS.filter((d) => d.slug !== "darshan").map((d) => ({ url: at(`/aarti/${d.slug}`), changeFrequency: "monthly" as const, priority: 0.7 })),
    ...MANDIRS.map((m) => ({ url: at(`/mandir/${m.slug}`), changeFrequency: "monthly" as const, priority: 0.7 })),
    ...OBSERVANCES.map((o) => ({ url: at(`/events/${o.slug}`), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...events
      .filter((e) => e.status !== "draft")
      .map((e) => ({ url: at(`/events/${e.slug || e.id}`), lastModified: date(e.updatedAt), changeFrequency: "weekly" as const, priority: 0.7 })),
    ...posts.map((p) => ({ url: at(`/blog/${p.slug}`), lastModified: date(p.updatedAt ?? p.publishedAt), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...listings.flat().map((l) => ({ url: at(`${LISTING_PATH[l.kind]}/${l.id}`), lastModified: date(l.updatedAt), changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
