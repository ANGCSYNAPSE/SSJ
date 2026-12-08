"use client";

import { useEffect, useState } from "react";
import { request } from "@/lib/api";

/** The seven metals, lowest first. Each has three steps: 3, then 2, then 1. */
export const RANK_TIERS = ["bronze", "silver", "gold", "platinum", "diamond", "crown", "arc"] as const;
export type RankTier = (typeof RANK_TIERS)[number];

/** A rank as anyone may see it: "Silver 2". */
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

/** How each metal looks: the medal's metal, its face, the ink of its number, its ribbon, and the colour a card takes on. */
export interface Metal {
  label: string;
  hindi: string;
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
  /** The rim's colours, when not hi → mid → lo (Arc's is many-coloured). */
  rim?: string[];
}

export const METALS: Record<RankTier, Metal> = {
  bronze: { label: "Bronze", hindi: "कांस्य", hi: "#f8d0a8", mid: "#c27a3e", lo: "#6e3a13", face: ["#e9a86c", "#94552a"], ink: "#5a2c0b", ribbon: ["#d8914b", "#9a5a26"], accent: "#b8692d", wash: "#fbeee2" },
  silver: { label: "Silver", hindi: "रजत", hi: "#ffffff", mid: "#c3c9d1", lo: "#6f7885", face: ["#f3f5f8", "#a7afba"], ink: "#4a525e", ribbon: ["#e3936f", "#b0603f"], accent: "#8d96a3", wash: "#f1f3f6" },
  gold: { label: "Gold", hindi: "स्वर्ण", hi: "#fff3c0", mid: "#e2ad2f", lo: "#8a5a08", face: ["#ffd96e", "#c48b19"], ink: "#704304", ribbon: ["#f2c75c", "#b8851a"], accent: "#d49a17", wash: "#fff6dc" },
  platinum: { label: "Platinum", hindi: "प्लैटिनम", hi: "#ffffff", mid: "#b8cde1", lo: "#4f6b88", face: ["#eef4fa", "#98b0c8"], ink: "#2f4a66", ribbon: ["#7ea6cc", "#46698f"], accent: "#5f84aa", wash: "#edf3f9" },
  diamond: { label: "Diamond", hindi: "हीरक", hi: "#f2feff", mid: "#68d3f1", lo: "#156b94", face: ["#d4f6ff", "#43b7df"], ink: "#0b4a6a", ribbon: ["#43b9e2", "#167dab"], accent: "#1f9bcf", wash: "#e6f8fd" },
  crown: { label: "Crown", hindi: "मुकुट", hi: "#f4e6ff", mid: "#a265e2", lo: "#45166f", face: ["#d7b4ff", "#7a39c0"], ink: "#fff0b3", ribbon: ["#f2c75c", "#b8851a"], accent: "#8445c8", wash: "#f4ecfd" },
  arc: { label: "Arc", hindi: "आर्क", hi: "#ffe6b5", mid: "#f2711d", lo: "#7a1c0d", face: ["#ffb760", "#c13f0b"], ink: "#fff5da", ribbon: ["#9b2222", "#5e1010"], accent: "#d9480f", wash: "#fff0e4", rim: ["#fff1b0", "#f7a21b", "#e8461b", "#b3155a", "#6a1b9a", "#f7a21b"] },
};

export const metalOf = (tier: string | null | undefined): Metal | null => (tier && tier in METALS ? METALS[tier as RankTier] : null);

/** "Silver 2", in Hindi "रजत 2" when the name is the standard one. */
export const rankName = (rank: Pick<Rank, "name" | "tier" | "division">, hindi = false) => {
  const metal = metalOf(rank.tier);
  return hindi && metal && rank.name === `${metal.label} ${rank.division ?? ""}`.trim() ? `${metal.hindi} ${rank.division ?? ""}`.trim() : rank.name;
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
