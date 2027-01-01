"use client";

import { useEffect, useState } from "react";
import palette from "./profile-palette.json";
import { request } from "@/lib/api";

/** The twenty ranks, lowest first: Star to Crown Ambassador. Each is one step. */
export const RANK_TIERS = [
  "star",
  "super_star",
  "bronze",
  "silver",
  "gold",
  "platinum",
  "pearl",
  "topaz",
  "emerald",
  "sapphire",
  "ruby",
  "opal",
  "diamond",
  "double_diamond",
  "blue_diamond",
  "black_diamond",
  "crown",
  "crown_diamond",
  "royal_ambassador",
  "crown_ambassador",
] as const;
/** A rank of the ladder, or "arc" from the earlier ladder (seven metals of three steps), which a person may still hold. */
export type RankTier = (typeof RANK_TIERS)[number] | "arc";

/** A rank as anyone may see it: "Gold" (the earlier ladder's ranks also had a step: "Silver 2"). */
export interface Rank {
  name: string;
  tier: RankTier;
  division: number | null;
}

export interface MyRank {
  /** How many people count towards the ranks (the whole network, or only their own referrals, as the admin set). */
  size: number;
  basis: "network" | "direct";
  rank: (Rank & { level: number; target: number; benefits: string | null; achievedAt: string }) | null;
  next: (Rank & { level: number; target: number; needed: number }) | null;
  /** A rank reached but not yet shown: the highest new one, how many steps it was, and the points they brought. */
  news: (Rank & { steps: number; points: number; benefits: string | null; achievedAt: string }) | null;
}

/** What stands in the middle of the medal. */
export type Emblem = "star" | "stars" | "pearl" | "gem" | "diamond" | "diamonds" | "crown";

/**
 * How each rank looks: the medal's metal, its face, the ink on it, its ribbon, the colour a card takes on, and the colours the
 * profile's banner takes on (`deep`, a dark gradient, and `glow`, the light lines and words on it).
 */
export interface Metal {
  label: string;
  hindi: string;
  /** A few words about the rank: "The first star", "शुरुआती तारा". */
  tagline: string;
  taglineHi: string;
  hi: string;
  mid: string;
  lo: string;
  face: [string, string];
  ink: string;
  ribbon: [string, string];
  /** The card's accent: its frame, the ring round the photo, the chip. */
  accent: string;
  /** A soft wash of the colour, behind the chip. */
  wash: string;
  /** The rim's colours, when not hi → mid → lo (some gems are many-coloured). */
  rim?: string[];
  emblem: Emblem;
  /** The profile banner's background, a dark gradient: from, middle, to. */
  deep: [string, string, string];
  /** The banner's light colour, as "r g b" (its frame, its pattern, its gold words). */
  glow: string;
}

type Look = Omit<Metal, "label" | "hindi" | "tagline" | "taglineHi">;
const look = (label: string, hindi: string, tagline: string, taglineHi: string, rest: Look): Metal => ({ label, hindi, tagline, taglineHi, ...rest });

