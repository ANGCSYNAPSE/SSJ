"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, Crown, HandHeart, type LucideIcon } from "lucide-react";
import { Mandala } from "@/components/seva/DharmaIcons";
import { useHindi, useHindiWords } from "@/lib/hindi";
import { cn } from "@/lib/utils";

export type NavTab<K extends string = string> = { key: K; label: string; short: string; icon: LucideIcon; badge?: number; dot?: boolean };

/** Sections grouped under one heading. A group of one section is shown as that section itself. */
export type NavGroup<K extends string = string> = { key: string; label: string; short: string; icon: LucideIcon; items: NavTab<K>[] };

/**
 * The menu's own Hindi words. Lists that open later are hidden when the page is translated, so the translation would miss
 * them: the menu says its words itself, and the translation leaves them alone (notranslate).
 */
const HI: Record<string, string> = {
  Overview: "अवलोकन",
  "Personal information": "व्यक्तिगत जानकारी",
  "Account settings": "खाता सेटिंग",
  "My events": "मेरे कार्यक्रम",
  "My seva activities": "मेरी सेवा गतिविधियाँ",
  "Reviews & feedback": "समीक्षाएँ और प्रतिक्रिया",
  "My membership": "मेरी सदस्यता",
  "My card": "मेरा कार्ड",
  "My team & designation": "मेरी टीम और पदनाम",
  "My certificates": "मेरे प्रमाणपत्र",
  "My referrals": "मेरे रेफ़रल",
  "My referrals & connections": "मेरे रेफ़रल और जुड़ाव",
  Network: "नेटवर्क",
  "Points & rewards": "अंक और पुरस्कार",
  "Payment history": "भुगतान इतिहास",
  Notifications: "सूचनाएँ",
  "My details": "मेरे विवरण",
  "My activities": "मेरी गतिविधियाँ",
  "Membership & team": "सदस्यता और टीम",
  "Rewards & payments": "पुरस्कार और भुगतान",
  Settings: "सेटिंग",
  "My details ": "मेरे विवरण",
  Details: "विवरण",
  Activities: "गतिविधियाँ",
  Membership: "सदस्यता",
  Rewards: "पुरस्कार",
  Alerts: "सूचनाएँ",
  Card: "कार्ड",
  "Upgrade membership": "सदस्यता अपग्रेड करें",
  Upgrade: "अपग्रेड",
  "My members": "मेरे सदस्य",
  Members: "सदस्य",
  Now: "अभी",
  "National, State, District and more": "राष्ट्रीय, प्रदेश, जिला और भी",
};
function useWord() {
  const hindi = useHindi();
  return (english: string) => (hindi ? (HI[english] ?? english) : english);
}
/** A label in the reader's language, kept out of the page translation. */
const Label = ({ text, className }: { text: string; className?: string }) => (
  <span translate="no" className={cn("notranslate", className)}>
    {text}
  </span>
);

/** What a closed group still has to say: the messages waiting in it, and whether something is due. */
const badgeOf = <K extends string>(g: NavGroup<K>) => g.items.reduce((n, t) => n + (t.badge ?? 0), 0);
const dotOf = <K extends string>(g: NavGroup<K>) => g.items.some((t) => t.dot);

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/**
 * The navigation of the profile on a computer: a deep maroon panel down the left side with the person at the top (photo, name,
 * how much of the profile is filled), the four places of the account under it, and the round "give seva" call at the foot. On a
 * phone it is replaced by ProfileBottomNav.
 */
