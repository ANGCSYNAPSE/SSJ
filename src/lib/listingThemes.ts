/**
 * The colours and artwork of a profile. They follow its subject (a temple's deity, an artist's art, a mandal's work), and each
 * profile gets its own arrangement of them (from its id), so no two pages look the same.
 */
import type { Listing } from "@/lib/listings";

export type Motif = "note" | "drum" | "feather" | "ghungroo" | "lotus" | "diya" | "arrows" | "trident" | "flag" | "bell" | "arch";
export type Skyline = "temple" | "arches" | "waves" | "circles" | "flags";

export interface ListingTheme {
  /** Darkest and main colours of the artwork. */
  deep: string;
  main: string;
  /** A warm light colour for the glow. */
  glow: string;
  /** Lines and headings on the dark artwork. */
  gold: string;
  /** A very pale wash for the page under it. */
  soft: string;
  /** Strong colour for headings and buttons on the pale page. */
  ink: string;
  motif: Motif;
  skyline: Skyline;
}

type Palette = [deep: string, main: string, glow: string, gold: string, soft: string, ink: string];

const PALETTES: Record<string, Palette[]> = {
  royal: [["#0b1650", "#24409c", "#6d8cf0", "#ffd66b", "#f2f4fd", "#1f3380"], ["#101a45", "#3a2f8f", "#9a7bff", "#ffd98a", "#f4f2fd", "#33297c"]],
  sindoor: [["#5a1303", "#c2410c", "#ff9a3c", "#ffe08a", "#fff4ea", "#a3360a"], ["#4d0a06", "#b3270f", "#ff7a45", "#ffd66b", "#fff1ec", "#99210d"]],
  slate: [["#0d2233", "#285a7c", "#8cc8e8", "#e6f0d0", "#eef6fa", "#1f4d6c"], ["#141c33", "#3d4f86", "#a9b8f0", "#f4e5b2", "#f1f3fb", "#334272"]],
  crimson: [["#4a0420", "#a8123f", "#ff6f91", "#ffd780", "#fdf0f3", "#8f0f36"], ["#3d0610", "#9e1b24", "#ff7b6b", "#ffcf6b", "#fdf1ef", "#85161e"]],
  marigold: [["#5c2a00", "#c76a00", "#ffc233", "#fff0b3", "#fff7e6", "#9c5200"], ["#4e1f05", "#b45309", "#ffab40", "#ffe7a3", "#fff5e8", "#924307"]],
  peacock: [["#022f36", "#0b6e78", "#3fd0c9", "#f6d66b", "#ebf8f7", "#0a5860"], ["#04283f", "#0f5f8c", "#41c7e0", "#ffe08a", "#ecf6fb", "#0c4d72"]],
  maroon: [["#2e0609", "#7a1f1f", "#e8853a", "#f6dc8c", "#fdf5ec", "#6b1f1f"], ["#33100a", "#84341a", "#f0a04b", "#ffe3a0", "#fcf4ec", "#732c15"]],
  plum: [["#2a0830", "#6f1d6b", "#e06fc4", "#ffd88a", "#faf0f9", "#5e185a"], ["#32071f", "#86184f", "#ff77a8", "#ffd27a", "#fdf0f5", "#701443"]],
  indigo: [["#0f1038", "#333a8c", "#8f8bff", "#ffd66b", "#f1f2fc", "#2b3177"], ["#17093a", "#4a2a8c", "#b48cff", "#ffdd85", "#f4f0fd", "#3f2377"]],
  sandal: [["#3b2008", "#8a5a1f", "#e8b25a", "#ffe9b0", "#fbf5ea", "#744b19"], ["#40170c", "#8f4626", "#f09a5c", "#ffdfa6", "#fbf2ec", "#783a1f"]],
  stone: [["#3a1d10", "#9a4f2c", "#f0a46c", "#ffe4b8", "#fbf3ec", "#803f22"], ["#2f2a12", "#6f6424", "#d9c35a", "#fff0b8", "#f9f7e9", "#59501d"], ["#40220a", "#a8641c", "#ffbf5c", "#ffedc2", "#fcf6ea", "#8a5115"]],
  forest: [["#062b1a", "#17704a", "#54cf8f", "#f4e08a", "#eef9f2", "#125a3b"], ["#122b0a", "#3f6f1d", "#a4d65e", "#ffe78f", "#f3f9ec", "#345a18"]],
};