export const METALS: Record<RankTier, Metal> = {
  star: look("Star", "स्टार", "The first star", "शुरुआती तारा", {
    hi: "#fff6c8", mid: "#f4c542", lo: "#8a6410", face: ["#ffe27a", "#c9961c"], ink: "#5c3d05", ribbon: ["#5b67d8", "#2b2f86"], accent: "#c9961c", wash: "#fff8dd",
    emblem: "star", deep: ["#141a4a", "#26307a", "#0e1236"], glow: "255 214 107",
  }),
  super_star: look("Super Star", "सुपर स्टार", "A shining star", "चमकता सितारा", {
    hi: "#fffbe0", mid: "#ffb703", lo: "#9a4a00", face: ["#ffd65c", "#e08a00"], ink: "#5a2a00", ribbon: ["#e63946", "#9d0208"], accent: "#e08a00", wash: "#fff4d6",
    emblem: "stars", deep: ["#3a0a2e", "#6b1450", "#22061c"], glow: "255 196 77",
  }),
  bronze: look("Bronze", "ब्रॉन्ज़", "Bronze medal level", "कांस्य पदक स्तर", {
    hi: "#f8d0a8", mid: "#c27a3e", lo: "#6e3a13", face: ["#e9a86c", "#94552a"], ink: "#5a2c0b", ribbon: ["#d8914b", "#9a5a26"], accent: "#b8692d", wash: "#fbeee2",
    emblem: "star", deep: ["#2b140a", "#5c2d14", "#1e0d06"], glow: "240 186 130",
  }),
  silver: look("Silver", "सिल्वर", "Silver level", "रजत स्तर", {
    hi: "#ffffff", mid: "#c3c9d1", lo: "#6f7885", face: ["#f3f5f8", "#a7afba"], ink: "#4a525e", ribbon: ["#e3936f", "#b0603f"], accent: "#8d96a3", wash: "#f1f3f6",
    emblem: "star", deep: ["#1c2128", "#3a4350", "#12161b"], glow: "220 228 238",
  }),
  gold: look("Gold", "गोल्ड", "Gold level", "स्वर्ण स्तर", {
    hi: "#fff3c0", mid: "#e2ad2f", lo: "#8a5a08", face: ["#ffd96e", "#c48b19"], ink: "#704304", ribbon: ["#f2c75c", "#b8851a"], accent: "#d49a17", wash: "#fff6dc",
    emblem: "star", deep: ["#2e1d02", "#5e3c06", "#1d1201"], glow: "255 214 107",
  }),
  platinum: look("Platinum", "प्लैटिनम", "Platinum level", "प्लैटिनम स्तर", {
    hi: "#ffffff", mid: "#b8cde1", lo: "#4f6b88", face: ["#eef4fa", "#98b0c8"], ink: "#2f4a66", ribbon: ["#7ea6cc", "#46698f"], accent: "#5f84aa", wash: "#edf3f9",
    emblem: "star", deep: ["#16222f", "#2f4a66", "#0e1620"], glow: "200 220 240",
  }),
  pearl: look("Pearl", "पर्ल", "Pearl level", "मोती स्तर", {
    hi: "#ffffff", mid: "#efe3ea", lo: "#8c6f80", face: ["#fff9fc", "#d9c3d0"], ink: "#5b3f50", ribbon: ["#f2b8cf", "#b5718f"], accent: "#b58aa2", wash: "#fbf3f7",
    emblem: "pearl", deep: ["#2a1622", "#563046", "#1a0d15"], glow: "248 226 238",
  }),
  topaz: look("Topaz", "टोपाज़", "Topaz level", "पुखराज स्तर", {
    hi: "#fff0c2", mid: "#f3a530", lo: "#8a4b07", face: ["#ffd27a", "#d6801a"], ink: "#5a2e02", ribbon: ["#f6b84b", "#b86b12"], accent: "#d6801a", wash: "#fff3df",
    emblem: "gem", deep: ["#2e1503", "#6a3407", "#1d0d02"], glow: "255 199 112",
  }),
  emerald: look("Emerald", "एमराल्ड", "Emerald level", "पन्ना स्तर", {
    hi: "#d9ffe9", mid: "#2fbf71", lo: "#0b5a33", face: ["#8ef0b8", "#1d9a58"], ink: "#053d22", ribbon: ["#3ccf86", "#127a46"], accent: "#1d9a58", wash: "#e6f8ee",
    emblem: "gem", deep: ["#04261a", "#0b4d33", "#02180f"], glow: "130 235 178",
  }),
  sapphire: look("Sapphire", "सैफायर", "Sapphire level", "नीलम स्तर", {
    hi: "#dfe9ff", mid: "#3a66e0", lo: "#0f2a7a", face: ["#8eaaff", "#2448b8"], ink: "#e8eeff", ribbon: ["#4c78f0", "#1b3aa0"], accent: "#2a52c8", wash: "#e9efff",
    emblem: "gem", deep: ["#07143d", "#14307e", "#040c28"], glow: "150 180 255",
  }),
  ruby: look("Ruby", "रूबी", "Ruby level", "माणिक स्तर", {
    hi: "#ffd6de", mid: "#d61f45", lo: "#6e0a1f", face: ["#ff7d97", "#b3132f"], ink: "#fff0f3", ribbon: ["#e0365a", "#8f0e28"], accent: "#c0183a", wash: "#fdecef",
    emblem: "gem", deep: ["#2e0510", "#650d22", "#1d030a"], glow: "255 140 165",
  }),
  opal: look("Opal", "ओपल", "Opal gem level", "ओपल रत्न स्तर", {
    hi: "#ffffff", mid: "#a9e4e8", lo: "#4c6f9a", face: ["#f2fbff", "#9ad0e6"], ink: "#2f4d73", ribbon: ["#c6a7ef", "#7d5bc4"], accent: "#6b8fc4", wash: "#eef8fb",
    rim: ["#ffffff", "#bfefff", "#f9c6e8", "#c9b6ff", "#b8f5d8", "#ffe9b3"], emblem: "gem", deep: ["#13213a", "#2c3f6b", "#1f1236"], glow: "196 228 248",
  }),
  diamond: look("Diamond", "डायमंड", "Diamond level", "हीरा स्तर", {
    hi: "#f2feff", mid: "#68d3f1", lo: "#156b94", face: ["#d4f6ff", "#43b7df"], ink: "#0b4a6a", ribbon: ["#43b9e2", "#167dab"], accent: "#1f9bcf", wash: "#e6f8fd",
    emblem: "diamond", deep: ["#06283a", "#0f5274", "#041a26"], glow: "150 228 252",
  }),
  double_diamond: look("Double Diamond", "डबल डायमंड", "Twice the diamond", "दोहरा हीरा", {
    hi: "#f5fdff", mid: "#8fd8f5", lo: "#1d5f8a", face: ["#e0f7ff", "#5bbbe3"], ink: "#0d3d5c", ribbon: ["#5ec4ec", "#1f7fb0"], accent: "#2b8fc2", wash: "#e9f8fd",
    emblem: "diamonds", deep: ["#082033", "#16466b", "#051421"], glow: "176 232 255",
  }),
  blue_diamond: look("Blue Diamond", "ब्लू डायमंड", "The blue diamond", "नीला हीरा", {
    hi: "#e3f2ff", mid: "#1e7bff", lo: "#0a2f7a", face: ["#8cc4ff", "#1a5fd6"], ink: "#eaf4ff", ribbon: ["#2f8cff", "#0f45b0"], accent: "#1a66e0", wash: "#e6f0ff",
    emblem: "diamond", deep: ["#04123a", "#0b2f86", "#020a24"], glow: "120 182 255",
  }),
  black_diamond: look("Black Diamond", "ब्लैक डायमंड", "The black diamond", "काला हीरा", {
    hi: "#e8eaee", mid: "#50555e", lo: "#0b0c0f", face: ["#8a909a", "#23262c"], ink: "#f4f5f7", ribbon: ["#3a3e46", "#111317"], accent: "#3c4049", wash: "#eceef1",
    rim: ["#f5f6f8", "#9aa0aa", "#2b2e34", "#0b0c0f", "#9aa0aa", "#f5f6f8"], emblem: "diamond", deep: ["#08090b", "#1d2026", "#030304"], glow: "214 218 226",
  }),
  crown: look("Crown", "क्राउन", "Crown holder", "ताज धारक", {
    hi: "#f4e6ff", mid: "#a265e2", lo: "#45166f", face: ["#d7b4ff", "#7a39c0"], ink: "#fff0b3", ribbon: ["#f2c75c", "#b8851a"], accent: "#8445c8", wash: "#f4ecfd",
    emblem: "crown", deep: ["#1f0836", "#45166f", "#140422"], glow: "255 222 140",
  }),
  crown_diamond: look("Crown Diamond", "क्राउन डायमंड", "Crown and diamond", "ताज और हीरा", {
    hi: "#f3ecff", mid: "#8c6cf0", lo: "#2c1a73", face: ["#cbbcff", "#6a48d6"], ink: "#fff3c4", ribbon: ["#f2c75c", "#b8851a"], accent: "#6f4fd8", wash: "#f1edff",
    rim: ["#fff3c4", "#e2ad2f", "#c9b6ff", "#7d5bd6", "#bfefff", "#e2ad2f"], emblem: "crown", deep: ["#120b3a", "#2c1a73", "#0a0624"], glow: "214 200 255",
  }),
  royal_ambassador: look("Royal Ambassador", "रॉयल एम्बेसडर", "Royal representative", "शाही प्रतिनिधि", {
    hi: "#ffe9b0", mid: "#b8862b", lo: "#4a1410", face: ["#ffd27a", "#9c2a1e"], ink: "#fff3d0", ribbon: ["#8b1a1a", "#4d0b0b"], accent: "#a8321f", wash: "#fbeee6",
    rim: ["#fff1b0", "#e2ad2f", "#9c2a1e", "#5e1010", "#e2ad2f", "#fff1b0"], emblem: "crown", deep: ["#2a0606", "#5e1010", "#1a0303"], glow: "255 214 107",
  }),
  crown_ambassador: look("Crown Ambassador", "क्राउन एम्बेसडर", "The highest peak", "सर्वोच्च शिखर", {
    hi: "#fff6d0", mid: "#e2b13a", lo: "#2a1a02", face: ["#ffe08a", "#3a2a08"], ink: "#ffe9a0", ribbon: ["#1c1c1c", "#000000"], accent: "#c99a22", wash: "#fff7e0",
    rim: ["#fff7d0", "#f2c75c", "#8a5a08", "#151515", "#f2c75c", "#fff7d0"], emblem: "crown", deep: ["#0b0904", "#2a210b", "#050402"], glow: "255 222 125",
  }),
  // from the earlier ladder: someone may still hold it until the new ranks are in place
  arc: look("Arc", "आर्क", "", "", {
    hi: "#ffe6b5", mid: "#f2711d", lo: "#7a1c0d", face: ["#ffb760", "#c13f0b"], ink: "#fff5da", ribbon: ["#9b2222", "#5e1010"], accent: "#d9480f", wash: "#fff0e4",
    rim: ["#fff1b0", "#f7a21b", "#e8461b", "#b3155a", "#6a1b9a", "#f7a21b"], emblem: "crown", deep: ["#2a0b0b", "#5a1a14", "#2a0b0b"], glow: "255 214 107",
  }),
};

