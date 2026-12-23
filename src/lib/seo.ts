import type { Metadata } from "next";
import { CONTACT, SITE } from "@/lib/constants";

/** The backend's address, read here (not from lib/api) so the server-only metadata code pulls in no browser code. */
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000").replace(/\/+$/, "");

/**
 * The one address search engines are given for every page: always www.shyamjagat.com, whatever address the page was opened on
 * (shyamjagat.com, a vercel.app address, localhost), so Google counts every copy as the one site.
 */
export const PUBLIC_URL = SITE.domain;

/** The picture shown when a page is shared (WhatsApp, Facebook, X): public/images/brand/share.jpg, 1200 × 630. */
export const SHARE_IMAGE = { url: "/images/brand/share.jpg", width: 1200, height: 630, alt: `${SITE.name} — सहयोग, सेवा और समर्पण` };

/** Cuts a description to what search results show (about 160 letters), at a word. */
export function clip(text: string, max = 160): string {
  const plain = text.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  if (plain.length <= max) return plain;
  return `${plain.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

/**
 * A page's title, description, canonical address and share card in one call. `path` is the page's own address ("/about");
 * `image` replaces the site's share picture, e.g. an event's own poster.
 */
export function pageMeta({
  title,
  description,
  path,
  image,
  type = "website",
  noindex = false,
}: {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  type?: "website" | "article";
  noindex?: boolean;
}): Metadata {
  const desc = clip(description);
  const images = image ? [{ url: image, alt: title }] : [SHARE_IMAGE];
  return {
    title,
    description: desc,
    alternates: { canonical: path },
    openGraph: { title, description: desc, url: path, type, siteName: SITE.name, locale: "en_IN", images },
    twitter: { card: "summary_large_image", title, description: desc, images: images.map((i) => i.url) },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** A picture from the backend as a full address (uploads are stored as /uploads/…). */
export function absoluteMedia(src: string | null | undefined): string | null {
  if (!src) return null;
  if (/^https?:\/\//i.test(src)) return src;
  return src.startsWith("/uploads") || src.startsWith("/api/") ? `${API_URL}${src}` : `${PUBLIC_URL}${src}`;
}

/** Reads a public list from the backend on the server, kept for five minutes; an empty list when it cannot be reached. */
export async function fetchPublic<T>(path: string): Promise<T[]> {
  try {
    const res = await fetch(`${API_URL}/api/v1${path}`, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    const body = await res.json();
    return Array.isArray(body?.data) ? (body.data as T[]) : [];
  } catch {
    return [];
  }
}

/** Who runs the site, for search engines (schema.org): shown with the name, logo and contact in results. */
export const ORGANIZATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "NGO",
  "@id": `${PUBLIC_URL}/#organization`,
  name: SITE.name,
  alternateName: ["Shyam Jagat", "Shree Shyam Jagat", "श्याम जगत"],
  url: PUBLIC_URL,
  logo: `${PUBLIC_URL}/images/brand/logo-mark.png`,
  image: `${PUBLIC_URL}${SHARE_IMAGE.url}`,
  description:
    "Shyam Jagat Foundation brings together devotees of Baba Shyam (Khatu Shyam Ji) for seva, bhajan, temple and community work across India.",
  email: CONTACT.email,
  telephone: CONTACT.phone.replace(/\s+/g, ""),
  address: {
    "@type": "PostalAddress",
    streetAddress: "First Floor, Plot No. 70, Udyog Vihar Phase 6, Sector 37",
    addressLocality: "Gurugram",
    addressRegion: "Haryana",
    postalCode: "122004",
    addressCountry: "IN",
  },
  areaServed: "IN",
};

export const WEBSITE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${PUBLIC_URL}/#website`,
  name: SITE.name,
  url: PUBLIC_URL,
  inLanguage: ["en-IN", "hi-IN"],
  publisher: { "@id": `${PUBLIC_URL}/#organization` },
};

/** The "Home › Section › Page" trail search engines show instead of the bare address. */
export function breadcrumbSchema(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...trail].map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: t.name,
      item: `${PUBLIC_URL}${t.path === "/" ? "" : t.path}`,
    })),
  };
}

/** Puts schema.org data in the page; `<` is escaped so text from the backend can never close the script tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
