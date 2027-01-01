"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2 } from "lucide-react";
import AdSlot from "@/components/ui/AdSlot";
import { COMING_SOON, TEAM_INTRO, useTeamDirectory, type TeamBody, type TeamKey, type TeamMemberCard } from "@/lib/teams";
import OrgChart, { membersLabel, useMemberCount, useMyPlace } from "@/components/team/OrgChart";
import MemberProfile from "@/components/team/MemberProfile";
import PlacePeople from "@/components/team/PlacePeople";
import TeamMembers from "@/components/team/TeamMembers";
import TeamVolunteers from "@/components/team/TeamVolunteers";
import { cn } from "@/lib/utils";

/** The order of the teams. A team that is coming soon has its step, but it cannot be opened. A team the server does not have yet
 * is left out. Patrons & Advisory Board is not one step: each of its posts (Chief Patron, Patron, Advisory Board) is a step of its own. */
const TEAMS: TeamKey[] = ["patrons", "management", "national", "international"];
const POST_ICON: Record<string, string> = { "Chief Patron": "👑", Patron: "🏵️", "Advisory Board": "📜" };
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** One card in the row of steps: a team, or one post of Patrons & Advisory Board. */
interface Step {
  key: string;
  title: string;
  short: string;
  icon: string;
  body: TeamBody | undefined;
  soon: boolean;
  /** a post of Patrons & Advisory Board: its people only, no tree */
  post: boolean;
}

/**
 * Our Team: one step at a time, six cards in two rows of three: Chief Patron, Patron and Advisory Board, then the Management,
 * National and International Teams. The National Team is open when the page loads, with its tree right here. The step is kept in the address
 * (#chief-patron, #management), so a link or the back button opens the same one.
 */