export const metalOf = (tier: string | null | undefined): Metal | null => (tier && tier in METALS ? METALS[tier as RankTier] : null);

/**
 * How the whole profile is coloured for a rank. Every colour of the profile belongs to one of four families: the saffron
 * (buttons, links, the active tab), the maroon (headings, the side panel, the banner, dark text), the gold (frames, rings,
 * highlights) and the cream (the light washes behind everything). A rank gives each family a hue (OKLCH degrees) and how
 * strong it is (its chroma, as a share of the saffron look's); every colour keeps its own lightness, so light stays light
 * and the design reads the same, only in the rank's colours. `lift` makes the maroon family a little lighter (or darker);
 * `pl` darkens the saffron family's buttons and links, so cool colours stay rich and white words on them stay clear.
 */
type Family = "p" | "d" | "g" | "t";
export type Grade = Record<Family, [hue: number, strength: number]> & { lift: number; pl: number };

export const RANK_GRADES: Partial<Record<RankTier, Grade>> = {
  // indigo night with starlight gold
  star: { p: [272, 0.8], d: [276, 0.85], g: [88, 1], t: [275, 1.12], lift: 0.04, pl: -0.13 },
  // rose and pink with gold
  super_star: { p: [358, 0.85], d: [352, 0.85], g: [82, 1], t: [355, 1.04], lift: 0.04, pl: -0.07 },
  // warm copper
  bronze: { p: [46, 0.72], d: [44, 0.8], g: [62, 0.8], t: [55, 1.04], lift: 0.05, pl: -0.07 },
  // cool slate and silver
  silver: { p: [255, 0.32], d: [256, 0.38], g: [248, 0.16], t: [250, 0.35], lift: 0.13, pl: -0.08 },
  // bright yellow gold
  gold: { p: [82, 0.92], d: [68, 0.8], g: [94, 1], t: [92, 1.2], lift: 0.05, pl: -0.05 },
  // icy steel blue
  platinum: { p: [244, 0.45], d: [246, 0.48], g: [232, 0.3], t: [240, 0.51], lift: 0.08, pl: -0.12 },
  // blush pearl and mauve
  pearl: { p: [350, 0.45], d: [344, 0.48], g: [40, 0.32], t: [350, 0.51], lift: 0.07, pl: -0.1 },
  // honey amber with chocolate
  topaz: { p: [68, 0.9], d: [52, 0.75], g: [86, 1], t: [76, 1.2], lift: 0.05, pl: -0.03 },
  // emerald green with gold
  emerald: { p: [158, 0.78], d: [162, 0.72], g: [92, 0.85], t: [155, 0.88], lift: 0.05, pl: -0.09 },
  // deep royal blue
  sapphire: { p: [264, 0.85], d: [266, 0.82], g: [244, 0.6], t: [262, 0.88], lift: 0.05, pl: -0.14 },
  // ruby red with gold
  ruby: { p: [16, 0.95], d: [14, 0.9], g: [84, 0.9], t: [12, 0.88], lift: 0.04, pl: -0.07 },
  // sea teal with a lilac shimmer
  opal: { p: [198, 0.55], d: [214, 0.58], g: [300, 0.32], t: [196, 0.77], lift: 0.06, pl: -0.11 },
  // clear sky-blue diamond
  diamond: { p: [226, 0.7], d: [236, 0.72], g: [214, 0.5], t: [222, 0.8], lift: 0.06, pl: -0.11 },
  // aqua and ice
  double_diamond: { p: [204, 0.52], d: [222, 0.52], g: [240, 0.36], t: [208, 0.67], lift: 0.07, pl: -0.11 },
  // vivid azure
  blue_diamond: { p: [252, 0.95], d: [258, 0.88], g: [228, 0.6], t: [250, 0.96], lift: 0.05, pl: -0.13 },
  // graphite and silver
  black_diamond: { p: [262, 0.14], d: [262, 0.08], g: [252, 0.1], t: [262, 0.16], lift: 0, pl: -0.12 },
  // royal purple with gold
  crown: { p: [302, 0.75], d: [306, 0.8], g: [88, 1], t: [302, 0.93], lift: 0.05, pl: -0.11 },
  // violet with ice
  crown_diamond: { p: [288, 0.75], d: [286, 0.8], g: [236, 0.48], t: [288, 0.93], lift: 0.05, pl: -0.12 },
  // burgundy with antique gold
  royal_ambassador: { p: [20, 0.78], d: [22, 0.9], g: [84, 0.9], t: [32, 0.88], lift: 0.02, pl: -0.09 },
  // black and gold
  crown_ambassador: { p: [84, 0.72], d: [78, 0.45], g: [90, 1], t: [88, 1.12], lift: -0.04, pl: -0.06 },
};

