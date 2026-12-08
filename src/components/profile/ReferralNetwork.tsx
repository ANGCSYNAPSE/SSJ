"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, ChevronRight, Loader2, MapPin, Network, Sparkles } from "lucide-react";
import { referralApi, type NetworkPerson, type PointsEntry, type ReferralMilestone, type ReferralSummary } from "@/lib/api";
import { METALS, RANK_TIERS, metalOf, rankName, type RankTier } from "@/lib/ranks";
import RankMedal from "@/components/ranks/RankMedal";
import { asWritten, shortDate, useCopy, useHindiWords } from "@/lib/hindi";
import { cn } from "@/lib/utils";

const EN = {
  network: "My network",
  networkText: "Everyone who joined through you: the people you invited, the people they invited, and so on.",
  level: (n: number) => (n === 1 ? "Invited by me" : `Level ${n}`),
  levelHint: (n: number) => (n === 1 ? "" : `${n - 1} ${n === 2 ? "step" : "steps"} below`),
  earns: (p: number) => `${p} points each`,
  empty: "Your network is empty. When someone joins with your code, they appear here.",
  direct: (n: number) => (n === 1 ? "1 invited" : `${n} invited`),
  inNetwork: (n: number) => `${n} in their network`,
  open: "Show who they invited",
  close: "Hide",
  loading: "Loading",
  failed: "Could not load this. Please try again.",
  milestones: "Milestones",
  milestonesText: (basis: "network" | "direct"): string =>
    basis === "direct" ? "Reached as more people join with your own code." : "Reached as your whole network grows.",
  reached: "Reached",
  of: (n: number, t: number) => `${n} of ${t}`,
  people: "people",
  bonus: (p: number) => `+${p} points`,
  history: "Points history",
  historyEmpty: "No points yet.",
  more: "Show more",
  kind: {
    welcome: "Welcome bonus",
    bonus: "Referral bonus",
    referral: "Referral reward",
    milestone: "Milestone",
    adjustment: "From the team",
    seva: "Seva",
    network: "Platform reward",
    promotion: "Promotional reward",
    redemption: "Used for a discount",
    refund: "Points given back",
  } as Record<PointsEntry["kind"], string>,
  reversed: "Taken back",
  reserved: "Held for a payment in progress",
  released: "Payment did not go through: the points stayed yours",
  notCounted: "No longer counted: the person left",
  levelTag: (n: number) => `Level ${n}`,
  myRank: "My rank",
  ranksText: (basis: "network" | "direct"): string =>
    basis === "direct"
      ? "Every metal has three steps: 3, then 2, then 1. You climb as more people join with your own code."
      : "Every metal has three steps: 3, then 2, then 1. You climb as your whole network grows.",
  noRank: "No rank yet. When the first person joins with your code, you become Bronze 3.",
  toNext: (n: number, name: string) => `${n} more ${n === 1 ? "person" : "people"} to ${name}`,
  top: "You have reached the highest rank. Jai Shri Shyam!",
  inYourNetwork: (n: number) => `${n.toLocaleString("en-IN")} ${n === 1 ? "person" : "people"} counted`,
  from: (n: number) => `from ${n.toLocaleString("en-IN")}`,
  earlier: "Earlier milestones",
};

