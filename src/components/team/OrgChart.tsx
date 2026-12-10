"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, MapPin, Users } from "lucide-react";
import { asWritten, useHindi } from "@/lib/hindi";
import { teamPlaceName, teamPlaceType } from "@/lib/teamHindi";
import { overviewApi } from "@/lib/api";
import { useAuth } from "@/components/auth/AuthProvider";
import { useHorizontalTreePan } from "@/components/ui/useHorizontalTreePan";
import AvatarStack, { type StackItem } from "@/components/ui/AvatarStack";
import { teamsApi, usePlaceCounts, usePlaces, type TeamBody, type TeamMemberCard, type useTeamDirectory } from "@/lib/teams";
import { cn } from "@/lib/utils";

type Directory = ReturnType<typeof useTeamDirectory>;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/** A small round photo (or initials), as in a family tree. */
export function Face({ member, size = 28, className = "" }: { member: Pick<TeamMemberCard, "name" | "photoUrl">; size?: number; className?: string }) {
  return (
    <span
      title={member.name}
      className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#f9e29c] to-[#d48a12] font-bold text-[#5a1d0f] ring-2 ring-white", className)}
      style={{ width: size, height: size, fontSize: Math.max(9, size * 0.36) }}
    >
      {member.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={member.photoUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        initials(member.name)
      )}
    </span>
  );
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "");

/**
 * The place a signed-in person belongs to, from the city and state in their profile ("Jaipur, Rajasthan"): the national
 * team's state body, and the district body in it when one matches. Empty for a visitor or when nothing matches.
 */
export function useMyPlace(dir: Directory): string[] {
  const { user } = useAuth();
  // the server places the person from their state, city and address (down to the district or town)
  const [fromServer, setFromServer] = useState<string[] | null>(null);
  const [location, setLocation] = useState<string | null>(null);
  useEffect(() => {
    setFromServer(null);
    setLocation(null);
    if (!user) return;
    let cancelled = false;
    teamsApi
      .myPlace()
      .then((r) => !cancelled && setFromServer(r.path))
      .catch(() =>
        // an older server: match the "City, State" here instead
        overviewApi
          .get()
          .then((o) => !cancelled && setLocation(o.location ?? null))
          .catch(() => undefined),
      );
    return () => {
      cancelled = true;
    };
  }, [user]);

  return useMemo(() => {
    if (fromServer) return fromServer.filter((id) => dir.get(id));
    const national = dir.data?.teams.find((t) => t.key === "national")?.rootId;
    if (!location || !national) return [];
    const parts = location.split(",").map((p) => norm(p)).filter(Boolean);
    if (!parts.length) return [];
    const stateName = parts[parts.length - 1];
    const cityName = parts.length > 1 ? parts[0] : null;
    // states may sit under a grouping (States, Union Territories): look two levels down
    const below = (id: string) => dir.children(id).flatMap((c) => [c, ...dir.children(c.id)]);
    const state = below(national).find((b) => norm(b.name) === stateName);
    if (!state) return [];
    const district = cityName ? below(state.id).find((b) => norm(b.name) === cityName || norm(b.name).includes(cityName) || cityName.includes(norm(b.name))) : undefined;
    return dir.path((district ?? state).id).map((b) => b.id);
  }, [dir, location, fromServer]);
}

/**
 * How many members a place has. In the National Team: everyone whose profile puts them there or anywhere below it (its
 * districts, towns, ...). Elsewhere, or before the server can say: the members appointed to it and below it.
 */
export function useMemberCount(dir: Directory) {
  const places = usePlaceCounts();
  return (body: TeamBody) => (places && body.team === "national" ? (places[body.id] ?? 0) : dir.total(body.id));
}

export const membersLabel = (n: number, hindi = false) => {
  if (hindi) return `${n.toLocaleString("hi-IN")} सदस्य`;
  return n === 1 ? "1 member" : `${n.toLocaleString("en-IN")} members`;
};

/**
 * The faces to show for a place: those appointed to its team first, then the people who live there (with a photo first, as
 * the server sends them), each person once.
 */
function facesFor(team: TeamMemberCard[], living: { id: string; name: string; photoUrl: string | null; movedTo?: string | null }[] = []): StackItem[] {
  const seen = new Set<string>();
  const out: StackItem[] = [];
  for (const m of team) if (!seen.has(m.userId)) seen.add(m.userId), out.push({ id: m.userId, name: m.name, src: m.photoUrl });
  for (const p of living) if (!seen.has(p.id)) seen.add(p.id), out.push({ id: p.id, name: p.name, src: p.photoUrl, movedTo: p.movedTo });
  return out;
}

/** Everyone who lives in a place, as faces, for opening its stack. */
const loadFaces = (bodyId: string) => () => teamsApi.people(bodyId).then((rows) => rows.map((p) => ({ id: p.id, name: p.name, src: p.photoUrl, movedTo: p.movedTo })));

/**
 * One place in the chart: its name, kind, the faces of those there as a stack, and how many they are. The whole card opens the
 * place (a link stretched over it); the stack sits above that link, so its "+" and "−" can be tapped on their own.
 */
