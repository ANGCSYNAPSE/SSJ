"use client";

/**
 * Likes on the Artists page: how many each artist has (and how often their page was shared), and which this person liked. One store for the whole tab,
 * kept live by the server's stream, so every card and artist page shows the same number the moment anyone likes.
 */
import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { API_URL, request } from "@/lib/api";

type State = { counts: Record<string, number>; shares: Record<string, number>; mine: Set<string>; ready: boolean };

let state: State = { counts: {}, shares: {}, mine: new Set(), ready: false };
const subscribers = new Set<() => void>();
let stream: EventSource | null = null;
let users = 0;
let loadedFor: string | null | undefined;

/** This browser's own id, kept on it, so someone who is not signed in can like (once per artist). */
function visitor() {
  try {
    let id = localStorage.getItem("sj-visitor");
    if (!id || !/^[A-Za-z0-9-]{16,64}$/.test(id)) {
      id = crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem("sj-visitor", id);
    }
    return id;
  } catch {
    return undefined;
  }
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  subscribers.forEach((f) => f());
}

async function load(userId: string | null) {
  loadedFor = userId;
  try {
    const me = visitor();
    const { data } = await request<{ data: { counts: Record<string, number>; shares?: Record<string, number>; mine: string[] } }>(`/artist-likes${me ? `?visitor=${encodeURIComponent(me)}` : ""}`, { method: "GET", auth: Boolean(userId) });
    set({ counts: data.counts, shares: data.shares ?? {}, mine: new Set(data.mine), ready: true });
  } catch {
    set({ ready: true });
  }
}

function open() {
  if (stream || typeof EventSource === "undefined") return;
  stream = new EventSource(`${API_URL}/api/v1/artist-likes/stream`);
  stream.onmessage = (e) => {
    try {
      const { id, count } = JSON.parse(e.data) as { id: string; count: number };
      if (typeof id === "string" && typeof count === "number") set({ counts: { ...state.counts, [id]: count } });
    } catch {
      // not a count
    }
  };
}

function close() {
  stream?.close();
  stream = null;
}

const subscribe = (f: () => void) => {
  subscribers.add(f);
  return () => subscribers.delete(f);
};
const snapshot = () => state;

/** The likes of every artist, live; `toggle` likes or takes the like back, signed in or not. */
export function useArtistLikes() {
  const { user, loading } = useAuth();
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (loading) return;
    if (loadedFor !== userId) void load(userId);
  }, [loading, userId]);

  useEffect(() => {
    users += 1;
    open();
    return () => {
      users -= 1;
      if (users === 0) close();
    };
  }, []);

  async function toggle(id: string): Promise<string | null> {
    const liked = !state.mine.has(id);
    const before = { counts: state.counts, mine: state.mine };
    // shown at once; put back if the server says no
    const mine = new Set(state.mine);
    if (liked) mine.add(id);
    else mine.delete(id);
    set({ mine, counts: { ...state.counts, [id]: Math.max(0, (state.counts[id] ?? 0) + (liked ? 1 : -1)) } });
    try {
      const me = visitor();
      const { data } = await request<{ data: { id: string; count: number } }>(`/artist-likes/${id}`, { method: "PUT", body: { liked, ...(me ? { visitor: me } : {}) }, auth: Boolean(user) });
      set({ counts: { ...state.counts, [id]: data.count } });
      return null;
    } catch (error) {
      set(before);
      return error instanceof Error ? error.message : "Could not save your like. Please try again.";
    }
  }

  /** Counts a share of their page (the share button): "app" through the phone's share sheet, "link" when copied. */
  async function shared(id: string, how: "app" | "link") {
    try {
      const me = visitor();
      const { data } = await request<{ data: { id: string; shares: number } }>(`/artist-likes/${id}/share`, { method: "POST", body: { how, ...(me ? { visitor: me } : {}) }, auth: Boolean(user) });
      set({ shares: { ...state.shares, [id]: data.shares } });
    } catch {
      // a share that was not counted changes nothing for the visitor
    }
  }

  return { counts: current.counts, shares: current.shares, mine: current.mine, ready: current.ready, toggle, shared };
}
