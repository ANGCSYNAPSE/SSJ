/**
 * The public directories (artists, temples, dharamshalas, mandals). Everything here comes from registrations made on the website
 * and approved by the team (GET /api/v1/registrations/public); nothing is written by hand.
 */
import { useCallback, useEffect, useState } from "react";
import { API_URL, type SocialLinks } from "@/lib/api";

export type ListingKind = "artist" | "dancer" | "musician" | "temple" | "dharamshala" | "mandal";

export interface Fact {
  label: string;
  value: string;
}

export interface Listing {
  bookings?: { date: string; start: string; end: string }[];
  id: string;
  kind: ListingKind;
  name: string;
  /** What it is, in a word or two: the speciality, the temple type, the kind of mandal. */
  tag: string;
  /** A second short fact for the card's corner. */
  badge: string | null;
  city: string | null;
  state: string | null;
  location: string;
  address: string | null;
  about: string | null;
  /** The main picture. */
  image: string | null;
  gallery: string[];
  videos: string[];
  audios: string[];
  /** Deity of a temple. */
  deity: string | null;
  facts: Fact[];
  chips: { title: string; items: string[] }[];
  /** Aarti and opening hours, recurring events. */
  timings: Fact[];
  phone: string | null;
  mapsUrl: string | null;
  portfolioUrl: string | null;
  links: SocialLinks;
  createdAt: string;
}

export const KIND_LABEL: Record<ListingKind, string> = {
  artist: "Artist",
  dancer: "Dancer",
  musician: "Musician",
  temple: "Temple",
  dharamshala: "Dharamshala",
  mandal: "Mandal",
};

/** Where each kind's pages live. */
export const KIND_PATH: Record<ListingKind, string> = {
  artist: "/artists",
  dancer: "/artists",
  musician: "/artists",
  temple: "/temple-directory",
  dharamshala: "/dharamshala",
  mandal: "/organisations",
};

export const listingHref = (item: Pick<Listing, "kind" | "id">) => `${KIND_PATH[item.kind]}/${item.id}`;

type Raw = Record<string, unknown>;

const text = (value: unknown): string | null => {
  const out = typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  return out || null;
};
const list = (value: unknown): string[] => (Array.isArray(value) ? value.map(text).filter((v): v is string => Boolean(v)) : []);

/** Only ordinary web addresses may become links or pictures: anything else typed into a form is ignored. */
const web = (value: unknown): string | null => {
  const url = text(value);
  if (!url) return null;
  if (url.startsWith("/uploads/")) return `${API_URL}${url}`;
  return /^https?:\/\//i.test(url) ? url : null;
};
const webList = (value: unknown) => list(value).map(web).filter((v): v is string => Boolean(v));

const fact = (label: string, value: unknown): Fact | null => {
  const v = text(value);
  return v ? { label, value: v } : null;
};
const facts = (...items: (Fact | null)[]) => items.filter((f): f is Fact => Boolean(f));
const chips = (...groups: [string, unknown][]) => groups.map(([title, items]) => ({ title, items: list(items) })).filter((g) => g.items.length > 0);

const isVideo = (url: string) => /\.(mp4|webm|mov)(\?|$)/i.test(url);
const isAudio = (url: string) => /\.(mp3|wav|m4a|ogg)(\?|$)/i.test(url);
const isPicture = (url: string) => !isVideo(url) && !isAudio(url) && !/\.(pdf|docx?)(\?|$)/i.test(url);