export default function TeamHome() {
  const dir = useTeamDirectory();
  const { data, failed, retry } = dir;
  // the signed-in person's own state and district, from their profile
  const myPlaceIds = useMyPlace(dir);
  const myPlace = myPlaceIds.map((id) => dir.get(id)!).filter(Boolean);
  const mine = myPlace[myPlace.length - 1];
  const count = useMemberCount(dir);
  const [step, setStep] = useState<string>("national");
  const [profile, setProfile] = useState<TeamMemberCard | null>(null);

  const steps: Step[] = !data?.ready
    ? []
    : TEAMS.flatMap((key): Step[] => {
        const t = data.teams.find((x) => x.key === key);
        if (!t) return [];
        const root = t.rootId ? dir.get(t.rootId) : undefined;
        if (key === "patrons")
          return root
            ? dir.children(root.id).map((b) => ({ key: slug(b.name), title: b.name, short: b.name, icon: POST_ICON[b.name] ?? "🪔", body: b, soon: false, post: true }))
            : [];
        const intro = TEAM_INTRO[key];
        return [{ key, title: intro.title, short: intro.short ?? intro.title.replace(/ Team.*$/, ""), icon: intro.icon, body: root, soon: COMING_SOON.includes(key), post: false }];
      });
  const stepKeys = steps.filter((x) => !x.soon).map((x) => x.key).join(",");

  // the step from the address (#management), and back to it when the visitor goes back
  useEffect(() => {
    const read = () => {
      const key = window.location.hash.slice(1);
      setStep(key && stepKeys.split(",").includes(key) ? key : "national");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [stepKeys]);

  const go = (key: string) => {
    setStep(key);
    window.history.replaceState(null, "", key === "national" ? window.location.pathname : `#${key}`);
    document.getElementById("team-steps")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const at = Math.max(0, steps.findIndex((x) => x.key === step));
  const current = steps[at];
  const root = current?.body;
  const place = (m: TeamMemberCard) => dir.path(m.bodyId).slice(1).map((b) => b.name).join(" / ") || m.bodyName;

  return (
    <>
      <section className="bg-maroon px-6 py-14 text-center lg:px-20 lg:py-20">
        <div className="mx-auto flex max-w-[1000px] flex-col items-center gap-4">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#f6dc8c]">{"Our global family"}</p>
          <h1 className="font-serif text-4xl font-bold text-[#f2c75c] sm:text-5xl lg:text-[56px]">{"Our Team"}</h1>
          <p className="max-w-[720px] text-base text-white/90 sm:text-lg">
            {"Meet the teams serving Baba Shyam's devotees across India, from the whole country to your own state and district."}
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

          {data?.ready && current && (
            <>
              {/* the steps: one card per team or post, the open one highlighted, the ones before it ticked off as the path so far */}
              <nav id="team-steps" aria-label="Teams" className="scroll-mt-24">
                <ol className="relative grid grid-cols-3 gap-2 rounded-3xl border border-[rgba(212,175,55,0.35)] bg-white p-2 shadow-[0_12px_28px_rgba(139,0,0,0.06)]">
                  {steps.map((t, i) => {
                    const open = i === at;
                    return (
                      <li key={t.key} className="min-w-0">
                        <button
                          type="button"
                          onClick={() => go(t.key)}
                          disabled={t.soon}
                          aria-current={open ? "step" : undefined}
                          className={cn(
                            "group flex h-full w-full flex-col items-center gap-2 rounded-2xl px-2 py-4 text-center transition sm:flex-row sm:gap-4 sm:px-4 sm:py-3 sm:text-left",
                            open ? "bg-gradient-to-br from-[#6b1f1f] to-[#a8410d] text-white shadow-[0_10px_24px_rgba(107,31,31,0.25)]" : t.soon ? "cursor-not-allowed" : "hover:bg-[#fff6e8]",
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl",
                              t.soon && "opacity-60",
                              open ? "bg-white/15" : i < at && !t.soon ? "bg-[#e7f5ec]" : "bg-[#fff1dc]",
                            )}
                            aria-hidden
                          >
                            {t.icon}
                          </span>
                          <span className="min-w-0 max-w-full">
                            <span className={cn("line-clamp-2 block font-serif text-[12px] font-bold leading-4 sm:text-[15px] sm:leading-5", open ? "text-white" : t.soon ? "text-[#8a7d72]" : "text-[#3e1815]")}>
                              <span className="sm:hidden">{t.short}</span>
                              <span className="hidden sm:inline">{t.title}</span>
                            </span>
                            {t.soon ? <SoonTag /> : <span className={cn("mt-1 hidden text-xs sm:block", open ? "text-white/75" : "text-[#8a7d72]")}>{membersLabel(t.body ? count(t.body) : 0)}</span>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
                {/* how far along the steps the visitor is */}
                <div className="mx-4 mt-3 h-1 overflow-hidden rounded-full bg-[#f1e4cf]" aria-hidden>
                  <div className="h-full rounded-full bg-gradient-to-r from-[#e47105] to-[#ffd04f] transition-all duration-500" style={{ width: `${((at + 1) / steps.length) * 100}%` }} />
                </div>
              </nav>

              {/* the open team */}
              <article key={current.key} className="mt-8 flex flex-col gap-8">
                {current.key === "national" && mine && (
                  <Link href={`/team/b/${mine.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1e7b3a]/30 bg-[#f1faf3] px-5 py-4 transition hover:border-[#1e7b3a]">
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

                {root && current.post ? (
                  // a post of Patrons & Advisory Board: the people who hold it
                  <TeamMembers dir={dir} body={root} onOpenMember={setProfile} title={root.name} searchable={false} />
                ) : root ? (
                  <>
                    {/* the people appointed to this team, then its tree, then everyone who lives here (from their profiles) */}
                    <TeamMembers dir={dir} body={root} onOpenMember={setProfile} />
                    <div className="flex flex-col gap-3">
                      <h2 className="font-serif text-2xl font-bold text-[#3e1815]">{"Team tree"}</h2>
                      <OrgChart dir={dir} body={root} myPlace={myPlaceIds} onOpenMember={setProfile} />
                    </div>
                    <PlacePeople body={root} total={count(root)} />
                  </>
                ) : (
                  <p className="rounded-3xl border border-[rgba(212,175,55,0.3)] bg-white px-6 py-12 text-center text-sm text-[#6b6b6b]">{"This team is being set up. Please visit again soon."}</p>
                )}
              </article>
            </>
          )}
        </div>
      </section>

      {/* volunteers are free accounts, not team posts: listed here with a little about them */}
      <TeamVolunteers />

      {profile && <MemberProfile member={profile} place={place(profile)} onClose={() => setProfile(null)} />}
    </>
  );
}

const SoonTag = () => <span className="mt-1 inline-block whitespace-nowrap rounded-full bg-[#7a1f1f] px-2 py-0.5 text-[10px] font-bold text-[#ffe0a3] sm:text-[11px]">{"Coming soon"}</span>;
