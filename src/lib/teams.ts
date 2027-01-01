"use client";

/**
 * The team directory: Management, National and International teams, each a tree of bodies (departments, states, districts,
 * cities ...), with published members. Everything comes from the API; nothing about the teams is written into the site.
 */
import { useEffect, useMemo, useState } from "react";
import { API_BASE, authHeader } from "@/lib/api";

export type TeamKey = "management" | "national" | "international" | "patrons";

export interface TeamBody {
  id: string;
  team: TeamKey;
  parentId: string | null;
  name: string;
  type: string;
  description: string | null;
  members: number;
}

export interface MembershipPlan {
  id: string;
  name: string;
  fee: number;
  description: string | null;
  benefits: string[];
  eligibility: string | null;
}

export interface TeamDirectory {
  ready: boolean;
  teams: { key: TeamKey; name: string; rootId: string | null }[];
  bodies: TeamBody[];
  plans: MembershipPlan[];
  bodyTypes: string[];
}

export interface TeamMemberCard {
  id: string;
  userId: string;
  name: string;
  photoUrl: string | null;
  designation: string;
  bodyId: string;
  bodyName: string;
  bodyType: string;
  bio: string | null;
  tags: string[];
  since: string;
  /** Their card details (as a place's "Devotees in" list has them). Missing from an older server. */
  person?: {
    city: string | null;
    location: string | null;
    verified: boolean;
    /** only for a signed-in viewer */
    phone: string | null;
    kind: "Volunteer" | "Devotee";
    /** Their art and the like. Missing from an older server. */
    tags?: string[];
    joined: string;
    about: string | null;
    links: Partial<Record<string, string>>;
    referralCode: string | null;
    cardCode: string | null;
    rank: import("@/lib/ranks").Rank | null;
  } | null;
}

/** A face on a place's card: name and photo only. */
export interface PlaceFace {
  id: string;
  name: string;
  photoUrl: string | null;
  /** They live here but now serve in another place: "Executive Member · Goa / North Goa / Bardez". */
  movedTo?: string | null;
}

/** For every place: how many people live there (everyone below it included) and a few of their faces. */
export interface PlaceStats {
  counts: Record<string, number>;
  /** Older servers send no faces. */
  faces?: Record<string, PlaceFace[]>;
  total: number;
}

/** Someone who lives in a place, as anyone may see them: never an address, phone number or email. */
export interface PlacePerson {
  id: string;
  name: string;
  photoUrl: string | null;
  /** The town or city from their profile. */
  city: string | null;
  /** Where in the tree: "Uttarakhand / Uttarkashi". */
  place: string | null;
  placeId: string | null;
  /** They live here but now serve in another place: "Executive Member · Goa / North Goa / Bardez". */
  movedTo?: string | null;
  /** Registered as a volunteer. Missing from an older server. */
  isVolunteer?: boolean;
  /** Volunteer if they registered as one; everyone else is a Devotee (not shown as a badge). Missing from an older server. */
  kind?: "Volunteer" | "Devotee";
  /** Their art and the like: "Musician", "Volunteer". Missing from an older server. */
  tags?: string[];
  /** A verified profile: a small green tick after the name. */
  verified?: boolean;
  /** Their phone number, only for a signed-in viewer and only if they chose to show it. */
  phone?: string | null;
  /** When they joined. */
  since: string;
  bio: string | null;
  /** The links they put on their profile (older servers send none). */
  links?: Partial<Record<string, string>>;
  /** Their referral code: the QR code on their card opens the registration with it filled in. */
  referralCode?: string | null;
  /** Their shared digital card, when they share it. */
  cardCode?: string | null;
  /** Their referral rank, for the medal on their card. */
  rank?: import("@/lib/ranks").Rank | null;
}

export interface OpenDesignation {
  id: string;
  name: string;
  fee: number;
  requiresApproval: boolean;
  seatsLeft: number | null;
  responsibilities: string | null;
  benefits: string[];
  eligiblePlans: string[];
  requiredDocuments: string[];
  validityMonths: number | null;
}

export interface FeeQuote {
  lines: { key: string; label: string; amount: number; note?: string | null }[];
  total: number;
  paid: number;
  due: number;
}

/** Teams that are announced but not open yet: shown with a "Coming soon" tag, and cannot be pressed. Empty this to open them
 * (and the same list in the backend's upgrades.service.js). */
export const COMING_SOON: readonly string[] = ["management", "international"];