/* OKLCH to sRGB (as "r g b"), pulling the chroma in until the colour fits the screen's range. */
function toRgb(l: number, c: number, h: number): string {
  const rad = (h * Math.PI) / 180;
  const make = (chroma: number) => {
    const a = chroma * Math.cos(rad);
    const b = chroma * Math.sin(rad);
    const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const lin = [
      4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
      -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
      -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
    ];
    return lin.map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
  };
  let lo = 0;
  let hi = c;
  let rgb = make(c);
  if (rgb.some((v) => v < -0.001 || v > 1.001)) {
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      const test = make(mid);
      if (test.some((v) => v < -0.001 || v > 1.001)) hi = mid;
      else lo = mid;
    }
    rgb = make(lo);
  }
  return rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)).join(" ");
}

/** Every colour the profile uses, with its family and its OKLCH lightness, chroma and hue (made from the profile's old colours). */
const PROFILE_PALETTE = palette as Record<string, { f: Family | null; l: number; c: number; h: number }>;

const looks = new Map<string, Record<string, string>>();

/**
 * The CSS variables that colour the profile for a rank: one per profile colour (--pf-f47700 …), set on the profile's frame.
 * Nothing for no rank (or the earlier ladder's Arc): every colour then falls back to the saffron look.
 */
export function rankLook(metal: Metal | null, tier?: string | null): Record<string, string> | undefined {
  const grade = (tier && RANK_GRADES[tier as RankTier]) || null;
  if (!metal || !grade) return undefined;
  return paletteLook(tier!, grade);
}