const HI: typeof EN = {
  network: "मेरा नेटवर्क",
  networkText: "आपके द्वारा जुड़े सभी लोग: जिन्हें आपने बुलाया, जिन्हें उन्होंने बुलाया, और आगे भी।",
  level: (n) => (n === 1 ? "मेरे बुलाए हुए" : `स्तर ${n}`),
  levelHint: (n) => (n === 1 ? "" : `${n - 1} स्तर नीचे`),
  earns: (p) => `प्रत्येक पर ${p} अंक`,
  empty: "आपका नेटवर्क अभी खाली है। जब कोई आपके कोड से जुड़ेगा, वह यहाँ दिखेगा।",
  direct: (n) => `${n} को बुलाया`,
  inNetwork: (n) => `उनके नेटवर्क में ${n}`,
  open: "देखें उन्होंने किसे बुलाया",
  close: "छिपाएँ",
  loading: "खुल रहा है",
  failed: "यह खुल नहीं सका। कृपया फिर प्रयास करें।",
  milestones: "उपलब्धियाँ",
  milestonesText: (basis) => (basis === "direct" ? "आपके अपने कोड से अधिक लोगों के जुड़ने पर मिलती हैं।" : "आपका पूरा नेटवर्क बढ़ने पर मिलती हैं।"),
  reached: "प्राप्त",
  of: (n, t) => `${t} में से ${n}`,
  people: "लोग",
  bonus: (p) => `+${p} अंक`,
  history: "अंकों का विवरण",
  historyEmpty: "अभी कोई अंक नहीं।",
  more: "और देखें",
  kind: {
    welcome: "स्वागत बोनस",
    bonus: "रेफ़रल बोनस",
    referral: "रेफ़रल इनाम",
    milestone: "उपलब्धि",
    adjustment: "टीम द्वारा",
    seva: "सेवा",
    network: "प्लेटफ़ॉर्म इनाम",
    promotion: "प्रमोशनल इनाम",
    redemption: "छूट में उपयोग",
    refund: "पॉइंट्स वापस",
  },
  reversed: "वापस लिए गए",
  reserved: "चल रहे भुगतान के लिए रोके गए",
  released: "भुगतान नहीं हुआ: पॉइंट्स आपके ही रहे",
  notCounted: "अब नहीं गिने जाते: व्यक्ति ने खाता छोड़ दिया",
  levelTag: (n) => `स्तर ${n}`,
  myRank: "मेरी रैंक",
  ranksText: (basis) =>
    basis === "direct"
      ? "हर धातु के तीन चरण हैं: 3, फिर 2, फिर 1। आपके अपने कोड से अधिक लोग जुड़ने पर आप आगे बढ़ते हैं।"
      : "हर धातु के तीन चरण हैं: 3, फिर 2, फिर 1। आपका पूरा नेटवर्क बढ़ने पर आप आगे बढ़ते हैं।",
  noRank: "अभी कोई रैंक नहीं। जब पहला व्यक्ति आपके कोड से जुड़ेगा, आप कांस्य 3 बनेंगे।",
  toNext: (n, name) => `${name} तक ${n} और लोग`,
  top: "आप सबसे ऊँची रैंक पर पहुँच गए हैं। जय श्री श्याम!",
  inYourNetwork: (n) => `${n.toLocaleString("en-IN")} लोग गिने गए`,
  from: (n) => `${n.toLocaleString("en-IN")} से`,
  earlier: "पहले की उपलब्धियाँ",
};

/** The milestone names the system starts with ("Level 3") read in Hindi too; names the team writes stay as written. */
const milestoneName = (name: string, hindi: boolean) => (hindi ? name.replace(/^Level (\d+)$/, "स्तर $1") : name);

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