export const TEAM_INTRO: Record<TeamKey, { title: string; short?: string; text: string; icon: string }> = {
  patrons: { title: "Patrons & Advisory Board", short: "Patrons", text: "Our Chief Patron, Patrons and Advisory Board, who guide and support the Foundation.", icon: "👑" },
  management: { title: "Management Team", text: "Central leadership and the departments that run Shyam Jagat Foundation's spiritual, social and administrative work.", icon: "🪷" },
  national: { title: "National Team – India", text: "States, districts, cities and local bodies across India.", icon: "🇮🇳" },
  international: { title: "International Team", text: "Countries and their local bodies, wherever Baba's devotees are.", icon: "🌐" },
};

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

async function get<T>(path: string, auth = false): Promise<T> {
  const res = await fetch(`${API_BASE}/api/v1${path}`, { cache: "no-store", headers: auth ? authHeader() : {}, credentials: "include" });
  const payload = await res.json().catch(() => null);
  if (!res.ok) throw new Error(payload?.message ?? `Request failed (${res.status})`);
  return payload.data as T;
}

export const teamsApi = {
  directory: () => get<TeamDirectory>("/teams"),
  members: (bodyId: string, opts: { scope?: string; q?: string; offset?: number } = {}) => {
    const params = new URLSearchParams();
    if (opts.scope && opts.scope !== "all") params.set("scope", opts.scope);
    if (opts.q) params.set("q", opts.q);
    if (opts.offset) params.set("offset", String(opts.offset));
    return get<TeamMemberCard[]>(`/teams/bodies/${bodyId}/members${params.size ? `?${params}` : ""}`);
  },
  designations: (bodyId: string) => get<OpenDesignation[]>(`/teams/bodies/${bodyId}/designations`),
  /** How many people live in each place (from their profiles), everyone below it included. */
  places: () => get<PlaceStats>("/teams/places"),
  /** The people who live in a place and below it (from their profiles): short cards only. */
  people: (bodyId: string, opts: { q?: string; offset?: number } = {}) => {
    const params = new URLSearchParams();
    if (opts.q) params.set("q", opts.q);
    if (opts.offset) params.set("offset", String(opts.offset));
    return get<PlacePerson[]>(`/teams/bodies/${bodyId}/people${params.size ? `?${params}` : ""}`);
  },
  /** My own place in the National Team's tree, from my profile: the path of body ids from the country down. */
  myPlace: () => get<{ path: string[] }>("/teams/my-place", true),
};

/* the counts change slowly: asked once per visit */
let placesOnce: Promise<PlaceStats | null> | null = null;

/**
 * For every place, how many people live there (everyone below it included) and a few of their faces; null while loading, or
 * when this server cannot say (then the pages count the team's members instead).
 */
export function usePlaces() {
  const [stats, setStats] = useState<PlaceStats | null>(null);
  useEffect(() => {
    let cancelled = false;
    placesOnce ??= teamsApi.places().catch(() => {
      placesOnce = null;
      return null;
    });
    placesOnce.then((s) => !cancelled && setStats(s));
    return () => {
      cancelled = true;
    };
  }, []);
  return stats;
}

/** Just the counts ({ [bodyId]: n }), or null. */
export const usePlaceCounts = () => usePlaces()?.counts ?? null;

/** The directory, with ways to walk it: a body's path, its children, and how many members are in it and below it. */
export function useTeamDirectory() {
  const [data, setData] = useState<TeamDirectory | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    teamsApi
      .directory()
      .then((d) => !cancelled && setData(d))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const tools = useMemo(() => {
    const bodies = data?.bodies ?? [];
    const byId = new Map(bodies.map((b) => [b.id, b]));
    const kids = new Map<string, TeamBody[]>();
    for (const b of bodies) if (b.parentId) kids.set(b.parentId, [...(kids.get(b.parentId) ?? []), b]);
    const totals = new Map<string, number>();
    const total = (id: string): number => {
      if (totals.has(id)) return totals.get(id)!;
      const n = (byId.get(id)?.members ?? 0) + (kids.get(id) ?? []).reduce((s, c) => s + total(c.id), 0);
      totals.set(id, n);
      return n;
    };
    const path = (id: string | null | undefined) => {
      const out: TeamBody[] = [];
      let b = id ? byId.get(id) : undefined;
      while (b && out.length < 50) {
        out.unshift(b);
        b = b.parentId ? byId.get(b.parentId) : undefined;
      }
      return out;
    };
    return { get: (id: string) => byId.get(id), children: (id: string) => kids.get(id) ?? [], total, path };
  }, [data]);

  return { data, failed, retry: () => setAttempt((n) => n + 1), ...tools };
}