/** The profile's colours turned to one grade (a rank's, or a role's: see roleProfileLook), kept once made. */
export function paletteLook(key: string, grade: Grade): Record<string, string> {
  const cached = looks.get(key);
  if (cached) return cached;
  const vars: Record<string, string> = {};
  for (const [hex, colour] of Object.entries(PROFILE_PALETTE)) {
    if (!colour.f) continue;
    const [hue, strength] = grade[colour.f];
    const l =
      colour.f === "d" && colour.l < 0.6
        ? Math.min(0.62, Math.max(0.12, colour.l + grade.lift))
        : colour.f === "p" && colour.l < 0.85
          ? Math.max(0.3, colour.l + grade.pl)
          : colour.l;
    vars[`--pf-${hex}`] = toRgb(l, colour.c * strength, hue);
  }
  looks.set(key, vars);
  return vars;
}

/** The rank's name: "Gold", in Hindi "गोल्ड" when the name is the standard one (an earlier ladder's "Silver 2" becomes "सिल्वर 2"). */
export const rankName = (rank: Pick<Rank, "name" | "tier" | "division">, hindi = false) => {
  const metal = metalOf(rank.tier);
  return hindi && metal && rank.name === `${metal.label} ${rank.division ?? ""}`.trim() ? `${metal.hindi} ${rank.division ?? ""}`.trim() : rank.name;
};