/** How many are at each level below me, and what each level pays. */
export function NetworkLevels({ data }: { data: ReferralSummary }) {
  const { t, hindi } = useCopy(EN, HI);
  const levels = data.levels ?? [];
  const pays = (level: number) => {
    const rules = data.rules;
    if (!rules) return null;
    return level <= rules.levelPoints.length ? rules.levelPoints[level - 1] : rules.deeperPoints;
  };
  return (
    <section {...asWritten(hindi, "rounded-[28px] border border-[#e0b94f]/40 bg-white p-5 shadow-sm sm:p-7")}>
      <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-[#6b1f1f]">
        <Network className="h-5 w-5 text-[#e47105]" aria-hidden />
        {t.network}
        <span className="ml-auto rounded-full bg-[#fff1d8] px-3 py-0.5 font-sans text-sm font-extrabold text-[#e47105]">{data.network ?? 0}</span>
      </h3>
      <p className="mt-1 text-sm text-[#6b6b6b]">{t.networkText}</p>
      {levels.length > 0 && (
        <div className="mt-5 flex gap-3 overflow-x-auto pb-1">
          {levels.map((n, i) => {
            const p = pays(i + 1);
            return (
              <div key={i} className="flex min-w-[118px] flex-col gap-0.5 rounded-2xl border border-[#d4af37]/30 bg-[#fffaf0] px-4 py-3">
                <span className="text-[11px] font-bold text-[#9a7a52]">{t.level(i + 1)}</span>
                <span className="text-2xl font-extrabold text-maroon">{n}</span>
                {p ? <span className="text-[10px] text-[#9a7a52]">{t.earns(p)}</span> : <span className="text-[10px] text-[#c9b48f]">{t.levelHint(i + 1)}</span>}
              </div>
            );
          })}
        </div>
      )}
      <div className="mt-5">
        <Branch depth={0} />
      </div>
    </section>
  );
}

/** One level of my tree, opened a person at a time. Only my own network: the server refuses anyone else's. */
function Branch({ parent, depth }: { parent?: string; depth: number }) {
  const { t } = useCopy(EN, HI);
  const [people, setPeople] = useState<NetworkPerson[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    referralApi
      .tree(parent)
      .then((rows) => !cancelled && setPeople(rows))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [parent]);

  if (failed) return <p className="py-2 text-sm text-[#8b1d12]">{t.failed}</p>;
  if (!people)
    return (
      <p className="flex items-center gap-2 py-2 text-sm text-[#8a8580]">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        {t.loading}
      </p>
    );
  if (!people.length)
    return depth === 0 ? <p className="rounded-2xl border border-dashed border-[#d4af37]/50 px-4 py-6 text-center text-sm text-[#8a8580]">{t.empty}</p> : null;

  return (
    <ul className={cn("flex flex-col gap-2", depth > 0 && "ml-4 mt-2 border-l-2 border-[#f0dcae] pl-3 sm:ml-6")}>
      {people.map((person) => (
        <Person key={person.id} person={person} depth={depth} />
      ))}
    </ul>
  );
}

function Person({ person, depth }: { person: NetworkPerson; depth: number }) {
  const { t, hindi } = useCopy(EN, HI);
  const say = useHindiWords([person.name, person.location], hindi);
  const [open, setOpen] = useState(false);
  return (
    <li>
      <div className="flex items-center gap-3 rounded-2xl border border-[#e0b94f]/30 bg-[#fffdf8] px-3 py-2.5">
        {person.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={person.photoUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="notranslate flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fdf0d5] font-serif font-bold text-[#7a1f1f]" translate="no">
            {initials(say(person.name))}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p key={say(person.name)} className="notranslate truncate text-[15px] font-bold text-[#4a0e0e]" translate="no">
            {say(person.name)}
          </p>
          <p className="flex flex-wrap items-center gap-x-3 text-xs text-[#6b4f4f]">
            {person.location && (
              <span className="flex min-w-0 items-center gap-1">
                <MapPin className="h-3 w-3 shrink-0 text-[#e47105]" aria-hidden />
                <span key={say(person.location)} className="notranslate truncate" translate="no">{say(person.location)}</span>
              </span>
            )}
            <span>{shortDate(person.joinedAt, hindi)}</span>
          </p>
        </div>
        <div className="hidden shrink-0 text-right text-[11px] text-[#9a7a52] sm:block">
          <p>{t.direct(person.direct)}</p>
          {person.network > person.direct && <p>{t.inNetwork(person.network)}</p>}
        </div>
        {person.direct > 0 && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? t.close : t.open}
            title={open ? t.close : t.open}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fff1d8] text-[#e47105]"
          >
            <ChevronRight className={cn("h-4 w-4 transition-transform", open && "rotate-90")} aria-hidden />
          </button>
        )}
      </div>
      {open && <Branch parent={person.id} depth={depth + 1} />}
    </li>
  );
}

/**
 * My rank: the medal I hold, how far to the next, and the whole ladder (seven metals, three steps each), reached steps in
 * colour. Plain milestones (from before the ranks) follow, if I reached any.
 */
export function Milestones({ data }: { data: ReferralSummary }) {
  const { t, hindi } = useCopy(EN, HI);
  const all = data.milestones ?? [];
  const ranks = all.filter((m) => m.tier);
  const plain = all.filter((m) => !m.tier && m.achievedAt);
  if (!ranks.length) return <PlainMilestones data={data} list={all} />;
  const size = data.rules?.milestoneBasis === "direct" ? data.count : data.network ?? 0;
  const reached = ranks.filter((m) => m.achievedAt);
  const current = reached.at(-1) ?? null;
  const next = ranks.find((m) => !m.achievedAt && m.level > (current?.level ?? 0)) ?? null;
  const metal = metalOf(current?.tier);
  // the metals, in order, each with its steps
  const tiers = RANK_TIERS.map((tier) => ({ tier, steps: ranks.filter((m) => m.tier === tier) })).filter((g) => g.steps.length);
  const asRank = (m: ReferralMilestone) => ({ name: m.name, tier: m.tier as RankTier, division: m.division ?? null });

  return (
    <>
      <section {...asWritten(hindi, "overflow-hidden rounded-[28px] border bg-white shadow-sm")} style={{ borderColor: metal ? metal.mid : "rgba(224,185,79,0.4)" }}>
        {/* the medal I hold */}
        <div className="flex flex-col items-center gap-4 px-5 py-6 text-center sm:flex-row sm:px-7 sm:text-left" style={{ background: metal ? `linear-gradient(135deg, ${metal.wash}, #fff)` : "#fffaf0" }}>
          {current ? (
            <RankMedal rank={asRank(current)} size={92} />
          ) : (
            <RankMedal rank={{ name: "Bronze 3", tier: "bronze", division: 3 }} size={92} className="opacity-30 grayscale" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9a7a52]">{t.myRank}</p>
            <h3 className="notranslate font-serif text-3xl font-bold" translate="no" style={{ color: metal ? metal.lo : "#6b1f1f" }}>
              {current ? rankName(asRank(current), hindi) : "—"}
            </h3>
            <p className="mt-0.5 text-sm text-[#6b6b6b]">{current ? t.inYourNetwork(size) : t.noRank}</p>
            {next ? (
              <div className="mt-3 max-w-[420px]">
                <div className="h-2.5 overflow-hidden rounded-full bg-[#f3e6c9]" role="progressbar" aria-valuemin={0} aria-valuemax={next.target} aria-valuenow={Math.min(size, next.target)}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(3, Math.round(Math.min(1, size / next.target) * 100))}%`,
                      background: `linear-gradient(to right, ${metalOf(next.tier)?.mid ?? "#f47700"}, ${metalOf(next.tier)?.hi ?? "#ffb347"})`,
                    }}
                  />
                </div>
                <p className="mt-1.5 text-xs font-semibold text-[#6b4f4f]">
                  {t.toNext(Math.max(0, next.target - size), rankName(asRank(next), hindi))}
                  {next.points > 0 ? ` · ${t.bonus(next.points)}` : ""}
                </p>
              </div>
            ) : current ? (
              <p className="mt-3 text-sm font-semibold text-[#1e7b3a]">{t.top}</p>
            ) : null}
            {current?.benefits && <p className="mt-2 text-xs text-[#6b4f4f]">{current.benefits}</p>}
          </div>
        </div>

        {/* the ladder */}
        <div className="border-t border-[#f0e2c8] px-5 py-5 sm:px-7">
          <p className="text-sm text-[#6b6b6b]">{t.ranksText(data.rules?.milestoneBasis ?? "network")}</p>
          <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {tiers.map(({ tier, steps }) => {
              const m = METALS[tier];
              const holds = steps.some((s) => s.achievedAt);
              return (
                <li key={tier} className="flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3" style={{ borderColor: holds ? m.mid : "#efe4d2", background: holds ? m.wash : "#fffdf8" }}>
                  <span className="text-xs font-bold" style={{ color: holds ? m.lo : "#a8998a" }}>
                    {hindi ? m.hindi : m.label}
                  </span>
                  <div className="flex items-end gap-0.5">
                    {steps.map((s) => (
                      <span key={s.id} title={`${s.name} · ${t.from(s.target)}`} className={cn("rounded-full transition", s.id === current?.id && "ring-2 ring-offset-1")} style={s.id === current?.id ? { ["--tw-ring-color" as string]: m.mid } : undefined}>
                        <RankMedal rank={asRank(s)} size={s.id === current?.id ? 30 : 24} ribbons={false} className={cn(!s.achievedAt && "opacity-35 grayscale")} />
                      </span>
                    ))}
                  </div>
                  <span className="text-[10px] font-semibold text-[#9a7a52]">{t.from(steps[0].target)}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
      {plain.length > 0 && <PlainMilestones data={data} list={plain} title={t.earlier} />}
    </>
  );
}

/** Milestones without a metal (from before the ranks): the reached ones, then the next three. */
function PlainMilestones({ data, list, title }: { data: ReferralSummary; list: ReferralMilestone[]; title?: string }) {
  const { t, hindi } = useCopy(EN, HI);
  if (!list.length) return null;
  const size = data.rules?.milestoneBasis === "direct" ? data.count : data.network ?? 0;
  // the reached ones, then the next three
  const next = list.filter((m) => !m.achievedAt).slice(0, 3);
  const shown = [...list.filter((m) => m.achievedAt), ...next];
  return (
    <section {...asWritten(hindi, "rounded-[28px] border border-[#e0b94f]/40 bg-white p-5 shadow-sm sm:p-7")}>
      <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-[#6b1f1f]">
        <Award className="h-5 w-5 text-[#e47105]" aria-hidden />
        {title ?? t.milestones}
      </h3>
      <p className="mt-1 text-sm text-[#6b6b6b]">{t.milestonesText(data.rules?.milestoneBasis ?? "network")}</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {shown.map((m) => (
          <li
            key={m.id}
            className={cn(
              "flex flex-col gap-2 rounded-2xl border px-4 py-3",
              m.achievedAt ? "border-[#e0b94f] bg-gradient-to-br from-[#fff6dc] to-[#ffe9b0]" : "border-[#d4af37]/30 bg-[#fffdf8]",
            )}
          >
            <div className="flex items-center gap-2">
              {m.achievedAt ? <Sparkles className="h-4 w-4 text-[#b8860b]" aria-hidden /> : <Award className="h-4 w-4 text-[#c9b48f]" aria-hidden />}
              <span className="font-bold text-[#4a0e0e]">{milestoneName(m.name, hindi)}</span>
              <span className="ml-auto text-xs font-semibold text-[#9a7a52]">{`${m.target} ${t.people}`}</span>
            </div>
            {m.achievedAt ? (
              <p className="text-xs text-[#6b4f4f]">{`${t.reached} · ${shortDate(m.achievedAt, hindi)}`}{m.points > 0 ? ` · ${t.bonus(m.points)}` : ""}</p>
            ) : (
              <>
                <div className="h-2 overflow-hidden rounded-full bg-[#f3e6c9]" role="progressbar" aria-valuemin={0} aria-valuemax={m.target} aria-valuenow={Math.min(size, m.target)}>
                  <div className="h-full rounded-full bg-gradient-to-r from-[#f47700] to-[#ffb347]" style={{ width: `${Math.round(m.progress * 100)}%` }} />
                </div>
                <p className="text-xs text-[#6b4f4f]">
                  {t.of(Math.min(size, m.target), m.target)}
                  {m.points > 0 ? ` · ${t.bonus(m.points)}` : ""}
                </p>
              </>
            )}
            {m.benefits && <p className="text-xs text-[#6b4f4f]">{m.benefits}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Every point I was given or that was taken back, newest first. */
export function PointsHistory() {
  const { t, hindi } = useCopy(EN, HI);
  const [rows, setRows] = useState<PointsEntry[] | null>(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const say = useHindiWords(rows?.map((r) => r.relatedName) ?? [], hindi);

  const load = useCallback((before?: string) => {
    setBusy(true);
    referralApi
      .ledger(before)
      .then((next) => {
        setRows((prev) => (before && prev ? [...prev, ...next] : next));
        setMore(next.length === 50);
      })
      .catch(() => setFailed(true))
      .finally(() => setBusy(false));
  }, []);

  useEffect(() => load(), [load]);

  if (failed) return null;

  return (
    <section {...asWritten(hindi, "rounded-[28px] border border-[#e0b94f]/40 bg-white p-5 shadow-sm sm:p-7")}>
      <h3 className="font-serif text-xl font-bold text-[#6b1f1f]">{t.history}</h3>
      {!rows ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-[#8a8580]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          {t.loading}
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-4 text-sm text-[#8a8580]">{t.historyEmpty}</p>
      ) : (
        <ul className="mt-4 flex flex-col divide-y divide-[#f0dcae]">
          {rows.map((r) => (
            <li key={r.id} className={cn("flex items-center gap-3 py-3", !r.counts && "opacity-60")}>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#3e1815]">
                  {t.kind[r.kind]}
                  {r.kind === "referral" && r.level ? <span className="ml-2 rounded-full bg-[#fff1d8] px-2 py-0.5 text-[10px] text-[#e47105]">{t.levelTag(r.level)}</span> : null}
                </p>
                <p className="truncate text-xs text-[#6b4f4f]">
                  {(r.kind === "referral" || r.kind === "network") && r.relatedName ? (
                    <span key={say(r.relatedName)} className="notranslate" translate="no">{say(r.relatedName)}</span>
                  ) : r.kind === "milestone" && r.milestone ? (
                    milestoneName(r.milestone, hindi)
                  ) : (
                    r.reason
                  )}
                  {" · "}
                  {shortDate(r.createdAt, hindi)}
                </p>
                {r.status === "reversed" ? (
                  <p className="text-[11px] text-[#8b1d12]">{t.reversed}</p>
                ) : r.status === "reserved" ? (
                  <p className="text-[11px] text-[#9a5a12]">{t.reserved}</p>
                ) : r.status === "released" ? (
                  <p className="text-[11px] text-[#8a8580]">{t.released}</p>
                ) : !r.counts ? (
                  <p className="text-[11px] text-[#8a8580]">{t.notCounted}</p>
                ) : null}
              </div>
              <span className={cn("shrink-0 text-lg font-extrabold", r.points < 0 ? "text-[#8b1d12]" : "text-[#1e7b3a]", !r.counts && "line-through")}>
                {r.points > 0 ? "+" : ""}
                {r.points}
              </span>
            </li>
          ))}
        </ul>
      )}
      {more && rows && (
        <button
          type="button"
          disabled={busy}
          onClick={() => load(rows[rows.length - 1].createdAt)}
          className="mt-3 rounded-xl border border-[#e47105] px-4 py-2 text-sm font-bold text-[#e47105] disabled:opacity-60"
        >
          {t.more}
        </button>
      )}
    </section>
  );
}
