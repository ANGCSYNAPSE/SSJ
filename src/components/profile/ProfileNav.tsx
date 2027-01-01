"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type PointerEvent as ReactPointerEvent } from "react";
import { BadgeCheck, ChevronDown, HandHeart, CircleArrowUp, UsersRound, type LucideIcon } from "lucide-react";
import { Mandala } from "@/components/seva/DharmaIcons";
import { displayPersonName, useHindi } from "@/lib/hindi";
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
  "Join Team": "टीम से जुड़ें",
  "Upgrade profile": "प्रोफ़ाइल अपग्रेड करें",
  "Give seva": "सेवा दें",
  "Profile complete": "प्रोफ़ाइल पूरी",
  "Registration fee pending": "पंजीकरण शुल्क बाकी",
  "Details to add": "विवरण भरना बाकी",
  "My devotees": "मेरे भक्त",
  Devotees: "भक्त",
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
  percentNote,
  tag,
  upgrade,
  onUpgradeProfile,
  width = SIDE.initial,
  onWidth,
}: {
  groups: NavGroup<K>[];
  tab: K;
  onChoose: (key: K) => void;
  name: string;
  avatarUrl: string | null;
  percent: number;
  /** what is still left, under the bar ("Registration fee pending") */
  percentNote?: string | null;
  tag: string;
  /** The section to join a team (National ... Village): a call to it at the foot. */
  upgrade?: { key: K };
  /** Opens the list of roles to register in (artist, temple ...): a call to it at the foot. */
  onUpgradeProfile?: () => void;
  /** The panel's width; dragging its right edge changes it. */
  width?: number;
  onWidth?: (n: number) => void;
}) {
  const hindi = useHindi();
  const displayName = displayPersonName(name, hindi);
  const word = useWord();
  // one group open at a time; the group of the section on screen opens by itself
  const current = groups.find((g) => g.items.some((t) => t.key === tab))?.key ?? null;
  const [state, setState] = useState<{ at: string | null; open: string | null }>({ at: current, open: current });
  const open = state.at === current ? state.open : current;
  return (
    <aside aria-label="Profile sections" style={{ width }} className="fixed bottom-4 left-4 top-32 z-30 hidden flex-col overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-b from-pf-4d1313/95 via-pf-3a0f0f/95 to-pf-240707/95 text-white shadow-[0_24px_60px_rgb(var(--pf-3a0f0f,58_15_15)/0.35),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl lg:flex">
      <Mandala className="gs-spin-slow pointer-events-none absolute -bottom-24 -left-24 h-[330px] w-[330px] text-pf-f6dc8c/10" />
      {onWidth && <SideResizer width={width} onWidth={onWidth} />}

      {/* the person */}
      <div className="relative px-5 pb-5 pt-6">
        <div className="flex items-center gap-3.5">
          <span className="h-[52px] w-[52px] shrink-0 rounded-full bg-gradient-to-br from-pf-ffe08a via-pf-e0b94f to-pf-b8860b p-[2.5px] shadow-[0_8px_20px_rgba(0,0,0,0.4)]">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="" className="h-full w-full rounded-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center rounded-full bg-pf-fdf0d5 font-serif text-lg font-bold text-pf-7a1f1f">{initialsOf(name)}</span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span key={displayName} lang={hindi ? "hi" : undefined} className="notranslate block [overflow-wrap:anywhere] font-serif text-[17px] font-bold leading-normal" translate="no">{displayName}</span>
            {tag && <span className="mt-0.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-pf-ffd66b">{tag}</span>}
          </span>
        </div>
        {/* how much is filled; once nothing at all is left, the bar gives way to a small "complete" mark */}
        {percent >= 100 ? (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-pf-ffd66b">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
            <Label text={word("Profile complete")} />
          </p>
        ) : (
          <div className="mt-4">
            <div className="flex items-center justify-between text-[11px] font-semibold text-white/70">
              <span>{"Profile filled"}</span>
              <span className="notranslate text-pf-ffd66b" translate="no">{percent}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-gradient-to-r from-pf-f47700 to-pf-ffd04f transition-all duration-700" style={{ width: `${percent}%` }} />
            </div>
            {percentNote && <Label text={word(percentNote)} className="mt-1 block text-[10.5px] text-[#ffb8a0]" />}
          </div>
        )}
      </div>

      <span aria-hidden className="mx-5 h-px bg-gradient-to-r from-transparent via-pf-e0b94f/50 to-transparent" />

      {/* the places of the account */}
      <nav className="no-scrollbar relative flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-5">
        <p className="px-3 pb-1 text-[10.5px] font-bold uppercase tracking-[0.22em] text-pf-e0b94f/80">{"My account"}</p>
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
                className={cn("group flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition-all duration-300 hover:bg-white/10", here ? "text-white" : "text-pf-f3dfc0")}
              >
                <g.icon className={cn("h-[18px] w-[18px]", here && "text-pf-ffd66b")} aria-hidden />
                <Label text={word(g.label)} className="flex-1" />
                {!expanded && waiting ? <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#34c77b] to-[#15803d] shadow-[0_2px_6px_rgba(21,128,61,0.45)] px-1.5 text-[11px] font-bold text-white">{waiting}</span> : null}
                {!expanded && dotOf(g) && <span aria-label="Something is due" className="h-2.5 w-2.5 rounded-full border-2 border-pf-3a0f0f bg-gradient-to-br from-[#34c77b] to-[#15803d] shadow-[0_2px_6px_rgba(21,128,61,0.45)]" />}
                <ChevronDown className={cn("h-4 w-4 text-pf-e0b94f/80 transition-transform duration-300", expanded && "rotate-180")} aria-hidden />
              </button>
              {/* always on the page (only hidden), so the page translation reaches it too */}
              <div hidden={!expanded} className="ml-5 mt-1 flex-col gap-1 border-l border-pf-e0b94f/25 pl-3 [&:not([hidden])]:flex">
                {g.items.map((t) => (
                  <SideItem key={t.key} item={t} on={tab === t.key} onChoose={onChoose} word={word} small />
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      {/* the calls at the foot: three slim rows, each filled with its own colour so they stand out on the panel */}
      <div className="relative flex flex-col gap-2 px-4 pb-4 pt-2">
        {upgrade && (
          <FootTile
            onClick={() => onChoose(upgrade.key)}
            on={tab === upgrade.key}
            icon={UsersRound}
            label={word("Join Team")}
            fill="border-pf-ffe08a/80 bg-gradient-to-r from-pf-ffe08a via-pf-e0b94f to-pf-d4a017 text-pf-3e1815 shadow-[0_8px_20px_rgb(var(--pf-d4a017,212_160_23)/0.35)]"
            dot="bg-white/45 text-pf-6b1f1f"
          />
        )}
        {onUpgradeProfile && (
          <FootTile
            onClick={onUpgradeProfile}
            icon={CircleArrowUp}
            label={word("Upgrade profile")}
            fill="border-white/70 bg-gradient-to-r from-pf-fdf0d5 to-pf-f3d9a4 text-pf-6b1f1f shadow-[0_8px_20px_rgb(var(--pf-f3d9a4,243_217_164)/0.3)]"
            dot="bg-white/70 text-pf-e47105"
          />
        )}
        <FootTile
          href="/seva#give-seva"
          icon={HandHeart}
          label={word("Give seva")}
          fill="border-pf-ffb347/70 bg-gradient-to-r from-pf-f47700 to-pf-ff9417 text-white shadow-[0_8px_22px_rgb(var(--pf-f47700,244_119_0)/0.45)]"
          dot="bg-white/25 text-white"
        />
      </div>
    </aside>
  );
}

/** One of the calls at the foot of the panel: a filled row with a small round icon and its name, a light sweeping across on hover. */
function FootTile({ icon: Icon, label, fill, dot, onClick, href, on = false }: { icon: LucideIcon; label: string; fill: string; dot: string; onClick?: () => void; href?: string; on?: boolean }) {
  const body = (
    <>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-white/30 opacity-0 blur-sm transition-all duration-700 group-hover:left-full group-hover:opacity-100" />
      <span className={cn("relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-110", dot)}>
        <Icon className="h-3.5 w-3.5" aria-hidden />
      </span>
      <span translate="no" className="notranslate relative min-w-0 truncate font-serif text-[13.5px] font-bold leading-tight">
        {label}
      </span>
    </>
  );
  const frame = cn(
    "group relative flex w-full items-center gap-2.5 overflow-hidden rounded-xl border px-2.5 py-2 text-left transition-all duration-300 hover:-translate-y-0.5 hover:brightness-105",
    fill,
    on && "ring-2 ring-white/80 ring-offset-2 ring-offset-transparent",
  );
  return href ? (
    <Link href={href} className={frame}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} aria-current={on ? "page" : undefined} className={frame}>
      {body}
    </button>
  );
}

/** The panel's width: 252 to start with (as it always was), 220 to 380 when dragged, kept on this computer. */
export const SIDE = { initial: 252, min: 220, max: 380, key: "sj-profile-sidebar-width" };
const clampSide = (n: number) => Math.min(SIDE.max, Math.max(SIDE.min, Math.round(n)));

/** The panel's width and a way to change it (saved for next time). Starts at the usual width until the page has loaded. */
export function useSideWidth() {
  const [width, setWidth] = useState(SIDE.initial);
  useEffect(() => {
    try {
      const n = Number(window.localStorage.getItem(SIDE.key));
      if (Number.isFinite(n) && n > 0) setWidth(clampSide(n));
    } catch {
      /* private mode */
    }
  }, []);
  const set = useCallback((n: number) => {
    const next = clampSide(n);
    setWidth(next);
    try {
      if (next === SIDE.initial) window.localStorage.removeItem(SIDE.key);
      else window.localStorage.setItem(SIDE.key, String(next));
    } catch {
      /* private mode: kept until the page is closed */
    }
  }, []);
  return [width, set] as const;
}

/** The handle on the panel's right edge: drag it, use the arrow keys, or double-click it to go back to the usual width. */
function SideResizer({ width, onWidth }: { width: number; onWidth: (n: number) => void }) {
  const [dragging, setDragging] = useState(false);
  function start(e: ReactPointerEvent<HTMLDivElement>) {
    e.preventDefault();
    const from = e.clientX;
    const base = width;
    setDragging(true);
    const move = (ev: PointerEvent) => onWidth(base + ev.clientX - from);
    const stop = () => {
      setDragging(false);
      document.body.style.removeProperty("cursor");
      document.body.style.removeProperty("user-select");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  }
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the menu"
      aria-valuemin={SIDE.min}
      aria-valuemax={SIDE.max}
      aria-valuenow={width}
      tabIndex={0}
      title="Drag to resize · double-click to reset"
      onPointerDown={start}
      onDoubleClick={() => onWidth(SIDE.initial)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") onWidth(width - 16);
        else if (e.key === "ArrowRight") onWidth(width + 16);
        else return;
        e.preventDefault();
      }}
      className="group absolute inset-y-6 right-0 z-20 w-2.5 cursor-col-resize focus:outline-none"
    >
      <span className={cn("absolute inset-y-0 right-0.5 w-[3px] rounded-full transition-colors", dragging ? "bg-pf-ffd66b" : "bg-transparent group-hover:bg-pf-ffd66b/60 group-focus-visible:bg-pf-ffd66b")} />
    </div>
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
          ? "bg-gradient-to-r from-pf-f47700/35 via-pf-f47700/15 to-white/[0.04] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] after:absolute after:inset-y-1.5 after:right-0 after:w-[3px] after:rounded-full after:bg-pf-ff9417 after:shadow-[0_0_12px_rgb(var(--pf-ff9417,255_148_23)/0.8)]"
          : "text-pf-f3dfc0 hover:translate-x-0.5 hover:bg-white/10",
      )}
    >
      <t.icon className={cn(small ? "h-4 w-4" : "h-[18px] w-[18px]", "transition-transform duration-300", on ? "text-pf-ffb347" : "group-hover:scale-110")} aria-hidden />
      <Label text={word(t.label)} className="flex-1" />
      {t.badge ? (
        <span className={cn("flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold", on ? "bg-white text-[#15803d]" : "bg-gradient-to-br from-[#34c77b] to-[#15803d] shadow-[0_2px_6px_rgba(21,128,61,0.45)] text-white")}>{t.badge}</span>
      ) : null}
      {t.dot && <span aria-label="Fee balance due" className="h-2.5 w-2.5 rounded-full border-2 border-pf-3a0f0f bg-gradient-to-br from-[#34c77b] to-[#15803d] shadow-[0_2px_6px_rgba(21,128,61,0.45)]" />}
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
          <div key={g.key} hidden={menu !== g.key} className="mx-auto mb-2 max-h-[calc(100dvh-11rem)] max-w-[440px] flex-col gap-1 overflow-y-auto rounded-[22px] border border-pf-e0b94f/50 bg-white/95 p-2 shadow-[0_18px_40px_rgb(var(--pf-3a0f0f,58_15_15)/0.3)] backdrop-blur-xl [&:not([hidden])]:flex">
            <p className="px-3 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-pf-b8860b">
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
                  className={cn("flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-xs font-bold sm:text-sm", on ? "bg-gradient-to-r from-pf-f47700 to-pf-ff9417 text-white" : "text-pf-3e1815 active:bg-pf-fff1d8")}
                >
                  <t.icon className="h-5 w-5 shrink-0" aria-hidden />
                  <Label text={word(t.label)} className="flex-1" />
                  {t.badge ? <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#34c77b] to-[#15803d] shadow-[0_2px_6px_rgba(21,128,61,0.45)] px-1.5 text-[11px] font-bold text-white">{t.badge}</span> : null}
                  {t.dot && <span aria-label="Fee balance due" className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-[#34c77b] to-[#15803d] shadow-[0_2px_6px_rgba(21,128,61,0.45)]" />}
                </button>
              );
            })}
          </div>
        ))}
      <div className="mx-auto max-w-[440px] rounded-[26px] border border-pf-e0b94f/50 bg-white/90 shadow-[0_18px_40px_rgb(var(--pf-3a0f0f,58_15_15)/0.3)] backdrop-blur-xl">
        <div className="relative grid p-1" style={{ gridTemplateColumns: `repeat(${groups.length}, minmax(0, 1fr))` }}>
          <span
            aria-hidden
            hidden={index < 0}
            className="absolute bottom-1 left-1 top-1 rounded-2xl bg-gradient-to-br from-pf-f47700 to-pf-ff9d2e shadow-[0_8px_18px_rgb(var(--pf-f47700,244_119_0)/0.4)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.35,0.64,1)]"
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
                className="relative z-10 flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-pf-6b1f1f"
              >
                <span className="relative">
                  <g.icon className={cn("h-4 w-4 sm:h-[18px] sm:w-[18px]", on ? "text-white" : "text-pf-8a7a6a")} aria-hidden />
                  {waiting ? <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-br from-[#34c77b] to-[#15803d] shadow-[0_2px_6px_rgba(21,128,61,0.45)] px-1 text-[10px] font-bold text-white ring-2 ring-white">{waiting}</span> : null}
                  {dotOf(g) && <span aria-label="Something is due" className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-gradient-to-br from-[#34c77b] to-[#15803d] shadow-[0_2px_6px_rgba(21,128,61,0.45)]" />}
                </span>
                <Label text={word(single ? g.items[0].short : g.short)} className={cn("max-w-full [overflow-wrap:anywhere] text-center text-[9px] font-bold leading-tight sm:text-[10px]", on ? "text-white" : "text-pf-8a7a6a")} />
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