export function toListing(kind: ListingKind, raw: Raw): Listing {
  const city = text(raw.city);
  const state = text(raw.state);
  const base = {
    id: String(raw.id),
    kind,
    city,
    state,
    location: [city, state].filter(Boolean).join(", "),
    address: null,
    deity: null,
    videos: [] as string[],
    audios: [] as string[],
    timings: [] as Fact[],
    phone: null,
    mapsUrl: null,
    portfolioUrl: null,
    links: {} as SocialLinks,
    createdAt: text(raw.createdAt) ?? "",
  };

  if (kind === "temple") {
    const gallery = webList(raw.gallery);
    const address = [text(raw.address), city, state, text(raw.pinCode)].filter(Boolean).join(", ") || null;
    return {
      ...base,
      name: text(raw.templeName) ?? "Temple",
      tag: text(raw.templeType) ?? "Temple",
      badge: text(raw.yearEstablished) && `Est. ${text(raw.yearEstablished)}`,
      deity: text(raw.deity),
      address,
      about: text(raw.description),
      image: web(raw.primaryPhoto) ?? gallery[0] ?? null,
      gallery: gallery.filter(isPicture),
      facts: facts(fact("Presiding deity", raw.deity), fact("Temple type", raw.templeType), fact("Established", raw.yearEstablished), fact("Managed by", raw.trustName)),
      chips: chips(["Services offered", raw.services]),
      timings: facts(fact("Opens", raw.openingTime), fact("Closes", raw.closingTime), fact("Aarti", raw.aartiTimings)),
      mapsUrl: web(raw.mapsLink),
    };
  }

  if (kind === "dharamshala") {
    const cover = web(raw.coverPhoto);
    const photos = webList(raw.propertyPhotos).filter(isPicture);
    const price = Number(raw.suggestedPrice);
    const priced = Number.isFinite(price) && price > 0 ? `₹${price.toLocaleString("en-IN")}` : null;
    const rooms = text(raw.totalRooms);
    return {
      ...base,
      name: text(raw.name) ?? "Dharamshala",
      tag: text(raw.pricingMode)?.replace(/\s*\(.*\)/, "") ?? "Pilgrim stay",
      badge: rooms && `${rooms} Rooms`,
      address: [text(raw.address), state].filter(Boolean).join(", ") || null,
      location: [text(raw.address)?.split(",").pop()?.trim(), state].filter(Boolean).join(", "),
      about: [text(raw.distanceFromTemple) && `${text(raw.distanceFromTemple)} of Khatu Shyam Temple.`, rooms && `${rooms} rooms for pilgrims.`].filter(Boolean).join(" ") || null,
      image: cover ?? photos[0] ?? null,
      gallery: photos,
      facts: facts(
        fact("Distance from temple", raw.distanceFromTemple),
        fact("Rooms", raw.totalRooms),
        fact("Dormitory", raw.dormitoryBeds),
        fact("Pricing", raw.pricingMode),
        fact("Suggested amount", priced),
        fact("Managed by", raw.trustName),
      ),
      chips: chips(["Amenities", raw.amenities]),
    };
  }

  if (kind === "mandal") {
    const logo = web(raw.logo);
    const founded = text(raw.foundingYear);
    return {
      ...base,
      name: text(raw.mandalName) ?? "Mandal",
      tag: text(raw.mandalType) ?? "Mandal",
      badge: founded && `Est. ${founded}`,
      address: [text(raw.address), city, state].filter(Boolean).join(", ") || null,
      about: text(raw.recurringEvents),
      image: logo,
      gallery: [],
      facts: facts(fact("Founded", founded), fact("Members", raw.memberCountBand), fact("President", raw.presidentName)),
      chips: chips(["Seva and activities", raw.sevaTypes]),
      phone: text(raw.officialPhone),
    };
  }

  // artists, dancers and musicians
  const work = webList(raw.workFiles);
  const photo = web(raw.profilePhoto) ?? web(raw.ownerPhoto);
  const experience = text(raw.experience);
  return {
    ...base,
    bookings: Array.isArray(raw.bookings) ? raw.bookings : [],
    name: text(raw.ownerName) ?? KIND_LABEL[kind],
    tag: text(raw.primarySpecialty) ?? KIND_LABEL[kind],
    badge: experience,
    about: text(raw.bio),
    image: photo,
    gallery: work.filter(isPicture),
    videos: work.filter(isVideo),
    audios: work.filter(isAudio),
    facts: facts(
      fact("Speciality", raw.primarySpecialty),
      fact("Also performs", raw.secondarySpecialty),
      fact("Experience", experience),
      fact("Guru / Academy", raw.guruName),
      fact("Travels", raw.travelWillingness),
      fact("Honorarium", raw.honorarium),
    ),
    chips: chips(["Available for", raw.availableEvents], ["Performs in", raw.regions]),
    portfolioUrl: web(raw.portfolioLink),
    links: (raw.ownerLinks as SocialLinks | undefined) ?? {},
  };
}

/** Each kind's list, kept for a minute: coming Back from a profile shows the list at once, where the visitor left it. */
const cache = new Map<ListingKind, { at: number; items: Listing[] }>();
const KEEP_MS = 60_000;

async function fetchKind(kind: ListingKind): Promise<Listing[]> {
  const res = await fetch(`${API_URL}/api/v1/registrations/public?type=${kind}`, { cache: "no-store" });
  const body = res.ok ? await res.json() : null;
  if (!Array.isArray(body?.data)) throw new Error("The list could not be loaded.");
  const items = (body.data as Raw[]).map((raw) => toListing(kind, raw));
  cache.set(kind, { at: Date.now(), items });
  return items;
}

const newestFirst = (a: Listing, b: Listing) => b.createdAt.localeCompare(a.createdAt);

export type ListingsState = "loading" | "ready" | "error";

/** The approved listings of these kinds, newest first. */
export function useListings(kinds: readonly ListingKind[]) {
  const key = kinds.join(",");
  const [items, setItems] = useState<Listing[]>([]);
  const [state, setState] = useState<ListingsState>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const wanted = key.split(",") as ListingKind[];
    const held = wanted.map((k) => cache.get(k));
    if (held.every((h) => h && Date.now() - h.at < KEEP_MS)) {
      setItems(held.flatMap((h) => h!.items).sort(newestFirst));
      setState("ready");
      return;
    }
    setState("loading");
    Promise.all(wanted.map(fetchKind))
      .then((lists) => {
        if (cancelled) return;
        setItems(lists.flat().sort(newestFirst));
        setState("ready");
      })
      .catch(() => !cancelled && setState("error"));
    return () => {
      cancelled = true;
    };
  }, [key, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { items, state, retry };
}
