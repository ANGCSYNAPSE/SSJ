"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Loader2, MapPin, Quote, Share2, ShieldCheck, Sparkles } from "lucide-react";
import ListingArt, { MotifIcon } from "@/components/directory/ListingArt";
import { initialsOf } from "@/components/directory/ListingCard";
import { Gallery } from "@/components/directory/ListingProfile";
import BackButton from "@/components/ui/BackButton";
import AdSlot from "@/components/ui/AdSlot";
import { SocialIcons } from "@/components/profile/socialLinks";
import { listingHref, useListings, type Listing } from "@/lib/listings";
import { seedOf, themeFor, type ListingTheme } from "@/lib/listingThemes";
import { FAMILIES, familyOf, type ArtFamily } from "@/lib/artForms";

const KINDS = ["artist", "dancer", "musician"] as const;

/** A few words over each art's page. */
const STAGE_LINE: Record<ArtFamily, string> = {
  singers: "A voice in Baba Shyam's darbar",
  musicians: "Melody offered at Baba's feet",
  rhythm: "The heartbeat of every jagran",
  dancers: "Devotion in every step",
  speakers: "Stories that light the way",
  visual: "Colours offered to Baba",
  other: "Art offered to Baba Shyam",
};

/**
 * The artwork that tells the art at a glance, drawn over the page's top: sound waves and notes for a singer, strings for a
 * musician, beating rings for rhythm, swirls of a skirt for a dancer, a diya's rays for a speaker, brush strokes for a painter.
 */
function Stage({ family, theme }: { family: ArtFamily; theme: ListingTheme }) {
  const c = theme.gold;
  return (
    <svg aria-hidden viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.35]">
      {family === "singers" &&
        Array.from({ length: 48 }, (_, i) => {
          const h = 30 + Math.abs(Math.sin(i * 0.55)) * 160 + (i % 5) * 8;
          return <rect key={i} x={620 + i * 12} y={400 - h} width="5" height={h} rx="2.5" fill={c} opacity={0.35 + (i % 4) * 0.12} />;
        })}
      {family === "singers" &&
        [[700, 120], [860, 70], [1020, 140], [1120, 60]].map(([x, y], i) => (
          <text key={i} x={x} y={y} fill={c} fontSize={40 + i * 6} opacity="0.7">
            {i % 2 ? "♫" : "♪"}
          </text>
        ))}
      {family === "musicians" &&
        Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M560 ${120 + i * 40} C 760 ${60 + i * 40}, 960 ${200 + i * 40}, 1200 ${110 + i * 40}`} stroke={c} strokeWidth={1.2 + (i % 3) * 0.6} fill="none" opacity={0.4 + (i % 3) * 0.15} />
        ))}
      {family === "rhythm" &&
        [60, 110, 160, 210, 260].map((r, i) => <circle key={r} cx="930" cy="260" r={r} stroke={c} strokeWidth={2 - i * 0.25} fill="none" strokeDasharray={i % 2 ? "6 8" : undefined} opacity={0.75 - i * 0.12} />)}
      {family === "dancers" &&
        Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M930 260 m -${40 + i * 26} 0 a ${40 + i * 26} ${18 + i * 12} ${i * 18} 1 0 ${80 + i * 52} 0`} stroke={c} strokeWidth="1.4" fill="none" opacity={0.7 - i * 0.06} />
        ))}
      {family === "speakers" &&
        Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          return <line key={i} x1={930 + Math.cos(a) * 70} y1={260 + Math.sin(a) * 70} x2={930 + Math.cos(a) * (180 + (i % 3) * 40)} y2={260 + Math.sin(a) * (180 + (i % 3) * 40)} stroke={c} strokeWidth="1.5" opacity="0.55" />;
        })}
      {family === "visual" &&
        [0, 1, 2, 3].map((i) => <path key={i} d={`M${600 + i * 60} ${420 - i * 30} C ${760 + i * 40} ${300 - i * 50}, ${900 + i * 30} ${380 - i * 40}, ${1180} ${180 - i * 30}`} stroke={i % 2 ? theme.glow : c} strokeWidth={14 - i * 2} strokeLinecap="round" fill="none" opacity="0.45" />)}
    </svg>
  );
}

