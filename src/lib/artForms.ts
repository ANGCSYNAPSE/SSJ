/**
 * The families of art an artist can practise, in the order the Artists page shows them. Each artist goes in one, by what
 * they wrote as their speciality (and whether they registered as a dancer or a musician).
 */
import type { Listing } from "@/lib/listings";
import type { Motif } from "@/lib/listingThemes";

export type ArtFamily = "singers" | "musicians" | "rhythm" | "dancers" | "speakers" | "visual" | "other";

export const FAMILIES: Record<ArtFamily, { title: string; hindi: string; line: string; motif: Motif }> = {
  singers: { title: "Bhajan singers", hindi: "भजन गायक", line: "Voices that carry Baba Shyam's name", motif: "note" },
  musicians: { title: "Musicians", hindi: "संगीतकार", line: "Melody on harmonium, flute, sitar and more", motif: "feather" },
  rhythm: { title: "Rhythm & percussion", hindi: "ताल वादक", line: "Tabla, dhol and the beat of the jagran", motif: "drum" },
  dancers: { title: "Dancers", hindi: "नर्तक", line: "Devotion in every step", motif: "ghungroo" },
  speakers: { title: "Katha & speakers", hindi: "कथावाचक", line: "Stories, pravachan and poetry", motif: "diya" },
  visual: { title: "Painters & craft", hindi: "चित्रकार", line: "Art that adorns the darbar", motif: "lotus" },
  other: { title: "More artists", hindi: "अन्य कलाकार", line: "Every gift offered to Baba", motif: "note" },
};

export const FAMILY_ORDER: ArtFamily[] = ["singers", "musicians", "rhythm", "dancers", "speakers", "visual", "other"];

const has = (value: string, ...words: string[]) => words.some((w) => value.includes(w));

export function familyOf(item: Pick<Listing, "kind" | "tag">): ArtFamily {
  const tag = item.tag.toLowerCase();
  if (has(tag, "tabla", "dhol", "drum", "percussion", "pakhawaj", "mridang", "nagada", "dholak")) return "rhythm";
  if (item.kind === "dancer" || has(tag, "danc", "kathak", "bharatanatyam", "odissi", "ghoomar", "नृत्य")) return "dancers";
  if (has(tag, "paint", "sculpt", "rangoli", "craft", "design", "photo")) return "visual";
  if (has(tag, "speak", "katha", "poet", "writer", "pravachan", "anchor", "kavi")) return "speakers";
  if (has(tag, "sing", "vocal", "bhajan", "kirtan", "jagran", "गायक", "qawwal")) return "singers";
  if (item.kind === "musician" || has(tag, "flute", "bansuri", "harmonium", "sitar", "violin", "keyboard", "piano", "guitar", "veena", "shehnai", "instrument")) return "musicians";
  return "other";
}
