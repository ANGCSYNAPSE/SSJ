import { SEVA_TYPES, type SevaOffering, type SevaType } from "@/lib/data/seva";
import { API_URL } from "@/lib/api";

/** What the team has changed on a "Give Seva" card in the admin panel. Anything left out stays as written here. */
export interface SevaChange {
  title?: string;
  hindi?: string;
  about?: string;
  offerings?: SevaOffering[];
}
export type SevaChanges = Record<string, SevaChange>;

const text = (value: unknown, fallback: string) => (typeof value === "string" && value.trim() ? value.trim() : fallback);
const offering = (o: unknown): o is SevaOffering => {
  const item = o as SevaOffering | null;
  return Boolean(item) && Number.isFinite(item!.amount) && item!.amount > 0 && typeof item!.label === "string" && item!.label.trim() !== "";
};

/** The sevas as the website shows them: its own cards with the team's changes laid over them. */
export function withChanges(changes: SevaChanges | null | undefined): SevaType[] {
  return SEVA_TYPES.map((seva) => {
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
