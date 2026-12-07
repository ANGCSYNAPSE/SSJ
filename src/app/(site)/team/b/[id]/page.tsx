"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Loader2, MapPin, Search, UserPlus } from "lucide-react";
import MemberCard, { MemberProfile } from "@/components/team/MemberCard";
import { asWritten } from "@/lib/events";
import { useDistrictPlaces } from "@/lib/placeData";
import { TEAM_INTRO, teamsApi, useTeamDirectory, type TeamBody, type TeamMemberCard } from "@/lib/teams";
import { cn } from "@/lib/utils";

const PAGE = 60;

/** One body of a team: where it sits, the bodies under it, and its published members (and theirs). */
export default function TeamBodyPage({ params }: { params: { id: string } }) {
  const dir = useTeamDirectory();
  const body = dir.data ? dir.get(params.id) : undefined;
  const root = body ? dir.path(body.id)[0] : undefined;
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [scope, setScope] = useState("all");
  const [query, setQuery] = useState("");
  const [members, setMembers] = useState<TeamMemberCard[] | null>(null);
  const [more, setMore] = useState(false);
  const [profile, setProfile] = useState<TeamMemberCard | null>(null);
  // a district's tehsils and their villages (Government LGD list), loaded when a district is open
  const [tehsil, setTehsil] = useState<string | null>(null);
  const [villageFind, setVillageFind] = useState("");
  const trail = body ? dir.path(body.id) : [];
  const isDistrict = body?.team === "national" && body.type === "District" && trail.length === 3;
  const places = useDistrictPlaces(isDistrict ? trail[1].name : null, isDistrict ? trail[2].name : null);
  const tehsils = places?.tehsils ?? [];
  useEffect(() => {
    setTehsil(null);
    setVillageFind("");
  }, [body?.id]);

  // the path to this body stays open in the tree
  useEffect(() => {
    if (body) setOpen((o) => ({ ...o, ...Object.fromEntries(dir.path(body.id).map((b) => [b.id, true])) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body?.id]);

  useEffect(() => {
    if (!body) return;
    let cancelled = false;
    setMembers(null);
    const timer = window.setTimeout(() => {
      teamsApi
        .members(body.id, { scope, q: query.trim() })
        .then((rows) => {
          if (cancelled) return;
          setMembers(rows);
          setMore(rows.length === PAGE);
        })
        .catch(() => !cancelled && setMembers([]));
    }, query ? 300 : 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [body, scope, query]);

  if (!dir.data && !dir.failed) {
    return (
      <p role="status" className="flex h-[400px] items-center justify-center gap-2 text-[#8c8c8c]">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {"Loading…"}
      </p>
    );
  }
  if (!body || !root) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="font-serif text-3xl font-bold text-[#3e1815]">{dir.failed ? "The team could not be loaded" : "This part of the team was not found"}</h1>
        <Link href="/team" className="rounded-lg border border-primary px-6 py-3 text-sm font-bold text-primary">
          {"Back to Our Team"}
        </Link>
      </div>
    );
  }

  const isManagement = body.team === "management";
  const kids = dir.children(body.id);
  // the kinds of body found under this one, to filter members by
  const types = Array.from(new Set(collect(body.id, dir.children).map((b) => b.type)));
  const place = (m: TeamMemberCard) => dir.path(m.bodyId).slice(1).map((b) => b.name).join(" / ") || m.bodyName;

  const node = (b: TeamBody, depth: number): React.ReactNode => {
    const children = dir.children(b.id);
    const isOpen = open[b.id] ?? false;
    return (
      <li key={b.id}>
        <div className={cn("flex items-center gap-1 rounded-lg pr-2", b.id === body.id ? "bg-[#f8e5d2] text-primary" : "hover:bg-cream")} style={{ paddingLeft: depth * 12 }}>
          <button
            type="button"
            disabled={!children.length && !(b.id === body.id && tehsils.length)}
            onClick={() => setOpen((o) => ({ ...o, [b.id]: !isOpen }))}
            aria-label={isOpen ? `Close ${b.name}` : `Open ${b.name}`}
            className="flex h-8 w-7 shrink-0 items-center justify-center text-[#9a7a52] disabled:opacity-0"
          >
            <ChevronRight className={cn("h-4 w-4 transition-transform", isOpen && "rotate-90")} aria-hidden />
          </button>
          <Link href={`/team/b/${b.id}`} translate={asWritten(b.name).translate} className={cn(asWritten(b.name).className, "min-w-0 flex-1 py-1.5 text-sm font-semibold")}>
            {b.name}
          </Link>
          <span className="shrink-0 text-[10px] text-[#9a7a52]">{b.type}</span>
        </div>
        {isOpen && children.length > 0 && kidsOf(children, depth, b.id)}
        {isOpen && b.id === body.id && tehsils.length > 0 && tehsilTree(depth)}
      </li>
    );
  };

  // the open district's tehsils, as a folder in the tree; choosing one shows its villages on the right
  const tehsilTree = (depth: number): React.ReactNode => {
    const id = `${body.id}:tehsils`;
    const isOpen = open[id] ?? true;
    return (
      <ul>
        <li>
          <button
            type="button"
            onClick={() => setOpen((o) => ({ ...o, [id]: !isOpen }))}
            aria-expanded={isOpen}
            className="flex w-full items-center gap-1 rounded-lg pr-2 text-left hover:bg-cream"
            style={{ paddingLeft: (depth + 1) * 12 }}
          >
            <span className="flex h-8 w-7 shrink-0 items-center justify-center text-[#9a7a52]">
              <ChevronRight className={cn("h-4 w-4 transition-transform", isOpen && "rotate-90")} aria-hidden />
            </span>
            <span className="min-w-0 flex-1 py-1.5 text-sm font-bold text-maroon">{"Tehsils"}</span>
            <span className="shrink-0 rounded-full bg-[#f6ecdd] px-2 text-[10.5px] font-bold text-[#8a6a4a]">{tehsils.length}</span>
          </button>
          {isOpen && (
            <ul>
              {tehsils.map(([name, villages]) => (
                <li key={name}>
                  <button
                    type="button"
                    onClick={() => {
                      setTehsil(name);
                      setVillageFind("");
                      document.getElementById("tehsils")?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className={cn("flex w-full items-center gap-1 rounded-lg py-1.5 pr-2 text-left", tehsil === name ? "bg-[#f8e5d2] text-primary" : "hover:bg-cream")}
                    style={{ paddingLeft: (depth + 2) * 12 + 28 }}
                  >
                    <span translate="no" className="notranslate min-w-0 flex-1 text-sm font-semibold">
                      {name}
                    </span>
                    <span className="shrink-0 text-[10px] text-[#9a7a52]">{`${villages.length} villages`}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </li>
      </ul>
    );
  };

  // places of more than one kind (States and Union Territories, Towns and Villages ...) each get their own folder
  const kidsOf = (children: TeamBody[], depth: number, parentId: string): React.ReactNode => {
    const kinds = byType(children);
    if (kinds.length < 2) return <ul>{children.map((k) => node(k, depth + 1))}</ul>;
    return (
      <ul>
        {kinds.map(([type, list]) => {
          const id = `${parentId}:${type}`;
          const isOpen = open[id] ?? list.some((k) => dir.path(body.id).some((p) => p.id === k.id));
          return (
            <li key={type}>
              <button
                type="button"
                onClick={() => setOpen((o) => ({ ...o, [id]: !isOpen }))}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-1 rounded-lg pr-2 text-left hover:bg-cream"
                style={{ paddingLeft: (depth + 1) * 12 }}
              >
                <span className="flex h-8 w-7 shrink-0 items-center justify-center text-[#9a7a52]">
                  <ChevronRight className={cn("h-4 w-4 transition-transform", isOpen && "rotate-90")} aria-hidden />
                </span>
                <span className="min-w-0 flex-1 py-1.5 text-sm font-bold text-maroon">{plural(type)}</span>
                <span className="shrink-0 rounded-full bg-[#f6ecdd] px-2 text-[10.5px] font-bold text-[#8a6a4a]">{list.length}</span>
              </button>
              {isOpen && <ul>{list.map((k) => node(k, depth + 2))}</ul>}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <>
      <section className="bg-cream px-6 pb-8 pt-8 lg:px-20">
        <div className="mx-auto max-w-[1280px]">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[13px] text-[#8c8c8c]">
            <Link href="/team" className="hover:text-primary">
              {"Our Team"}
            </Link>
            {dir.path(body.id).map((b) => (
              <span key={b.id} className="flex items-center gap-1.5">
                <span aria-hidden>/</span>
                <Link href={`/team/b/${b.id}`} translate={asWritten(b.name).translate} className={cn(asWritten(b.name).className, b.id === body.id ? "font-semibold text-primary" : "hover:text-primary")}>
                  {b.name}
                </Link>
              </span>
            ))}
          </nav>
          <h1 translate={asWritten(body.name).translate} className={cn(asWritten(body.name).className, "mt-3 font-serif text-3xl font-bold text-[#3e1815] sm:text-4xl")}>
            {body.id === root.id ? TEAM_INTRO[body.team].title : `${body.name} Team`}
          </h1>
          <p className="mt-1 text-[15px] text-[#6b6b6b]">
            {isManagement ? "Central management · leadership and responsibilities" : `${body.type} · explore its places and members`}
            {" · "}
            {dir.total(body.id) === 1 ? "1 member" : `${dir.total(body.id)} members`}
          </p>
          {body.description && <p className="mt-2 max-w-[800px] text-[15px] text-[#595656]">{body.description}</p>}
        </div>
      </section>

      <section className="px-6 py-10 lg:px-20">
        <div className="mx-auto grid max-w-[1280px] gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="h-fit rounded-2xl border border-[rgba(212,175,55,0.3)] bg-white p-4 lg:sticky lg:top-28">
            <h2 className="px-1 font-serif text-lg font-bold text-maroon">{isManagement ? "Management directory" : "Directory"}</h2>
            <p className="mb-2 px-1 text-xs text-[#8c8c8c]">{isManagement ? "Choose a department." : "Open a place to see the bodies in it."}</p>
            <ul className="max-h-[60vh] overflow-y-auto">{node(root, 0)}</ul>
          </aside>

          <div className="flex min-w-0 flex-col gap-8">
            {kids.length > 0 && (
              <div className="flex flex-col gap-3">
                <h2 className="font-serif text-2xl font-bold text-[#3e1815]">{isManagement && body.id === root.id ? "Departments" : "Bodies"}</h2>
                {byType(kids).map(([type, list], _, all) => (
                  <div key={type} className="flex flex-col gap-2">
                    {all.length > 1 && (
                      <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[#9a7a52]">
                        {plural(type)} <span className="rounded-full bg-[#f6ecdd] px-2 text-[11px] text-[#8a6a4a]">{list.length}</span>
                      </h3>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2">
                  {list.map((b) => (
                    <Link
                      key={b.id}
                      href={`/team/b/${b.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[rgba(212,175,55,0.3)] bg-white px-4 py-3 transition hover:border-primary"
                    >
                      <span className="min-w-0">
                        <span translate={asWritten(b.name).translate} className={cn(asWritten(b.name).className, "block truncate font-bold text-[#3e1815]")}>
                          {b.name}
                        </span>
                        <span className="text-xs text-[#8c8c8c]">
                          {b.type}
                          {" · "}
                          {dir.total(b.id) === 1 ? "1 member" : `${dir.total(b.id)} members`}
                        </span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#9a7a52]" aria-hidden />
                    </Link>
                  ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {isDistrict && (
              <div id="tehsils" className="flex scroll-mt-28 flex-col gap-3">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-2xl font-bold text-[#3e1815]">{tehsil ? `Villages in ${tehsil}` : "Tehsils & villages"}</h2>
                    <p className="text-xs text-[#8c8c8c]">
                      {places === undefined
                        ? "Loading…"
                        : tehsils.length
                          ? `${tehsils.length} tehsils · ${tehsils.reduce((n, [, v]) => n + v.length, 0).toLocaleString("en-IN")} villages · from the Government's Local Government Directory`
                          : "This district is all towns and cities, so no villages are listed."}
                    </p>
                  </div>
                  {tehsil && (
                    <button type="button" onClick={() => setTehsil(null)} className="rounded-lg border border-[#e8d7bf] bg-white px-3 py-1.5 text-xs font-bold text-[#6b4f4f] hover:border-primary">
                      {"← All tehsils"}
                    </button>
                  )}
                </div>
                {places === undefined ? (
                  <p className="flex items-center gap-2 text-sm text-[#8c8c8c]">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {"Loading…"}
                  </p>
                ) : !tehsil ? (
                  <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                    {tehsils.map(([name, villages]) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setTehsil(name)}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[rgba(212,175,55,0.3)] bg-white px-4 py-3 text-left transition hover:border-primary"
                      >
                        <span className="min-w-0">
                          <span translate="no" className="notranslate block truncate font-bold text-[#3e1815]">
                            {name}
                          </span>
                          <span className="text-xs text-[#8c8c8c]">{`Tehsil · ${villages.length} villages`}</span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-[#9a7a52]" aria-hidden />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 rounded-2xl border border-[rgba(212,175,55,0.3)] bg-white p-4">
                    <label className="flex items-center gap-2 rounded-xl border border-[#e8d7bf] px-4 py-2.5">
                      <Search className="h-4 w-4 text-[#9a7a52]" aria-hidden />
                      <input value={villageFind} onChange={(e) => setVillageFind(e.target.value.slice(0, 60))} placeholder={`Find a village in ${tehsil}`} className="w-full bg-transparent text-sm focus:outline-none" />
                    </label>
                    <ul className="grid max-h-[420px] gap-1.5 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
                      {(tehsils.find(([t]) => t === tehsil)?.[1] ?? [])
                        .filter((v) => v.toLowerCase().includes(villageFind.trim().toLowerCase()))
                        .map((v) => (
                          <li key={v} className="flex items-center gap-2 rounded-lg bg-cream/60 px-3 py-2 text-sm text-[#3e1815]">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#d48a12]" aria-hidden />
                            <span translate="no" className="notranslate truncate">
                              {v}
                            </span>
                          </li>
                        ))}
                    </ul>
                    <p className="text-xs text-[#8c8c8c]">{`Serve your village: join the ${body.name} team, or upgrade to Village Member from your profile and choose ${tehsil} › your village.`}</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-2xl font-bold text-[#3e1815]">{"Team members"}</h2>
                <Link
                  href={`/team/join?body=${body.id}`}
                  className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-white transition hover:bg-primary-dark"
                >
                  <UserPlus className="h-4 w-4" aria-hidden /> {"Join this team"}
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {["all", "direct", ...types].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setScope(t)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-bold",
                      scope === t ? "border-primary bg-primary text-white" : "border-[#e8d7bf] bg-white text-[#3e1815]",
                    )}
                  >
                    {t === "all" ? "Everyone" : t === "direct" ? "This body only" : t}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 rounded-xl border border-[#e8d7bf] bg-white px-4 py-2.5">
                <Search className="h-4 w-4 text-[#9a7a52]" aria-hidden />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value.slice(0, 80))}
                  placeholder="Search name, place, designation or tag"
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
              </label>
              {!members ? (
                <p className="flex items-center gap-2 text-sm text-[#8c8c8c]">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {"Loading…"}
                </p>
              ) : members.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d4af37]/50 bg-white px-6 py-10 text-center">
                  <p className="text-sm text-[#6b6b6b]">{query ? "Nobody matches this search." : "No members here yet."}</p>
                  {!query && (
                    <Link href={`/team/join?body=${body.id}`} className="mt-3 inline-block text-sm font-bold text-primary hover:underline">
                      {"Be the first to join →"}
                    </Link>
                  )}
                </div>
              ) : (
                <>
                  <div className="cards-2 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {members.map((m) => (
                      <MemberCard key={m.id} member={m} place={place(m)} onOpen={() => setProfile(m)} />
                    ))}
                  </div>
                  {more && (
                    <button
                      type="button"
                      onClick={() =>
                        teamsApi.members(body.id, { scope, q: query.trim(), offset: members.length }).then((rows) => {
                          setMembers((prev) => [...(prev ?? []), ...rows]);
                          setMore(rows.length === PAGE);
                        })
                      }
                      className="w-fit rounded-lg border border-primary px-5 py-2.5 text-sm font-bold text-primary"
                    >
                      {"Show more"}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>
      {profile && <MemberProfile member={profile} place={place(profile)} onClose={() => setProfile(null)} />}
    </>
  );
}

/** Bodies grouped by their kind, the kinds in the order they first appear (States before Union Territories). */
function byType(list: TeamBody[]): [string, TeamBody[]][] {
  const out = new Map<string, TeamBody[]>();
  for (const b of list) out.set(b.type, [...(out.get(b.type) ?? []), b]);
  return Array.from(out.entries()).sort(([a], [b]) => (a === "State" ? -1 : b === "State" ? 1 : 0));
}

const plural = (type: string) => (/y$/i.test(type) ? `${type.slice(0, -1)}ies` : /s$/i.test(type) ? type : `${type}s`);

/** A body and every body below it. */
function collect(id: string, children: (id: string) => TeamBody[]): TeamBody[] {
  const out: TeamBody[] = [];
  const walk = (x: string) => children(x).forEach((c) => (out.push(c), walk(c.id)));
  walk(id);
  return out;
}