function PlaceNode({ body, total, faces, mine, here, hindi }: { body: TeamBody; total: number; faces: StackItem[]; mine: boolean; here: boolean; hindi: boolean }) {
  const name = teamPlaceName(body.name, hindi);
  return (
    <div
      className={cn(
        "group relative z-10 flex w-[176px] flex-col items-center gap-2 rounded-2xl border bg-white px-3 pb-3.5 pt-4 text-center shadow-[0_8px_20px_rgba(107,31,31,0.07)] transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-[0_14px_28px_rgba(107,31,31,0.12)] focus-within:z-30 hover:z-20",
        mine ? "border-[#1e7b3a] ring-2 ring-[#1e7b3a]/25" : "border-[rgba(212,175,55,0.45)]",
      )}
    >
      <Link href={`/team/b/${body.id}`} aria-label={name} className="absolute inset-0 z-0 rounded-2xl" />
      {mine && <span {...asWritten(hindi, "pointer-events-none absolute -top-2.5 rounded-full bg-[#1e7b3a] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white")}>{here ? (hindi ? "आप यहाँ हैं" : "You are here") : (hindi ? "आपकी जगह" : "Your place")}</span>}
      <span className="pointer-events-none flex h-9 w-9 items-center justify-center rounded-full bg-[#fff1dc] text-[#c2570c]">
        <MapPin className="h-4 w-4" aria-hidden />
      </span>
      <span {...asWritten(hindi, "pointer-events-none w-full [overflow-wrap:anywhere] font-serif text-[15px] font-bold leading-normal text-[#3e1815] group-hover:text-primary")}>
        {name}
      </span>
      <span {...asWritten(hindi, "pointer-events-none text-[11px] font-semibold uppercase leading-normal text-[#9a7a52]")}>{teamPlaceType(body.type, hindi)}</span>
      {/* the people there: their faces, then how many */}
      <span className="pointer-events-none mt-0.5 flex w-full flex-col items-center gap-1.5 border-t border-[#f1e4cf] pt-2.5">
        {faces.length > 0 && (
          <AvatarStack
            items={faces}
            total={Math.max(total, faces.length)}
            max={4}
            size={30}
            loadMore={loadFaces(body.id)}
            openMax={15}
            className="pointer-events-auto relative z-10 [--stack-panel:168px]"
          />
        )}
        <span className={cn("flex items-center gap-1 text-[11px] font-bold", total > 0 ? "text-[#6b4f4f]" : "text-[#b3a08a]")}>
          <Users className="h-3 w-3" aria-hidden />
          <span {...asWritten(hindi)}>{total > 0 ? membersLabel(total, hindi) : (hindi ? "अभी कोई सदस्य नहीं है" : "No members yet")}</span>
        </span>
      </span>
    </div>
  );
}

/**
 * The team as a tree, like a family tree: this place at the top with the people who lead it, and below it, joined by lines,
 * each place inside it with the faces of those who serve there. Opening a place makes it the top of the tree, so a visitor
 * can go from the nation to a state, a district and further, seeing who is where at each step. The visitor's own place (from
 * their profile) is marked.
 */