export function ProfileSidebar<K extends string>({
  groups,
  tab,
  onChoose,
  name,
  avatarUrl,
  percent,
  tag,
  upgrade,
}: {
  groups: NavGroup<K>[];
  tab: K;
  onChoose: (key: K) => void;
  name: string;
  avatarUrl: string | null;
  percent: number;
  tag: string;
  /** The section with the member upgrade (National ... Village member): a call to it at the foot, with the level held now. */
  upgrade?: { key: K; level?: string | null };
}) {
  const hindi = useHindi();
  const say = useHindiWords([name], hindi);
  const displayName = say(name);
  const word = useWord();
  // one group open at a time; the group of the section on screen opens by itself
  const current = groups.find((g) => g.items.some((t) => t.key === tab))?.key ?? null;
  const [state, setState] = useState<{ at: string | null; open: string | null }>({ at: current, open: current });
  const open = state.at === current ? state.open : current;
  return (
    <aside aria-label="Profile sections" className="fixed bottom-4 left-4 top-32 z-30 hidden w-[252px] flex-col overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-b from-[#4d1313]/95 via-[#3a0f0f]/95 to-[#240707]/95 text-white shadow-[0_24px_60px_rgba(58,15,15,0.35),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl lg:flex">
      <Mandala className="gs-spin-slow pointer-events-none absolute -bottom-24 -left-24 h-[330px] w-[330px] text-[#f6dc8c]/10" />

      {/* the person */}
      <div className="relative px-5 pb-5 pt-6">
        <div className="flex items-center gap-3.5">
          <span className="h-[52px] w-[52px] shrink-0 rounded-full bg-gradient-to-br from-[#ffe08a] via-[#e0b94f] to-[#b8860b] p-[2.5px] shadow-[0_8px_20px_rgba(0,0,0,0.4)]">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="" className="h-full w-full rounded-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center rounded-full bg-[#fdf0d5] font-serif text-lg font-bold text-[#7a1f1f]">{initialsOf(name)}</span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span key={displayName} lang={hindi ? "hi" : undefined} className="notranslate block [overflow-wrap:anywhere] font-serif text-[17px] font-bold leading-normal" translate="no">{displayName}</span>
            <span className="mt-0.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ffd66b]">{tag}</span>
          </span>
        </div>
        <div className="mt-4">
          <div className="flex items-center justify-between text-[11px] font-semibold text-white/70">
            <span>{"Profile filled"}</span>
            <span className="notranslate text-[#ffd66b]" translate="no">{percent}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-gradient-to-r from-[#f47700] to-[#ffd04f] transition-all duration-700" style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>

      <span aria-hidden className="mx-5 h-px bg-gradient-to-r from-transparent via-[#e0b94f]/50 to-transparent" />

      {/* the places of the account */}
      <nav className="no-scrollbar relative flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-5">
        <p className="px-3 pb-1 text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#e0b94f]/80">{"My account"}</p>
        {groups.map((g) => {
          // a group of one section is that section
          if (g.items.length === 1) return <SideItem key={g.key} item={g.items[0]} on={tab === g.items[0].key} onChoose={onChoose} word={word} />;
          const expanded = open === g.key;
          const here = current === g.key;
          const waiting = badgeOf(g);
          return (
            <div key={g.key}>
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setState({ at: current, open: expanded ? null : g.key })}
                className={cn("group flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition-all duration-300 hover:bg-white/10", here ? "text-white" : "text-[#f3dfc0]")}
              >
                <g.icon className={cn("h-[18px] w-[18px]", here && "text-[#ffd66b]")} aria-hidden />
                <Label text={word(g.label)} className="flex-1" />
                {!expanded && waiting ? <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{waiting}</span> : null}
                {!expanded && dotOf(g) && <span aria-label="Something is due" className="h-2.5 w-2.5 rounded-full border-2 border-[#3a0f0f] bg-red-500" />}
                <ChevronDown className={cn("h-4 w-4 text-[#e0b94f]/80 transition-transform duration-300", expanded && "rotate-180")} aria-hidden />
              </button>
              {/* always on the page (only hidden), so the page translation reaches it too */}
              <div hidden={!expanded} className="ml-5 mt-1 flex-col gap-1 border-l border-[#e0b94f]/25 pl-3 [&:not([hidden])]:flex">
                {g.items.map((t) => (
                  <SideItem key={t.key} item={t} on={tab === t.key} onChoose={onChoose} word={word} small />
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      {/* the calls at the foot */}
      <div className="relative flex flex-col gap-2 px-4 pb-4 pt-2">
        {upgrade && (
          <button
            type="button"
            onClick={() => onChoose(upgrade.key)}
            aria-current={tab === upgrade.key ? "page" : undefined}
            className={cn(
              "group flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left backdrop-blur transition-all duration-300 hover:-translate-y-0.5",
              tab === upgrade.key ? "border-[#ffd66b] bg-[#ffd66b]/20" : "border-[#e0b94f]/50 bg-gradient-to-r from-[#ffd66b]/15 to-white/5 hover:bg-white/15",
            )}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ffe08a] to-[#d4a017] text-[#6b1f1f] shadow-[0_6px_14px_rgba(212,160,23,0.4)]">
              <Crown className="h-4 w-4" aria-hidden />
            </span>
            <span className="min-w-0 leading-tight">
              <Label text={word("Upgrade membership")} className="block font-serif text-[14px] font-bold" />
              <span className="block truncate text-[10.5px] text-white/70">{upgrade.level ? `${word("Now")}: ${upgrade.level}` : word("National, State, District and more")}</span>
            </span>
          </button>
        )}
        <Link href="/seva#give-seva" className="group flex items-center gap-2.5 rounded-xl border border-[#e0b94f]/50 bg-white/10 px-3 py-2 backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/15">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f47700] to-[#ff9417] shadow-[0_6px_14px_rgba(244,119,0,0.45)]">
            <HandHeart className="h-4 w-4" aria-hidden />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block font-serif text-[14px] font-bold">{"Give seva"}</span>
            <span className="block truncate text-[10.5px] text-white/70">{"Food, cows, children and more"}</span>
          </span>
        </Link>
      </div>
    </aside>
  );
}

function SideItem<K extends string>({ item: t, on, onChoose, word, small = false }: { item: NavTab<K>; on: boolean; onChoose: (key: K) => void; word: (s: string) => string; small?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => onChoose(t.key)}
      aria-current={on ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl text-left font-semibold transition-all duration-300",
        small ? "px-3 py-2.5 text-[13px]" : "px-3.5 py-3 text-sm",
        on
          ? "bg-gradient-to-r from-[#f47700]/35 via-[#f47700]/15 to-white/[0.04] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] after:absolute after:inset-y-1.5 after:right-0 after:w-[3px] after:rounded-full after:bg-[#ff9417] after:shadow-[0_0_12px_rgba(255,148,23,0.8)]"
          : "text-[#f3dfc0] hover:translate-x-0.5 hover:bg-white/10",
      )}
    >
      <t.icon className={cn(small ? "h-4 w-4" : "h-[18px] w-[18px]", "transition-transform duration-300", on ? "text-[#ffb347]" : "group-hover:scale-110")} aria-hidden />
      <Label text={word(t.label)} className="flex-1" />
      {t.badge ? (
        <span className={cn("flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold", on ? "bg-[#ff9417] text-white" : "bg-red-500 text-white")}>{t.badge}</span>
      ) : null}
      {t.dot && <span aria-label="Fee balance due" className="h-2.5 w-2.5 rounded-full border-2 border-[#3a0f0f] bg-red-500" />}
    </button>
  );
}

/**
 * The navigation of the profile on a phone: a floating bar near the foot of the screen, rounded and frosted, with a saffron
 * pill that slides to the place you choose.
 */
export function ProfileBottomNav<K extends string>({ groups, tab, onChoose }: { groups: NavGroup<K>[]; tab: K; onChoose: (key: K) => void }) {
  // one button per group; a group of several sections opens a small list above the bar
  const index = groups.findIndex((g) => g.items.some((t) => t.key === tab));
  const [menu, setMenu] = useState<string | null>(null);
  const opened = groups.find((g) => g.key === menu);
  const word = useWord();
  useEffect(() => setMenu(null), [tab]);
  return (
    <nav aria-label="Profile sections" className="fixed inset-x-2 bottom-2 z-40 lg:hidden" style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
      {opened && <button type="button" aria-label="Close" onClick={() => setMenu(null)} className="fixed inset-0 -z-10 cursor-default bg-black/10" />}
      {/* every group's list is on the page (only hidden), so the page translation reaches it too */}
      {groups
        .filter((g) => g.items.length > 1)
        .map((g) => (
          <div key={g.key} hidden={menu !== g.key} className="mx-auto mb-2 max-h-[calc(100dvh-11rem)] max-w-[440px] flex-col gap-1 overflow-y-auto rounded-[22px] border border-[#e0b94f]/50 bg-white/95 p-2 shadow-[0_18px_40px_rgba(58,15,15,0.3)] backdrop-blur-xl [&:not([hidden])]:flex">
            <p className="px-3 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#b8860b]">
              <Label text={word(g.label)} />
            </p>
            {g.items.map((t) => {
              const on = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setMenu(null);
                    onChoose(t.key);
                  }}
                  aria-current={on ? "page" : undefined}
                  className={cn("flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-xs font-bold sm:text-sm", on ? "bg-gradient-to-r from-[#f47700] to-[#ff9417] text-white" : "text-[#3e1815] active:bg-[#fff1d8]")}
                >
                  <t.icon className="h-5 w-5 shrink-0" aria-hidden />
                  <Label text={word(t.label)} className="flex-1" />
                  {t.badge ? <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{t.badge}</span> : null}
                  {t.dot && <span aria-label="Fee balance due" className="h-2.5 w-2.5 rounded-full bg-red-500" />}
                </button>
              );
            })}
          </div>
        ))}
      <div className="mx-auto max-w-[440px] rounded-[26px] border border-[#e0b94f]/50 bg-white/90 shadow-[0_18px_40px_rgba(58,15,15,0.3)] backdrop-blur-xl">
        <div className="relative grid p-1" style={{ gridTemplateColumns: `repeat(${groups.length}, minmax(0, 1fr))` }}>
          <span
            aria-hidden
            hidden={index < 0}
            className="absolute bottom-1 left-1 top-1 rounded-2xl bg-gradient-to-br from-[#f47700] to-[#ff9d2e] shadow-[0_8px_18px_rgba(244,119,0,0.4)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.35,0.64,1)]"
            style={{ width: `calc((100% - 0.5rem) / ${groups.length})`, transform: `translateX(${index * 100}%)` }}
          />
          {groups.map((g, i) => {
            const on = i === index;
            const single = g.items.length === 1;
            const waiting = badgeOf(g);
            return (
              <button
                key={g.key}
                type="button"
                onClick={() => (single ? onChoose(g.items[0].key) : setMenu(menu === g.key ? null : g.key))}
                aria-current={on ? "page" : undefined}
                aria-expanded={single ? undefined : menu === g.key}
                className="relative z-10 flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-maroon"
              >
                <span className="relative">
                  <g.icon className={cn("h-4 w-4 sm:h-[18px] sm:w-[18px]", on ? "text-white" : "text-[#8a7a6a]")} aria-hidden />
                  {waiting ? <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">{waiting}</span> : null}
                  {dotOf(g) && <span aria-label="Something is due" className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-red-500" />}
                </span>
                <Label text={word(single ? g.items[0].short : g.short)} className={cn("max-w-full [overflow-wrap:anywhere] text-center text-[9px] font-bold leading-tight sm:text-[10px]", on ? "text-white" : "text-[#8a7a6a]")} />
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
