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

/** What an approved artist shows on their page (the team can have hidden single items already). */
export interface PublicShowcase {
  cover?: string;
  photo?: string;
  tagline?: string;
  kinds: string[];
  events: { id: string; when: "past" | "upcoming"; name: string; date: string; place: string; poster?: string; note?: string }[];
  photos: { id: string; url: string; caption?: string }[];
  videos: { id: string; url: string; title?: string }[];
  socials: Partial<Record<"youtube" | "instagram" | "facebook" | "spotify" | "website", string>>;
  playlist: { id: string; title: string; url: string }[];
  achievements: { id: string; title: string; year?: string }[];
}

/** The role an artist registered in (from the Role Manager): its id, group, icon and colours. */
export interface ListingRole {
  id: string | null;
  group: "artists" | "services" | "places" | "organisations";
  icon: string | null;
  theme: string | null;
  nameHi: string | null;
}


/** What an artist's question on their Book form can be: a short or long answer, a number, a date, yes or no, one choice, or tick boxes. */
export const BOOKING_KINDS = ["text", "long", "number", "date", "yesno", "choice", "multi"] as const;
export const BOOKING_MAX_QUESTIONS = 8;
export const BOOKING_MAX_OPTIONS = 12;

/** A question an artist adds to their Book form. */
export type BookingQuestion = { label: string; type: (typeof BOOKING_KINDS)[number]; hint?: string; options?: string[]; required: boolean };

export function bookingQuestions(raw: unknown): BookingQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((q): q is Record<string, unknown> => Boolean(q) && typeof q === "object" && typeof (q as { label?: unknown }).label === "string")
    .map((q) => ({
      label: String(q.label),
      type: ((BOOKING_KINDS as readonly string[]).includes(String(q.type)) ? q.type : "text") as BookingQuestion["type"],
      ...(typeof q.hint === "string" && q.hint.trim() ? { hint: q.hint } : {}),
      options: Array.isArray(q.options) ? q.options.map(String).filter(Boolean) : undefined,
      required: q.required === true,
    }))
    .slice(0, BOOKING_MAX_QUESTIONS);
}