export default function OrgChart({ dir, body, myPlace, onOpenMember }: { dir: Directory; body: TeamBody; myPlace: string[]; onOpenMember: (m: TeamMemberCard) => void }) {
  const hindi = useHindi();
  const count = useMemberCount(dir);
  const living = usePlaces()?.faces ?? {};
  const [leaders, setLeaders] = useState<TeamMemberCard[] | null>(null);
  const [everyone, setEveryone] = useState<TeamMemberCard[]>([]);
  const [showAll, setShowAll] = useState(false);
  // how many places fit side by side: the rest go on further rows, joined to the top by one trunk
  const box = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(4);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setCols(Math.max(4, Math.floor((el.clientWidth - 32) / 192)));
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLeaders(null);
    setEveryone([]);
    setShowAll(false);
    teamsApi
      .members(body.id, { scope: "direct" })
      .then((rows) => !cancelled && setLeaders(rows))
      .catch(() => !cancelled && setLeaders([]));
    teamsApi
      .members(body.id)
      .then((rows) => !cancelled && setEveryone(rows))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [body.id]);

  const kids = dir.children(body.id);
  // the top card's faces: who holds a post here (tap for their profile, the post shows on hover), then the people who live here
  const leaderIds = new Set((leaders ?? []).map((m) => m.userId));
  const topFaces: StackItem[] = [
    ...(leaders ?? []).filter((m, i, all) => all.findIndex((x) => x.userId === m.userId) === i).map((m) => ({ id: m.userId, name: m.name, src: m.photoUrl, subtitle: m.designation, onOpen: () => onOpenMember(m) })),
    ...(living[body.id] ?? []).filter((p) => !leaderIds.has(p.id)).map((p) => ({ id: p.id, name: p.name, src: p.photoUrl, movedTo: p.movedTo })),
  ];
  // the faces under each place below, from the members already loaded
  const facesOf = useMemo(() => {
    const map = new Map<string, TeamMemberCard[]>();
    for (const m of everyone) {
      const under = dir.path(m.bodyId).find((b) => b.parentId === body.id);
      if (under) map.set(under.id, [...(map.get(under.id) ?? []), m]);
    }
    return map;
  }, [everyone, dir, body.id]);

  // the visitor's place first, then the places with the most people, then by name
  const ordered = [...kids].sort((a, b) => Number(myPlace.includes(b.id)) - Number(myPlace.includes(a.id)) || count(b) - count(a) || a.name.localeCompare(b.name));
  const LIMIT = 12;
  const shown = showAll ? ordered : ordered.slice(0, LIMIT);
  const name = teamPlaceName(body.name, hindi);
  const rows: TeamBody[][] = [];
  for (let i = 0; i < shown.length; i += cols) rows.push(shown.slice(i, i + cols));

  const { tree, canPan, panHandlers } = useHorizontalTreePan(box, body.id, rows[0]?.length ?? 0);

  return (
    <div className="min-w-0 rounded-3xl border border-[rgba(212,175,55,0.3)] bg-gradient-to-b from-white to-[#fffaf2]">
      <div
        ref={box}
        role="region"
        aria-label={hindi ? "टीम संरचना" : "Team hierarchy"}
        tabIndex={canPan ? 0 : undefined}
        className={cn("no-scrollbar overflow-x-auto overscroll-x-contain rounded-3xl", canPan && "cursor-grab active:cursor-grabbing")}
        {...panHandlers}
      >
        <div className="org-tree w-max min-w-full select-none px-4 py-8">
          <ul ref={tree}>
            <li>
              {/* the top of the tree: this place and those who lead it */}
              <div className={cn("relative flex max-w-[560px] flex-col items-center gap-3 rounded-3xl bg-gradient-to-br from-[#6b1f1f] to-[#a8410d] px-6 py-5 text-center text-white shadow-[0_18px_40px_rgba(107,31,31,0.25)]", myPlace.includes(body.id) && "ring-4 ring-[#1e7b3a]/40")}>
                {myPlace.includes(body.id) && <span {...asWritten(hindi, "absolute -top-2.5 rounded-full bg-[#1e7b3a] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white")}>{hindi ? "आपकी जगह" : "Your place"}</span>}
                <span {...asWritten(hindi, "w-full [overflow-wrap:anywhere] font-serif text-2xl font-bold leading-normal text-[#ffe9b0]")}>
                  {name}
                </span>
                <span {...asWritten(hindi, "text-xs font-semibold uppercase leading-normal text-white/70")}>
                  {teamPlaceType(body.type, hindi)} · {membersLabel(count(body), hindi)}
                </span>
                {/* everyone here as round faces, as on every place: those who hold a post here first (tap one for their profile) */}
                {leaders !== null &&
                  (topFaces.length > 0 ? (
                    <span className="flex items-center gap-2.5 rounded-full bg-black/15 py-1.5 pl-1.5 pr-4">
                      <AvatarStack items={topFaces} total={Math.max(count(body), topFaces.length)} max={6} size={36} tone="dark" loadMore={loadFaces(body.id)} openMax={30} className="[--stack-panel:420px]" />
                      <span {...asWritten(hindi, "text-[11px] font-semibold text-[#ffe9b0]")}>{membersLabel(Math.max(count(body), topFaces.length), hindi)}</span>
                    </span>
                  ) : (
                    <span {...asWritten(hindi, "text-xs text-white/60")}>{hindi ? "अभी कोई सदस्य नहीं है" : "No members yet"}</span>
                  ))}
              </div>

              {/* the places inside it */}
              {rows.map((row, i) => (
                <ul key={i} className={i < rows.length - 1 ? "org-trunk" : undefined}>
                  {row.map((k) => (
                    <li key={k.id}>
                      <PlaceNode body={k} total={count(k)} faces={facesFor(facesOf.get(k.id) ?? [], living[k.id])} mine={myPlace.includes(k.id)} here={myPlace[myPlace.length - 1] === k.id} hindi={hindi} />
                    </li>
                  ))}
                </ul>
              ))}
            </li>
          </ul>
        </div>
      </div>
      {ordered.length > LIMIT && (
        <div className="flex justify-center px-4 pb-6">
          <button type="button" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll} {...asWritten(hindi, "flex items-center gap-1.5 rounded-full border border-[#e0b94f] bg-white px-4 py-2 text-xs font-bold text-[#6b1f1f] hover:bg-[#fff4d6]")}>
            <ChevronDown className={cn("h-4 w-4 transition-transform", showAll && "rotate-180")} aria-hidden />
            {showAll ? (hindi ? "कम जगहें दिखाएँ" : "Show fewer places") : (hindi ? `सभी ${ordered.length} जगहें दिखाएँ` : `Show all ${ordered.length} places`)}
          </button>
        </div>
      )}
    </div>
  );
}
