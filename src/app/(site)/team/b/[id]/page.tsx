"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Loader2, MapPin, Search } from "lucide-react";
import MemberProfile from "@/components/team/MemberProfile";
import OrgChart, { membersLabel, useMemberCount, useMyPlace } from "@/components/team/OrgChart";
import PlacePeople from "@/components/team/PlacePeople";
import TeamMembers from "@/components/team/TeamMembers";
import { asWritten } from "@/lib/events";
import { useDistrictPlaces } from "@/lib/placeData";
import { TEAM_INTRO, useTeamDirectory, type TeamMemberCard } from "@/lib/teams";
import { cn } from "@/lib/utils";

/** One body of a team: where it sits, the bodies under it, and its published members (and theirs). */
export default function TeamBodyPage({ params }: { params: { id: string } }) {
  const dir = useTeamDirectory();
  const body = dir.data ? dir.get(params.id) : undefined;
  const root = body ? dir.path(body.id)[0] : undefined;
  const [profile, setProfile] = useState<TeamMemberCard | null>(null);
  const myPlace = useMyPlace(dir);
  const count = useMemberCount(dir);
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
  const place = (m: TeamMemberCard) => dir.path(m.bodyId).slice(1).map((b) => b.name).join(" / ") || m.bodyName;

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
            {membersLabel(count(body))}
          </p>
          {body.description && <p className="mt-2 max-w-[800px] text-[15px] text-[#595656]">{body.description}</p>}
        </div>
      </section>

      <section className="px-6 py-10 lg:px-20">
        <div className="mx-auto max-w-[1280px]">

          <div className="flex min-w-0 flex-col gap-8">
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
                    <p className="text-xs text-[#8c8c8c]">{`Villages of ${tehsil}, from the Government's Local Government Directory.`}</p>
                  </div>
                )}
              </div>
            )}

            <TeamMembers dir={dir} body={body} onOpenMember={setProfile} />
          </div>
        </div>
      </section>

      {/* the tree: this place, who leads it, and every place inside it with the faces of those who serve there */}
      <section className="px-6 pb-14 lg:px-20">
        <div className="mx-auto max-w-[1280px]">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-serif text-2xl font-bold text-[#3e1815]">{"Team tree"}</h2>
            <p className="text-xs text-[#8c8c8c]">{"Open a place to see the places and people inside it."}</p>
          </div>
          <OrgChart dir={dir} body={body} myPlace={myPlace} onOpenMember={setProfile} />
        </div>
      </section>

      {/* everyone who lives here, from their profiles */}
      <section className="px-6 pb-14 lg:px-20">
        <div className="mx-auto max-w-[1280px]">
          <PlacePeople body={body} total={count(body)} />
        </div>
      </section>

      {profile && <MemberProfile member={profile} place={place(profile)} onClose={() => setProfile(null)} />}
    </>
  );
}