export interface Listing {
  bookings?: { date: string; start: string; end: string }[];
  /** Kinds chosen under their role (Bhajan singer, Kirtan singer …). */
  kinds: string[];
  role: ListingRole | null;
  show: PublicShowcase | null;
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
  /** An artist's own cover picture, for the top of their page. */
  cover?: string | null;
  /** The pictures an artist picked for their card on the Artists page. */
  cardPhotos?: string[];
  /** The questions an artist added to their Book form (after name, phone, date and place). */
  bookingForm?: BookingQuestion[];
  /** the words on their Book button; empty means "Book <first name>" */
  bookingLabel?: string;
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

/**
 * What an artist's "Latest …" card holds, by what they do: songs for musicians and singers, performances for dancers, talks for
 * speakers, and their work for everyone else.
 */
export function worksOf(kind: ListingKind | string, what: (string | null | undefined)[] = []) {
  const words = what.filter(Boolean).join(" ").toLowerCase();
  const songs = { title: "Latest songs", item: "Song", empty: "No songs listed yet.", add: "Add a song", placeholder: "Song name" };
  const dances = { title: "Latest performances", item: "Performance", empty: "No performances listed yet.", add: "Add a performance", placeholder: "Performance name" };
  // their role decides first; an artist's own words after that
  if (kind === "dancer") return dances;
  if (kind === "musician") return songs;
  if (/danc/.test(words)) return dances;
  if (/sing|music|bhajan|kirtan|composer|vocal|instrument/.test(words)) return songs;
  if (/speak|katha|pravachan/.test(words)) return { title: "Latest talks", item: "Talk", empty: "No talks listed yet.", add: "Add a talk", placeholder: "Talk title" };
  return { title: "Latest work", item: "Work", empty: "No work listed yet.", add: "Add your work", placeholder: "Title" };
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
    kinds: [] as string[],
    role: null,
    show: null,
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

  // artists, dancers and musicians: their events and songs come from their page (the showcase) and from their own registration
  const own = { events: Array.isArray(raw.shows) ? (raw.shows as Raw[]).map((e) => ({ ...e, when: isUpcoming(String(e.date ?? "")) ? "upcoming" : "past" })) : [], playlist: Array.isArray(raw.playlist) ? raw.playlist : [] };
  const pageShow = raw.showcase && typeof raw.showcase === "object" ? (raw.showcase as Raw) : null;
  const show =
    pageShow || own.events.length || own.playlist.length
      ? showcaseOf({
          ...(pageShow ?? {}),
          events: [...(Array.isArray(pageShow?.events) ? (pageShow!.events as Raw[]) : []), ...own.events],
          playlist: [...(Array.isArray(pageShow?.playlist) ? (pageShow!.playlist as Raw[]) : []), ...own.playlist],
        })
      : null;
  const work = webList(raw.workFiles);
  const photo = show?.photo ?? web(raw.profilePhoto) ?? web(raw.ownerPhoto);
  const experience = text(raw.experience);
  const socials = show?.socials ?? {};
  return {
    ...base,
    kinds: list(raw.kinds).length ? list(raw.kinds) : (show?.kinds ?? []),
    show,
    role: raw.icon || raw.roleId
      ? { id: text(raw.roleId), group: (text(raw.roleGroup) as ListingRole["group"]) ?? "artists", icon: text(raw.icon), theme: text(raw.theme), nameHi: text(raw.roleNameHi) }
      : null,
    bookings: Array.isArray(raw.bookings) ? raw.bookings : [],
    name: text(raw.ownerName) ?? KIND_LABEL[kind],
    tag: text(raw.primarySpecialty) ?? KIND_LABEL[kind],
    badge: experience,
    about: text(raw.bio),
    image: photo,
    cover: web(raw.coverPhoto),
    cardPhotos: webList(raw.cardPhotos).filter(isPicture),
    bookingForm: bookingQuestions(raw.bookingForm),
    bookingLabel: typeof raw.bookingLabel === "string" ? raw.bookingLabel.trim().slice(0, 40) : "",
    gallery: [...work.filter(isPicture), ...(show?.photos.map((p) => p.url) ?? [])],
    videos: work.filter(isVideo),
    audios: work.filter(isAudio),
    facts: facts(
      fact("Speciality", raw.primarySpecialty),
      fact("Experience", experience),
      fact("Guru / Academy", raw.guruName),
      fact("Travels", raw.travelWillingness),
      fact("Honorarium", raw.honorarium),
    ),
    chips: chips(["Available for", raw.availableEvents], ["Performs in", raw.regions]),
    portfolioUrl: web(raw.portfolioLink),
    links: { ...((raw.ownerLinks as SocialLinks | undefined) ?? {}), ...pick(socials, ["youtube", "instagram", "facebook", "website"]) },
  };
}

const pick = <T extends Record<string, string | undefined>>(o: T, keys: string[]) =>
  Object.fromEntries(Object.entries(o).filter(([k, v]) => keys.includes(k) && v && web(v))) as SocialLinks;

/** The showcase as sent by the server, with every link and picture checked (uploads made absolute). */
function showcaseOf(value: unknown): PublicShowcase | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const rows = (key: string) => (Array.isArray(v[key]) ? (v[key] as Raw[]) : []);
  const id = (r: Raw, i: number) => text(r.id) ?? String(i);
  return {
    cover: web(v.cover) ?? undefined,
    photo: web(v.photo) ?? undefined,
    tagline: text(v.tagline) ?? undefined,
    kinds: list(v.kinds),
    events: rows("events")
      .map((r, i) => ({ id: id(r, i), when: r.when === "upcoming" ? ("upcoming" as const) : ("past" as const), name: text(r.name) ?? "", date: text(r.date) ?? "", place: text(r.place) ?? "", poster: web(r.poster) ?? undefined, note: text(r.note) ?? undefined }))
      .filter((e) => e.name && /^\d{4}-\d{2}-\d{2}$/.test(e.date)),
    photos: rows("photos").map((r, i) => ({ id: id(r, i), url: web(r.url) ?? "", caption: text(r.caption) ?? undefined })).filter((p) => p.url),
    videos: rows("videos").map((r, i) => ({ id: id(r, i), url: web(r.url) ?? "", title: text(r.title) ?? undefined })).filter((p) => p.url),
    socials: Object.fromEntries(Object.entries((v.socials as Record<string, unknown>) ?? {}).map(([k, u]) => [k, web(u)]).filter(([, u]) => u)),
    playlist: rows("playlist").map((r, i) => ({ id: id(r, i), title: text(r.title) ?? "", url: web(r.url) ?? "" })).filter((p) => p.title && p.url),
    achievements: rows("achievements").map((r, i) => ({ id: id(r, i), title: text(r.title) ?? "", year: text(r.year) ?? undefined })).filter((a) => a.title),
  };
}

/** Whether an event is still to come (today counts), by its date in India. */
export const isUpcoming = (date: string) => date >= new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);

/** A video link as something that can play on the page: a YouTube id, an uploaded file, or only a link to open. */
export function videoOf(url: string): { kind: "youtube"; id: string; thumb: string } | { kind: "file" } | { kind: "link" } {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/i);
  if (yt) return { kind: "youtube", id: yt[1], thumb: `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg` };
  if (isVideo(url) || url.includes("/uploads/")) return { kind: "file" };
  return { kind: "link" };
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