/** The few words about a rank ("The first star"), or "" for none. */
export const rankTagline = (rank: Pick<Rank, "tier"> | null | undefined, hindi = false) => {
  const metal = metalOf(rank?.tier);
  return metal ? (hindi ? metal.taglineHi : metal.tagline) : "";
};

export const rankApi = {
  mine: () => request<MyRank>("/me/referrals/rank", { method: "GET", auth: true }),
  seen: () => request<{ ok: true }>("/me/referrals/rank/seen", { method: "POST", auth: true }),
};

/* One copy of "my rank" for the whole page: the header photo, the referrals section and the celebration all read it. */
let mine: MyRank | null = null;
let loading: Promise<MyRank | null> | null = null;
let failed = false;
const listeners = new Set<(r: MyRank | null) => void>();

/** Asks again (for a new rank), unless the server said ranks are not for this account. */
export function refreshMyRank(): Promise<MyRank | null> {
  if (failed) return Promise.resolve(null);
  loading ??= rankApi
    .mine()
    .then((r) => {
      mine = r;
      listeners.forEach((l) => l(r));
      return r;
    })
    .catch(() => {
      // a volunteer-only account, a server without ranks yet, or signed out: quietly no rank
      failed = true;
      return null;
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

/** Forget it (after signing out). */
export function forgetMyRank() {
  mine = null;
  failed = false;
  listeners.forEach((l) => l(null));
}

/** My rank, loaded once and shared. `enabled` false (signed out) gives null. */
export function useMyRank(enabled = true): MyRank | null {
  const [value, setValue] = useState<MyRank | null>(enabled ? mine : null);
  useEffect(() => {
    if (!enabled) return;
    listeners.add(setValue);
    if (mine) setValue(mine);
    else void refreshMyRank();
    return () => {
      listeners.delete(setValue);
    };
  }, [enabled]);
  return enabled ? value : null;
}

/** Marks the news as seen, here and on the server. */
export async function markRankSeen() {
  if (mine?.news) {
    mine = { ...mine, news: null };
    listeners.forEach((l) => l(mine));
  }
  await rankApi.seen().catch(() => undefined);
}
