import type { SevaIcon } from "@/components/seva/DharmaIcons";
import { SEVA_TYPES, type SevaOffering, type SevaType } from "@/lib/data/seva";
import { API_URL } from "@/lib/api";

/** What the team has changed on a "Give Seva" card in the admin panel. Anything left out stays as written here. */
export interface SevaChange {
  title?: string;
  hindi?: string;
  about?: string;
  offerings?: SevaOffering[];
  /** Only on a card the team added in the admin panel: it is shown after the website's own cards. */
  custom?: boolean;
  tagline?: string;
  icon?: SevaIcon;
  tone?: [string, string];
}
export type SevaChanges = Record<string, SevaChange>;

const text = (value: unknown, fallback: string) => (typeof value === "string" && value.trim() ? value.trim() : fallback);
const offering = (o: unknown): o is SevaOffering => {
  const item = o as SevaOffering | null;
  return Boolean(item) && Number.isFinite(item!.amount) && item!.amount > 0 && typeof item!.label === "string" && item!.label.trim() !== "";
};

const ICONS: SevaIcon[] = ["thali", "cow", "book", "kalash", "paduka", "health", "ambulance", "elder", "shelter", "diya"];
const colour = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

/** A card the team added, if it has everything a card needs; otherwise it is left out. */
function added(slug: string, change: SevaChange): SevaType | null {
  const offerings = Array.isArray(change.offerings) ? change.offerings.filter(offering) : [];
  const title = text(change.title, "");
  const about = text(change.about, "");
  if (!/^[a-z0-9-]{1,60}$/.test(slug) || !title || !about || !offerings.length) return null;
  const tone: [string, string] = Array.isArray(change.tone) && colour(change.tone[0]) && colour(change.tone[1]) ? [change.tone[0], change.tone[1]] : ["#f59e3b", "#c2570c"];
  return {
    slug,
    title,
    hindi: text(change.hindi, title),
    tagline: text(change.tagline, about.split(/(?<=\.)\s/)[0]),
    about,
    icon: change.icon && ICONS.includes(change.icon) ? change.icon : "diya",
    tone,
    offerings,
  };
}

/** The sevas as the website shows them: its own cards with the team's changes laid over them, then the cards the team added. */
export function withChanges(changes: SevaChanges | null | undefined): SevaType[] {
  const own = SEVA_TYPES.map((seva) => {
    const change = changes?.[seva.slug];
    if (!change) return seva;
    const offerings = Array.isArray(change.offerings) ? change.offerings.filter(offering) : [];
    return {
      ...seva,
      title: text(change.title, seva.title),
      hindi: text(change.hindi, seva.hindi),
      about: text(change.about, seva.about),
      offerings: offerings.length ? offerings : seva.offerings,
    };
  });
  const extra = Object.entries(changes ?? {})
    .filter(([slug, change]) => change?.custom && !SEVA_TYPES.some((seva) => seva.slug === slug))
    .map(([slug, change]) => added(slug, change))
    .filter((seva): seva is SevaType => seva !== null);
  if (!extra.length) return own;
  // the "Seva of Own Wish" stays last
  const wish = own.filter((seva) => seva.special);
  return [...own.filter((seva) => !seva.special), ...extra, ...wish];
}

/**
 * Read by the server while it makes the page, so the words are right from the first moment (and are translated like the
 * rest of the page). Asked again at most once a minute. If it cannot be had, the cards are shown as written here.
 */
export async function loadSevaChanges(): Promise<SevaChanges> {
  try {
    const res = await fetch(`${API_URL}/api/v1/donations/catalogue`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return {};
    const data = (await res.json())?.data;
    return data && typeof data === "object" && !Array.isArray(data) ? (data as SevaChanges) : {};
  } catch {
    return {};
  }
}
