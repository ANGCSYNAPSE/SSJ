"use client";

import { useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import MemberCard from "@/components/team/MemberCard";
import { teamsApi, useTeamDirectory, type TeamBody, type TeamMemberCard } from "@/lib/teams";

type Directory = ReturnType<typeof useTeamDirectory>;

const PAGE = 60;

/** The people appointed to this body itself (not the bodies under it): search, and open a profile. */
export default function TeamMembers({
  dir,
  body,
  onOpenMember,
  title = "Team members",
  searchable = true,
}: {
  dir: Directory;
  body: TeamBody;
  onOpenMember: (m: TeamMemberCard) => void;
  /** the heading over the list */
  title?: string;
  /** a short list (a patrons section) needs no search box */
  searchable?: boolean;
}) {
  const scope = "direct";
  const [query, setQuery] = useState("");
  const [members, setMembers] = useState<TeamMemberCard[] | null>(null);
  const [more, setMore] = useState(false);

  // a new body starts with no search
  useEffect(() => {
    setQuery("");
  }, [body.id]);

  useEffect(() => {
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
  }, [body.id, scope, query]);

  const place = (m: TeamMemberCard) => dir.path(m.bodyId).slice(1).map((b) => b.name).join(" / ") || m.bodyName;

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-serif text-2xl font-bold text-[#3e1815]">{title}</h2>
      {searchable && (
      <label className="flex items-center gap-2 rounded-xl border border-[#e8d7bf] bg-white px-4 py-2.5">
        <Search className="h-4 w-4 text-[#9a7a52]" aria-hidden />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value.slice(0, 80))}
          placeholder="Search name, place, designation or tag"
          className="w-full bg-transparent text-sm focus:outline-none"
        />
      </label>
      )}
      {!members ? (
        <p className="flex items-center gap-2 text-sm text-[#8c8c8c]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {"Loading…"}
        </p>
      ) : members.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d4af37]/50 bg-white px-6 py-10 text-center">
          <p className="text-sm text-[#6b6b6b]">
            {query ? "Nobody matches this search." : `No one has been appointed to ${body.name} yet.`}
          </p>
        </div>
      ) : (
        <>
          <div className="cards-2 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {members.map((m) => (
              <MemberCard key={m.id} member={m} place={place(m)} onOpen={() => onOpenMember(m)} />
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
  );
}
