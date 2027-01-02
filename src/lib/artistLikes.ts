"use client";

/**
 * Likes on the Artists page: how many each artist has, and which the signed-in person liked. One store for the whole tab,
 * kept live by the server's stream, so every card and artist page shows the same number the moment anyone likes.
 */
import { useEffect, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { API_URL, request } from "@/lib/api";

type State = { counts: Record<string, number>; mine: Set<string>; ready: boolean };

let state: State = { counts: {}, mine: new Set(), ready: false };
const subscribers = new Set<() => void>();
let stream: EventSource | null = null;
let users = 0;
let loadedFor: string | null | undefined;

function set(next: Partial<State>) {
  state = { ...state, ...next };
  subscribers.forEach((f) => f());
}

async function load(userId: string | null) {
  loadedFor = userId;
  try {
    const { data } = await request<{ data: { counts: Record<string, number>; mine: string[] } }>("/artist-likes", { method: "GET", auth: Boolean(userId) });
    set({ counts: data.counts, mine: new Set(data.mine), ready: true });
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

/** The likes of every artist, live; `toggle` likes or takes back (asking them to sign in first). */
export function useArtistLikes() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const path = usePathname();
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

  async function toggle(id: string) {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(path ?? "/artists")}`);
      return;
    }
    const liked = !state.mine.has(id);
    const before = { counts: state.counts, mine: state.mine };
    // shown at once; put back if the server says no
    const mine = new Set(state.mine);
    if (liked) mine.add(id);
    else mine.delete(id);
    set({ mine, counts: { ...state.counts, [id]: Math.max(0, (state.counts[id] ?? 0) + (liked ? 1 : -1)) } });
    try {
      const { data } = await request<{ data: { id: string; count: number } }>(`/artist-likes/${id}`, { method: "PUT", body: { liked }, auth: true });
      set({ counts: { ...state.counts, [id]: data.count } });
    } catch {
      set(before);
    }
  }

  return { counts: current.counts, mine: current.mine, ready: current.ready, toggle };
}