function Panel({ title, theme, children }: { title: string; theme: ListingTheme; children: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-[26px] bg-white p-6 shadow-[0_14px_34px_rgba(40,20,10,0.07)] ring-1 ring-black/5 sm:p-8">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: `linear-gradient(180deg, ${theme.main}, ${theme.glow})` }} />
      <h2 className="flex items-center gap-3 font-serif text-2xl font-bold" style={{ color: theme.ink }}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: theme.soft }}>
          <MotifIcon motif={theme.motif} className="h-5 w-5" />
        </span>
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Profile({ item, others }: { item: Listing; others: Listing[] }) {
  const theme = themeFor(item);
  const family = familyOf(item);
  const [copied, setCopied] = useState(false);
  const button = "flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold transition-transform hover:-translate-y-0.5";

  useEffect(() => {
    const before = document.title;
    document.title = `${item.name} | Shyam Jagat Foundation`;
    return () => {
      document.title = before;
    };
  }, [item.name]);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share({ title: item.name, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the share sheet was closed */
    }
  }

  return (
    <div style={{ background: theme.soft }}>
      <header className="relative isolate overflow-hidden text-white" style={{ background: theme.deep }}>
        <ListingArt theme={theme} seed={seedOf(item.id)} className="absolute inset-0 -z-20 h-full w-full" />
        <span aria-hidden className="absolute inset-0 -z-10" style={{ background: `radial-gradient(circle at 75% 45%, ${theme.glow}55, transparent 55%), linear-gradient(100deg, ${theme.deep}f0 0%, ${theme.deep}b3 50%, transparent 100%)` }} />
        <Stage family={family} theme={theme} />
        <div className="mx-auto max-w-[1200px] px-5 pb-24 pt-5 sm:px-8">
          <BackButton href="/artists" label="All artists" />
          <div className="mt-8 flex flex-col items-center gap-8 text-center md:flex-row md:items-center md:text-left lg:gap-14">
            <div className="relative shrink-0">
              <span aria-hidden className="absolute -inset-4 animate-[spin_40s_linear_infinite] rounded-full border border-dashed opacity-50" style={{ borderColor: theme.gold }} />
              <div className="relative h-[300px] w-[240px] rounded-b-[30px] rounded-t-full p-[5px] shadow-[0_30px_70px_rgba(0,0,0,0.55)] lg:h-[350px] lg:w-[280px]" style={{ background: `linear-gradient(160deg, ${theme.gold}, ${theme.glow} 55%, ${theme.gold})` }}>
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image} alt={item.name} className="h-full w-full rounded-b-[26px] rounded-t-full object-cover" />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-4 rounded-b-[26px] rounded-t-full" style={{ background: `linear-gradient(170deg, ${theme.main}, ${theme.deep})`, color: theme.gold }}>
                    <MotifIcon motif={theme.motif} className="h-20 w-20" />
                    <span className="notranslate font-serif text-4xl font-bold" translate="no">
                      {initialsOf(item.name)}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="min-w-0">
              <p className="flex items-center justify-center gap-2 text-sm font-semibold md:justify-start" style={{ color: theme.gold }}>
                <Sparkles className="h-4 w-4" aria-hidden />
                {STAGE_LINE[family]}
              </p>
              <h1 className="notranslate mt-3 break-words font-serif text-4xl font-bold leading-[1.15] [text-shadow:0_4px_18px_rgba(0,0,0,0.45)] lg:text-6xl" translate="no">
                {item.name}
              </h1>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 md:justify-start">
                <span className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider" style={{ background: theme.gold, color: theme.deep }}>
                  <MotifIcon motif={theme.motif} className="h-3.5 w-3.5" />
                  {item.tag}
                </span>
                {item.badge && <span className="rounded-full border border-white/40 bg-black/20 px-3.5 py-1.5 text-xs font-semibold backdrop-blur">{item.badge}</span>}
                <span className="flex items-center gap-1.5 rounded-full border border-white/40 bg-black/20 px-3.5 py-1.5 text-xs font-semibold backdrop-blur">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                  {"Listed by Shyam Jagat"}
                </span>
              </div>
              {item.location && (
                <p className="mt-4 flex items-center justify-center gap-2 text-base text-white/90 md:justify-start">
                  <MapPin className="h-4 w-4 shrink-0" style={{ color: theme.gold }} aria-hidden />
                  {item.location}
                </p>
              )}
              <SocialIcons links={item.links} size={40} className="mt-5 justify-center md:justify-start" />
            </div>
          </div>
        </div>
        <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-8 w-full" aria-hidden>
          <path d="M0 40 V30 C 200 30 460 30 540 18 C 575 12 590 6 600 0 C 610 6 625 12 660 18 C 740 30 1000 30 1200 30 V40 Z" fill={theme.soft} />
        </svg>
      </header>

      <div className="mx-auto grid max-w-[1200px] gap-6 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          {!!item.bookings?.length && (
            <section className="rounded-2xl border border-orange-200 bg-white p-5">
              <h2 className="font-serif text-xl font-bold text-[#701e1b]">Booked dates · IST</h2>
              <ul className="mt-3 max-h-64 divide-y divide-orange-100 overflow-auto">
                {item.bookings.map((slot,i) => (
                  <li key={i} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                    <strong>{new Date(slot.date + "T12:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</strong>
                    <span className="rounded-full bg-red-50 px-3 text-red-800">Booked · {slot.start} – {slot.end}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {item.facts.length > 0 && (
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {item.facts.map((f) => (
                <div key={f.label} className="min-w-0 rounded-2xl bg-white px-4 py-3.5 shadow-sm ring-1 ring-black/5">
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-[#8c7f72]">{f.label}</dt>
                  <dd className="mt-1 break-words text-[15px] font-bold" style={{ color: theme.ink }}>
                    {f.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {item.about && (
            <Panel title="Their journey" theme={theme}>
              <div className="relative">
                <Quote className="absolute -left-1 -top-1 h-8 w-8 opacity-15" style={{ color: theme.main }} aria-hidden />
                <p className="whitespace-pre-line break-words pl-8 font-serif text-[17px] leading-[1.85] text-[#3f2f2a]">{item.about}</p>
              </div>
            </Panel>
          )}

          {item.gallery.length > 0 && (
            <Panel title="Gallery" theme={theme}>
              <Gallery photos={item.gallery} name={item.name} />
            </Panel>
          )}

          {(item.videos.length > 0 || item.audios.length > 0) && (
            <Panel title={family === "dancers" ? "Watch them perform" : "Listen and watch"} theme={theme}>
              <div className="flex flex-col gap-4">
                {item.videos.map((url) => (
                  <video key={url} src={url} controls preload="metadata" playsInline className="w-full rounded-2xl bg-black" />
                ))}
                {item.audios.map((url) => (
                  <audio key={url} src={url} controls preload="none" className="w-full" />
                ))}
              </div>
            </Panel>
          )}

          {item.chips.map((group) => (
            <Panel key={group.title} title={group.title} theme={theme}>
              <ul className="flex flex-wrap gap-2.5">
                {group.items.map((chip) => (
                  <li key={chip} className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold" style={{ background: theme.soft, color: theme.ink }}>
                    <span aria-hidden className="h-1.5 w-1.5 rotate-45" style={{ background: theme.main }} />
                    {chip}
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>

        {/* no phone, email or address here: the team connects every enquiry */}
        <aside className="flex flex-col gap-4 rounded-[26px] p-6 text-white shadow-[0_20px_44px_rgba(40,20,10,0.22)] lg:sticky lg:top-32" style={{ background: `linear-gradient(160deg, ${theme.main}, ${theme.deep})` }}>
          <h2 className="font-serif text-2xl font-bold" style={{ color: theme.gold }}>
            {"Invite to your event"}
          </h2>
          <p className="text-sm leading-relaxed text-white/85">{"Send us a message and the Shyam Jagat Foundation team will connect you."}</p>
          <div className="mt-1 flex flex-col gap-3">
            <Link href="/contact" className={button} style={{ background: theme.gold, color: theme.deep }}>
              {"Send an enquiry"}
            </Link>
            {item.portfolioUrl && (
              <a href={item.portfolioUrl} target="_blank" rel="noopener noreferrer nofollow" className={`${button} border border-white/50`}>
                <ExternalLink className="h-4 w-4" aria-hidden />
                {"See their work"}
              </a>
            )}
            <button type="button" onClick={share} className={`${button} border border-white/50`}>
              <Share2 className="h-4 w-4" aria-hidden />
              <span key={String(copied)}>{copied ? "Link copied" : "Share this page"}</span>
            </button>
          </div>
        </aside>
      </div>

      {others.length > 0 && (
        <section className="bg-white px-5 py-14 sm:px-8">
          <div className="mx-auto max-w-[1200px]">
            <h2 className="mb-8 text-center font-serif text-3xl font-bold" style={{ color: theme.ink }}>
              {`More ${FAMILIES[family].title.toLowerCase()}`}
            </h2>
            <div className="grid gap-5 sm:grid-cols-3">
              {others.map((o) => {
                const t = themeFor(o);
                return (
                  <Link key={o.id} href={listingHref(o)} className="group flex items-center gap-4 rounded-2xl p-4 ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-lg" style={{ background: t.soft }}>
                    <span className="h-16 w-16 shrink-0 overflow-hidden rounded-full p-[3px]" style={{ background: `linear-gradient(160deg, ${t.gold}, ${t.main})` }}>
                      {o.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={o.image} alt="" className="h-full w-full rounded-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center rounded-full font-serif font-bold text-white" style={{ background: t.deep }}>
                          {initialsOf(o.name)}
                        </span>
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="notranslate block truncate font-serif text-lg font-bold text-[#3e1815]" translate="no">
                        {o.name}
                      </span>
                      <span className="block truncate text-xs font-semibold" style={{ color: t.ink }}>
                        {o.tag}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}
      <AdSlot />
    </div>
  );
}

/** One artist's page, found by id among the approved artists, dancers and musicians. */
export default function ArtistProfile({ id }: { id: string }) {
  const { items, state, retry } = useListings(KINDS);
  const item = items.find((i) => i.id === id);

  if (item) {
    const family = familyOf(item);
    const rest = items.filter((i) => i.id !== item.id);
    const others = [...rest.filter((i) => familyOf(i) === family), ...rest.filter((i) => familyOf(i) !== family)].slice(0, 3);
    return <Profile key={item.id} item={item} others={others} />;
  }

  return (
    <section className="flex min-h-[420px] flex-col items-center justify-center gap-4 bg-cream-light px-6 py-16 text-center">
      {state === "loading" ? (
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading" />
      ) : (
        <>
          <h1 className="font-serif text-3xl font-bold text-[#3e1815]">{state === "error" ? "We could not open this page" : "This artist is not listed"}</h1>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {state === "error" && (
              <button type="button" onClick={retry} className="rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white">
                {"Try again"}
              </button>
            )}
            <BackButton href="/artists" label="All artists" />
          </div>
        </>
      )}
    </section>
  );
}
