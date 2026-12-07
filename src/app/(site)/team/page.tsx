"use client";

import Link from "next/link";
import { ArrowRight, Loader2 } from "lucide-react";
import AdSlot from "@/components/ui/AdSlot";
import { TEAM_INTRO, useTeamDirectory } from "@/lib/teams";
import { membersLabel, useMemberCount, useMyPlace } from "@/components/team/OrgChart";

/** Our Team: the Management, National and International teams, each opening its directory (to view only). */
export default function TeamHome() {
  const dir = useTeamDirectory();
  const { data, failed, retry } = dir;
  // the signed-in person's own state and district, from their profile
  const myPlace = useMyPlace(dir).map((id) => dir.get(id)!).filter(Boolean);
  const mine = myPlace[myPlace.length - 1];
  const count = useMemberCount(dir);

  return (
    <>
      <section className="bg-maroon px-6 py-14 text-center lg:px-20 lg:py-20">
        <div className="mx-auto flex max-w-[1000px] flex-col items-center gap-4">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#f6dc8c]">{"Our global family"}</p>
          <h1 className="font-serif text-4xl font-bold text-[#f2c75c] sm:text-5xl lg:text-[56px]">{"Our Team"}</h1>
          <p className="max-w-[720px] text-base text-white/90 sm:text-lg">
            {"Meet our management, and explore the national and international teams serving Baba Shyam's devotees."}
          </p>
        </div>
      </section>

      <AdSlot size="leaderboard" />

      <section className="bg-cream px-6 py-14 lg:px-20 lg:py-16">
        <div className="mx-auto max-w-[1100px]">
          {!data && !failed && (
            <p role="status" className="flex items-center justify-center gap-2 py-16 text-[#8c8c8c]">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
              {"Loading our team…"}
            </p>
          )}
          {(failed || (data && !data.ready)) && (
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-[rgba(212,175,55,0.3)] bg-white px-6 py-14 text-center">
              <h2 className="font-serif text-2xl font-bold text-[#3e1815]">{failed ? "The team could not be loaded" : "Our team directory is being prepared"}</h2>
              <p className="max-w-[480px] text-sm text-[#595656]">{failed ? "Please check your connection and try again." : "Please visit again soon."}</p>
              {failed && (
                <button type="button" onClick={retry} className="rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white">
                  {"Try again"}
                </button>
              )}
            </div>
          )}
          {data?.ready && mine && (
            <Link href={`/team/b/${mine.id}`} className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1e7b3a]/30 bg-[#f1faf3] px-5 py-4 transition hover:border-[#1e7b3a]">
              <span className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#1e7b3a]">{"Your place"}</span>
                <span className="block truncate font-serif text-lg font-bold text-[#3e1815]">{myPlace.slice(1).map((b) => b.name).join(" › ")}</span>
                <span className="block text-xs text-[#6b6b6b]">{"From the address, city and state in your profile. See who is there."}</span>
              </span>
              <span className="flex items-center gap-2 rounded-lg bg-[#1e7b3a] px-4 py-2.5 text-sm font-bold text-white">
                {"See my place"} <ArrowRight className="h-4 w-4" aria-hidden />
              </span>
            </Link>
          )}
          {data?.ready && (
            <div className="grid gap-6 md:grid-cols-2">
              {data.teams.map((team, i) => {
                const intro = TEAM_INTRO[team.key];
                const rootBody = team.rootId ? dir.get(team.rootId) : undefined;
                const members = rootBody ? count(rootBody) : 0;
                return (
                  <article
                    key={team.key}
                    className={`flex flex-col gap-4 rounded-3xl border border-[rgba(212,175,55,0.35)] bg-white p-7 shadow-[0_12px_28px_rgba(139,0,0,0.06)] ${i === 0 ? "md:col-span-2" : ""}`}
                  >
                    <span className="text-4xl" aria-hidden>
                      {intro.icon}
                    </span>
                    <h2 className="font-serif text-[28px] font-bold text-maroon">{intro.title}</h2>
                    <p className="text-[15px] leading-relaxed text-[#595656]">{intro.text}</p>
                    <p className="text-sm font-semibold text-[#9a7a52]">{membersLabel(members)}</p>
                    <div className="mt-auto flex flex-wrap gap-3">
                      {team.rootId && (
                        <Link href={`/team/b/${team.rootId}`} className="flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-dark">
                          {"Explore team"} <ArrowRight className="h-4 w-4" aria-hidden />
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
