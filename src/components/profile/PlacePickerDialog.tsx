"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowLeft, Check, ChevronRight, Crown, Loader2, MapPin, Plus, Search, Users, X } from "lucide-react";
import { Avatar } from "@/components/team/MemberCard";
import type { MemberLevel } from "@/lib/api";
import { useDistrictPlaces, type DistrictPlaces } from "@/lib/placeData";
import { ALL_DISTRICTS, GROUPS, INDIA, KIND_LABEL, LEVEL_OF, childrenOf, villagesOf, type Place, type PlaceKind } from "@/lib/places";
import { TEAM_INTRO, teamsApi, useTeamDirectory, type TeamBody, type TeamKey, type TeamMemberCard } from "@/lib/teams";
import { cn } from "@/lib/utils";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const key = (p: Place) => p.path.join("/");

/**
 * "Where will you serve?": first the three teams as cards; the National team then opens India. One side lists the places
 * inside the place you are in (States and Union Territories on their own tabs, then districts, then tehsils and their
 * villages or towns, sectors, colonies or societies), the other side shows the members already registered there. Opening a place moves into it; the
 * path at the top takes you back. Any place can be chosen as your level, and a missing one can be added by name.
 */
export default function PlacePickerDialog({
  levels,
  onPick,
  onClose,
}: {
  levels: MemberLevel[];
  onPick: (level: MemberLevel, place: Place) => void;
  onClose: () => void;
}) {
  const dir = useTeamDirectory();
  const [team, setTeam] = useState<TeamKey | null>(null);
  const [at, setAt] = useState<Place>(INDIA);
  const [group, setGroup] = useState<Record<string, PlaceKind>>({});
  const [find, setFind] = useState("");
  const [custom, setCustom] = useState<Record<string, Place[]>>({});
  const [adding, setAdding] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  // a district's tehsils and villages, fetched when you are in it or below it
  const inDistrict = at.path.length >= 3 && !!ALL_DISTRICTS.find((d) => d.path[1] === at.path[1] && d.path[2] === at.path[2]);
  const places = useDistrictPlaces(inDistrict ? at.path[1] : null, inDistrict ? at.path[2] : null);
  const groups = GROUPS[at.kind] ?? [];
  const showing = group[key(at)] ?? groups[0]?.kind;
  const kids = useMemo(() => [...childrenOf(at, places), ...(custom[key(at)] ?? [])], [at, custom, places]);
  const q = find.trim().toLowerCase();
  const list = useMemo(() => {
    const inGroup = kids.filter((k) => k.kind === showing);
    if (!q) return inGroup;
    const here = kids.filter((k) => k.name.toLowerCase().includes(q));
    // from India, a district can be found straight away
    // from India a district, and from a district a village, can be found straight away
    const deeper =
      at.kind === "country"
        ? ALL_DISTRICTS.filter((d) => d.name.toLowerCase().includes(q))
        : at.kind === "district"
          ? villagesOf(at, places).filter((v) => v.name.toLowerCase().includes(q))
          : [];
    return [...here, ...deeper].slice(0, 80);
  }, [kids, showing, q, at, places]);

  function go(p: Place) {
    setAt(p);
    setFind("");
    setAdding("");
  }

  function add() {
    const name = adding.trim().replace(/\s+/g, " ").slice(0, 60);
    if (name.length < 2 || !showing) return;
    const existing = kids.find((k) => k.name.toLowerCase() === name.toLowerCase());
    if (existing) return go(existing);
    const p: Place = { path: [...at.path, name], name, kind: showing, custom: true };
    setCustom((c) => ({ ...c, [key(at)]: [...(c[key(at)] ?? []), p] }));
    go(p);
  }

  const levelKey = LEVEL_OF[at.kind];
  const level = levelKey ? levels.find((l) => l.key === levelKey && l.enabled !== false) : undefined;
  const body = useMemo(() => bodyFor(at, dir.data?.bodies ?? []), [at, dir.data]);

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Choose where you will serve"
        onClick={(e) => e.stopPropagation()}
        className={cn("gs-rise flex max-h-[94vh] w-full max-w-[980px] flex-col overflow-hidden rounded-t-3xl bg-[#fffdf9] shadow-2xl sm:rounded-3xl", team === "national" && "md:h-[min(720px,92vh)]")}
      >
        <header className="flex items-start gap-3 border-b border-[#f0e2cc] bg-gradient-to-r from-[#fff3e0] to-[#fffaf3] px-5 py-4 sm:px-6">
          {team && (
            <button type="button" onClick={() => (at.kind === "country" ? setTeam(null) : go(pathTo(at.path.slice(0, -1), custom, places)))} aria-label="Back" className="mt-0.5 rounded-full p-1.5 text-[#6b4f4f] hover:bg-white">
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-xl font-bold text-maroon sm:text-2xl">{team ? "Where will you serve?" : "Choose your team"}</h2>
            {team === "national" ? (
              <nav aria-label="Place" className="mt-1.5 flex flex-wrap items-center gap-1 text-[12.5px]">
                {at.path.map((name, i) => {
                  const last = i === at.path.length - 1;
                  return (
                    <span key={i} className="flex items-center gap-1">
                      {i > 0 && <ChevronRight className="h-3 w-3 text-[#c4a37a]" aria-hidden />}
                      <button
                        type="button"
                        disabled={last}
                        onClick={() => go(pathTo(at.path.slice(0, i + 1), custom, places))}
                        className={cn("rounded-full px-2.5 py-0.5 font-semibold", last ? "bg-maroon text-white" : "bg-white text-[#6b4f4f] ring-1 ring-[#ecd9bd] hover:text-primary")}
                      >
                        {name}
                      </button>
                    </span>
                  );
                })}
              </nav>
            ) : (
              <p className="text-sm text-[#6b6b6b]">{"Pick the team you want to serve in. For the National team you then choose your state, district and place."}</p>
            )}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-[#8a8580] hover:bg-white hover:text-[#3e1815]">
            <X className="h-5 w-5" />
          </button>
        </header>

        {!team && (
          <div className="grid gap-4 overflow-y-auto p-5 sm:grid-cols-3 sm:p-6">
            {(["management", "national", "international"] as TeamKey[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTeam(t)}
                className={cn(
                  "group flex flex-col items-start gap-2 rounded-2xl border-2 p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-lg",
                  t === "national" ? "border-[#e87722] bg-gradient-to-br from-[#fff3e0] to-[#ffe7c2]" : "border-[#eadfd2] bg-white",
                )}
              >
                <span className="text-3xl" aria-hidden>
                  {TEAM_INTRO[t].icon}
                </span>
                <span className="font-serif text-lg font-bold leading-tight text-[#3e1815]">{TEAM_INTRO[t].title}</span>
                <span className="text-[13px] leading-snug text-[#6b6b6b]">{TEAM_INTRO[t].text}</span>
                {t === "national" && <span className="rounded-full bg-[#e87722] px-2.5 py-0.5 text-[11px] font-bold text-white">{"Member levels: National to Village"}</span>}
                <span className="mt-auto flex items-center gap-1 pt-2 text-sm font-bold text-primary">
                  {"Choose"} <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </button>
            ))}
          </div>
        )}

        {team && team !== "national" && (
          <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <span className="text-4xl" aria-hidden>
              {TEAM_INTRO[team].icon}
            </span>
            <h3 className="font-serif text-2xl font-bold text-[#3e1815]">{TEAM_INTRO[team].title}</h3>
            <p className="max-w-[520px] text-sm text-[#595656]">
              {team === "management"
                ? "The Management team serves through its departments. Choose a department and a designation, and the team approves it."
                : "The International team serves Baba's devotees outside India. Choose your country and a designation, and the team approves it."}
            </p>
            <Link href={`/team/join?team=${team}`} className="rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-6 py-2.5 text-sm font-bold text-white shadow-md">
              {team === "management" ? "Choose a department" : "Choose a country"}
            </Link>
          </div>
        )}

        {team === "national" && (
          <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:overflow-hidden">
            {/* choosing the place inside this one */}
            <section className="flex min-h-0 flex-col gap-3 border-[#f0e2cc] p-4 sm:p-5 md:overflow-hidden md:border-r">
              {groups.length > 0 ? (
                <>
                  <p className="text-[13px] font-bold text-[#3e1815]">
                    {`Places in ${at.name}`}
                    <span className="ml-1 font-normal text-[#8a8580]">{`· ${kids.length}`}</span>
                  </p>
                  {groups.length > 1 && (
                    <div role="tablist" aria-label={`Places in ${at.name}`} className="flex gap-1 rounded-xl bg-[#f6ecdd] p-1">
                      {groups.map((g) => {
                        const n = kids.filter((k) => k.kind === g.kind).length;
                        const on = showing === g.kind && !q;
                        return (
                          <button
                            key={g.kind}
                            type="button"
                            role="tab"
                            aria-selected={on}
                            onClick={() => {
                              setGroup((s) => ({ ...s, [key(at)]: g.kind }));
                              setFind("");
                            }}
                            className={cn("flex-1 rounded-lg px-2 py-1.5 text-[12.5px] font-bold transition-colors", on ? "bg-white text-primary shadow-sm" : "text-[#8a6a4a] hover:text-[#3e1815]")}
                          >
                            {g.label} <span className="font-semibold opacity-70">({n})</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <label className="flex items-center gap-2 rounded-xl border border-[#e8d7bf] bg-white px-3.5 py-2">
                    <Search className="h-4 w-4 text-[#9a7a52]" aria-hidden />
                    <input
                      value={find}
                      onChange={(e) => setFind(e.target.value)}
                      placeholder={at.kind === "country" ? "Find your state or district" : groups.find((g) => g.kind === showing)?.hint}
                      className="w-full bg-transparent text-sm focus:outline-none"
                    />
                  </label>
                  <ul className="-mx-1 flex min-h-[180px] flex-col gap-1 overflow-y-auto px-1 md:min-h-0 md:flex-1">
                    {list.map((p) => (
                      <li key={key(p)}>
                        <button
                          type="button"
                          onClick={() => go(p)}
                          className="group flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left transition hover:border-[#f0d9b8] hover:bg-white"
                        >
                          <MapPin className="h-4 w-4 shrink-0 text-[#d48a12]" aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span translate="no" className="notranslate block text-[14px] font-semibold leading-snug text-[#3e1815]">
                              {p.name}
                            </span>
                            {(q && p.path.length > at.path.length + 1) || p.sample || p.custom ? (
                              <span className="block text-[11px] text-[#8a8580]">
                                {q && p.path.length > at.path.length + 1 ? `${KIND_LABEL[p.kind]} in ${p.path[p.path.length - 2]}` : p.custom ? "Added by you" : "Sample name"}
                              </span>
                            ) : null}
                          </span>
                          <span className="shrink-0 text-[11px] text-[#9a7a52]">{KIND_LABEL[p.kind]}</span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-[#c4a37a] transition-transform group-hover:translate-x-0.5" aria-hidden />
                        </button>
                      </li>
                    ))}
                    {list.length === 0 &&
                      (inDistrict && places === undefined && (showing === "tehsil" || showing === "village") ? (
                        <li className="flex items-center justify-center gap-2 px-3 py-6 text-sm text-[#8a8580]">
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {"Loading tehsils and villages…"}
                        </li>
                      ) : (
                        <li className="px-3 py-6 text-center text-sm text-[#8a8580]">
                          {q ? "Nothing by that name. Add it below." : showing === "tehsil" ? "This district is all towns and cities: no villages are listed. Add yours below if needed." : "None listed yet. Add yours below."}
                        </li>
                      ))}
                  </ul>
                  {at.kind !== "country" && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        add();
                      }}
                      className="flex items-center gap-2 rounded-xl border border-dashed border-[#d4af37]/70 bg-white p-1.5 pl-3"
                    >
                      <Plus className="h-4 w-4 shrink-0 text-[#d48a12]" aria-hidden />
                      <input
                        value={adding}
                        onChange={(e) => setAdding(e.target.value)}
                        placeholder={`Not listed? Type your ${KIND_LABEL[showing ?? "town"].toLowerCase()}`}
                        className="min-w-0 flex-1 bg-transparent text-sm focus:outline-none"
                      />
                      <button type="submit" disabled={adding.trim().length < 2} className="rounded-lg bg-[#3e1815] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40">
                        {"Add"}
                      </button>
                    </form>
                  )}
                </>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl bg-[#fff8ec] px-6 py-10 text-center">
                  <MapPin className="h-7 w-7 text-[#d48a12]" aria-hidden />
                  <p className="font-serif text-lg font-bold text-[#3e1815]">{at.name}</p>
                  <p className="text-sm text-[#6b6b6b]">{`This is a ${KIND_LABEL[at.kind].toLowerCase()}, the smallest place. Choose it below to serve here.`}</p>
                </div>
              )}
            </section>

            {/* who is already here, and choosing this place */}
            <section className="flex min-h-0 flex-col gap-3 bg-white p-4 sm:p-5 md:overflow-hidden">
              <p className="flex items-center gap-2 text-[13px] font-bold text-[#3e1815]">
                <Users className="h-4 w-4 text-primary" aria-hidden />
                {`Members in ${at.name}`}
              </p>
              <Members body={body} loading={!dir.data && !dir.failed} place={at} />
              <div className="mt-auto rounded-2xl bg-gradient-to-br from-[#7a1414] to-[#4a0b0b] p-4 text-white shadow-lg">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#f6d48a]">{`${KIND_LABEL[at.kind]} · ${at.name}`}</p>
                {level ? (
                  <>
                    <div className="mt-1 flex items-end justify-between gap-3">
                      <span className="flex items-center gap-2 font-serif text-lg font-bold">
                        <Crown className="h-5 w-5 text-[#f6d48a]" aria-hidden /> {level.name}
                      </span>
                      <span className="text-right">
                        <span className="block font-serif text-xl font-bold text-[#f6d48a]">{inr(level.amount ?? level.price)}</span>
                        {(level.amount ?? level.price) < level.price && <span className="text-[11px] text-white/60 line-through">{inr(level.price)}</span>}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={level.available === false}
                      onClick={() => onPick(level, at)}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] py-2.5 text-sm font-bold text-white shadow-md transition hover:brightness-105 disabled:cursor-not-allowed disabled:from-white/20 disabled:to-white/20"
                    >
                      <Check className="h-4 w-4" aria-hidden />
                      {level.available === false ? "You already hold this level or a bigger one" : `Serve ${at.kind === "country" ? "all of India" : at.name} as ${level.name}`}
                    </button>
                  </>
                ) : (
                  <p className="mt-1 text-sm text-white/80">
                    {at.kind === "tehsil"
                      ? "A tehsil is chosen through its villages: open a village to serve it as a Village Member, or go back to serve the whole district."
                      : "This level is not open just now. Choose a place inside it, or another place."}
                  </p>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** The members already registered in a place (and in the places under it). */
function Members({ body, loading, place }: { body: TeamBody | null; loading: boolean; place: Place }) {
  const [rows, setRows] = useState<TeamMemberCard[] | null>(null);
  useEffect(() => {
    if (!body) return setRows([]);
    let cancelled = false;
    setRows(null);
    teamsApi
      .members(body.id, { scope: "all" })
      .then((r) => !cancelled && setRows(r))
      .catch(() => !cancelled && setRows([]));
    return () => {
      cancelled = true;
    };
  }, [body]);

  if (loading || rows === null) {
    return (
      <p className="flex items-center gap-2 py-6 text-sm text-[#8c8c8c]">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {"Loading…"}
      </p>
    );
  }
  if (rows.length === 0) {
    return (
      <div className="flex min-h-[120px] flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-[#e8d7bf] px-4 py-6 text-center">
        <Users className="h-6 w-6 text-[#d8c3a5]" aria-hidden />
        <p className="text-sm font-semibold text-[#6b4f4f]">{`No members registered in ${place.name} yet`}</p>
        <p className="text-xs text-[#8a8580]">{"Be the first to serve here."}</p>
      </div>
    );
  }
  return (
    <ul className="flex max-h-[260px] flex-col gap-2 overflow-y-auto md:max-h-none md:min-h-0 md:flex-1">
      {rows.map((m) => (
        <li key={m.id} className="flex items-center gap-3 rounded-xl border border-[#f3e6d3] bg-[#fffdf9] px-3 py-2">
          <Avatar name={m.name} photoUrl={m.photoUrl} size={38} />
          <span className="min-w-0 flex-1">
            <span translate="no" className="notranslate block truncate text-sm font-bold text-[#3e1815]">
              {m.name}
            </span>
            <span className="block truncate text-[11.5px] text-[#8a6a4a]">
              {m.designation}
              {m.bodyName !== place.name ? ` · ${m.bodyName}` : ""}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The National team's body for a place, found by its names (India → state → district ...), if the team has one. */
function bodyFor(p: Place, bodies: TeamBody[]): TeamBody | null {
  let at = bodies.find((b) => b.team === "national" && !b.parentId) ?? null;
  for (const name of p.path.slice(1)) {
    if (!at) return null;
    const parentId: string = at.id;
    at = bodies.find((b) => b.parentId === parentId && b.name.toLowerCase() === name.toLowerCase()) ?? null;
  }
  return at;
}

function pathTo(path: string[], custom: Record<string, Place[]>, places?: DistrictPlaces | null): Place {
  let at = INDIA;
  for (const name of path.slice(1)) {
    const next = [...childrenOf(at, places), ...(custom[key(at)] ?? [])].find((c) => c.name === name) ?? ALL_DISTRICTS.find((d) => key(d) === [...at.path, name].join("/"));
    if (!next) break;
    at = next;
  }
  return at;
}