const has = (value: string, ...words: string[]) => words.some((w) => value.includes(w));

type Look = { palette: keyof typeof PALETTES; motif: Motif; skyline: Skyline };

function lookOf(item: Pick<Listing, "kind" | "tag" | "deity" | "name">): Look {
  const tag = item.tag.toLowerCase();

  if (item.kind === "temple") {
    const deity = `${item.deity ?? ""} ${item.name}`.toLowerCase();
    const temple = (palette: Look["palette"], motif: Motif): Look => ({ palette, motif, skyline: "temple" });
    if (has(deity, "shyam", "श्याम", "barbarik", "khatu")) return temple("royal", "arrows");
    if (has(deity, "hanuman", "हनुमान", "balaji", "बालाजी", "bajrang")) return temple("sindoor", "flag");
    if (has(deity, "shiv", "शिव", "mahadev", "महादेव", "bholenath", "shankar", "mahakal")) return temple("slate", "trident");
    if (has(deity, "durga", "दुर्गा", "devi", "देवी", "mata", "माता", "kali", "lakshmi", "saraswati", "amba", "ambe", "sati")) return temple("crimson", "lotus");
    if (has(deity, "ganesh", "गणेश", "ganpati", "vinayak")) return temple("marigold", "lotus");
    if (has(deity, "krishna", "कृष्ण", "radha", "राधा", "govind", "gopal", "thakur", "vishnu", "narayan", "bihari")) return temple("peacock", "feather");
    if (has(deity, "ram", "राम", "sita")) return temple("marigold", "arrows");
    return temple("maroon", "bell");
  }

  if (item.kind === "dharamshala") return { palette: "stone", motif: "arch", skyline: "arches" };

  if (item.kind === "mandal") {
    if (has(tag, "bhajan", "kirtan")) return { palette: "plum", motif: "note", skyline: "flags" };
    if (has(tag, "yatra", "nishan")) return { palette: "sindoor", motif: "flag", skyline: "flags" };
    if (has(tag, "seva", "welfare")) return { palette: "forest", motif: "diya", skyline: "circles" };
    if (has(tag, "trust", "charit")) return { palette: "sandal", motif: "lotus", skyline: "temple" };
    return { palette: "peacock", motif: "lotus", skyline: "flags" };
  }

  // performers: by the art they practise
  if (has(tag, "flute", "bansuri", "बांसुरी")) return { palette: "peacock", motif: "feather", skyline: "waves" };
  if (has(tag, "tabla", "dhol", "drum", "percussion", "pakhawaj", "mridang", "nagada")) return { palette: "indigo", motif: "drum", skyline: "circles" };
  if (item.kind === "dancer" || has(tag, "danc", "kathak", "bharatanatyam", "odissi", "ghoomar", "नृत्य")) return { palette: "plum", motif: "ghungroo", skyline: "circles" };
  if (has(tag, "paint", "sculpt", "rangoli", "craft", "design")) return { palette: "marigold", motif: "lotus", skyline: "arches" };
  if (has(tag, "speak", "katha", "poet", "writer", "pravachan", "anchor")) return { palette: "sandal", motif: "diya", skyline: "arches" };
  if (has(tag, "sing", "vocal", "bhajan", "kirtan", "jagran", "गायक")) return { palette: "crimson", motif: "note", skyline: "waves" };
  if (item.kind === "musician" || has(tag, "harmonium", "sitar", "violin", "keyboard", "piano", "guitar", "veena", "shehnai", "instrument")) return { palette: "indigo", motif: "note", skyline: "waves" };
  return { palette: "plum", motif: "note", skyline: "waves" };
}

/** A steady number made from the profile's id: the same profile always gets the same arrangement. */
export function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function themeFor(item: Pick<Listing, "id" | "kind" | "tag" | "deity" | "name">): ListingTheme {
  const look = lookOf(item);
  const shades = PALETTES[look.palette];
  const [deep, main, glow, gold, soft, ink] = shades[seedOf(item.id) % shades.length];
  return { deep, main, glow, gold, soft, ink, motif: look.motif, skyline: look.skyline };
}
