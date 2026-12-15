import type { Metadata } from "next";
import { absoluteMedia, clip, fetchPublic, pageMeta } from "@/lib/seo";

/** What the server reads from the backend to name a page for search engines. Kept apart from lib/listings, which is browser code. */

type Raw = Record<string, unknown>;
const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export type ListingKind = "artist" | "dancer" | "musician" | "temple" | "dharamshala" | "mandal";

export const LISTING_PATH: Record<ListingKind, string> = {
  artist: "/artists",
  dancer: "/artists",
  musician: "/artists",
  temple: "/temple-directory",
  dharamshala: "/dharamshala",
  mandal: "/organisations",
};

const KIND_WORD: Record<ListingKind, string> = {
  artist: "Bhajan artist",
  dancer: "Dancer",
  musician: "Musician",
  temple: "Shyam temple",
  dharamshala: "Dharamshala",
  mandal: "Shyam mandal",
};

export type ListingSummary = { id: string; kind: ListingKind; name: string; about: string | null; image: string | null; place: string; updatedAt: string | null };

function summarise(kind: ListingKind, raw: Raw): ListingSummary {
  const name =
    text(kind === "temple" ? raw.templeName : kind === "dharamshala" ? raw.name : kind === "mandal" ? raw.mandalName : raw.ownerName) ?? KIND_WORD[kind];
  const about = text(raw.description) ?? text(raw.about) ?? text(raw.bio) ?? text(raw.recurringEvents) ?? text(raw.distanceFromTemple);
  const image = text(raw.primaryPhoto) ?? text(raw.coverPhoto) ?? text(raw.logo) ?? text(raw.profilePhoto) ?? text(raw.ownerPhoto);
  const place = [text(raw.city), text(raw.state)].filter(Boolean).join(", ");
  return { id: String(raw.id), kind, name, about, image: absoluteMedia(image), place, updatedAt: text(raw.updatedAt) ?? text(raw.createdAt) };
}

export async function listingsOf(kind: ListingKind): Promise<ListingSummary[]> {
  return (await fetchPublic<Raw>(`/registrations/public?type=${kind}`)).map((raw) => summarise(kind, raw));
}

/** A directory profile's title and description, from its approved registration. */
export async function listingMeta(kinds: ListingKind[], id: string, fallback: string): Promise<Metadata> {
  const all = (await Promise.all(kinds.map(listingsOf))).flat();
  const found = all.find((l) => l.id === id);
  const path = `${LISTING_PATH[kinds[0]]}/${id}`;
  if (!found) return pageMeta({ title: fallback, description: `${fallback} on the Shyam Jagat Foundation directory.`, path });
  const where = found.place ? ` in ${found.place}` : "";
  return pageMeta({
    title: `${found.name}${found.place ? ` - ${found.place}` : ""}`,
    description: found.about ? clip(found.about) : `${found.name}: ${KIND_WORD[found.kind].toLowerCase()}${where}, listed on the Shyam Jagat Foundation directory.`,
    path,
    image: found.image,
  });
}

export type BlogSummary = { slug: string; title: string; excerpt?: string | null; content?: string | null; coverImage?: string | null; author?: string | null; publishedAt?: string | null; createdAt?: string | null; updatedAt?: string | null };
export const blogPosts = () => fetchPublic<BlogSummary>("/blog-posts");

export type EventSummary = { id: string; slug?: string | null; title: string; description?: string | null; image?: string | null; location?: string | null; venueAddress?: string | null; city?: string | null; state?: string | null; startDate: string; endDate?: string | null; status?: string | null; organizerName?: string | null; updatedAt?: string | null };
export const publicEvents = () => fetchPublic<EventSummary>("/events");
