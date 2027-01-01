"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Clock, ExternalLink, Loader2, MapPin, Navigation, Phone, Share2, ShieldCheck, X } from "lucide-react";
import ListingArt, { MotifIcon } from "@/components/directory/ListingArt";
import ListingCard, { initialsOf } from "@/components/directory/ListingCard";
import BackButton from "@/components/ui/BackButton";
import { SocialIcons } from "@/components/profile/socialLinks";
import { telHref } from "@/lib/constants";
import { KIND_LABEL, KIND_PATH, useListings, type Listing, type ListingKind } from "@/lib/listings";
import { seedOf, themeFor, type ListingTheme } from "@/lib/listingThemes";
import AdSlot from "@/components/ui/AdSlot";
import { useRoles } from "@/lib/artistLook";
import { roleIcon } from "@/lib/roleLook";

function Section({ title, theme, children }: { title: string; theme: ListingTheme; children: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-[24px] border bg-white p-6 shadow-[0_14px_34px_rgba(40,20,10,0.07)] sm:p-8" style={{ borderColor: `${theme.main}26` }}>
      <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: `linear-gradient(90deg, ${theme.main}, ${theme.glow}, transparent)` }} />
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

/** The photographs, opened large one at a time. Arrow keys move between them; Escape closes. */
export function Gallery({ photos, name }: { photos: string[]; name: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const shown = open !== null;
  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % photos.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + photos.length) % photos.length));
    };
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [shown, photos.length]);

  const round = "absolute flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#3e1815] shadow-lg hover:bg-white";
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((url, i) => (
          <button key={url} type="button" onClick={() => setOpen(i)} className={`group relative overflow-hidden rounded-2xl ${i === 0 && photos.length > 2 ? "col-span-2 row-span-2 aspect-square" : "aspect-square"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`${name}, photo ${i + 1}`} loading="lazy" width={640} height={480} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          </button>
        ))}
      </div>
      {open !== null && (
        <div role="dialog" aria-modal="true" aria-label={`Photos of ${name}`} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4" onClick={() => setOpen(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photos[open]} alt={`${name}, photo ${open + 1}`} className="max-h-[86vh] max-w-full rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
          <button type="button" aria-label="Close" onClick={() => setOpen(null)} className={`${round} right-4 top-4`}><X className="h-5 w-5" /></button>
          {photos.length > 1 && (
            <>
              <button type="button" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + photos.length) % photos.length); }} className={`${round} left-3 top-1/2 -translate-y-1/2`}><ChevronLeft className="h-5 w-5" /></button>
              <button type="button" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % photos.length); }} className={`${round} right-3 top-1/2 -translate-y-1/2`}><ChevronRight className="h-5 w-5" /></button>
            </>
          )}
        </div>
      )}
    </>
  );
}

/** The top of the page: the profile's own artwork (over its photograph, for a place), the picture in an arch, and the name. */
function Hero({ item, theme }: { item: Listing; theme: ListingTheme }) {
  // the role of this kind in the Role Manager: its icon and Hindi name
  const role = useRoles().find((r) => r.category === item.kind);
  const RoleIcon = role ? roleIcon(role.icon, role.name) : null;
  const place = item.kind === "temple" || item.kind === "dharamshala";
  const seed = seedOf(item.id);
  return (
    <header className="relative isolate overflow-hidden text-white" style={{ background: theme.deep }}>
      {place && item.image ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.image} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <span aria-hidden className="absolute inset-0 -z-10" style={{ background: `linear-gradient(105deg, ${theme.deep}f2 0%, ${theme.deep}bf 45%, ${theme.main}66 100%)` }} />
          <ListingArt theme={theme} seed={seed} veil className="absolute inset-0 -z-10 h-full w-full" />
        </>
      ) : (
        <ListingArt theme={theme} seed={seed} className="absolute inset-0 -z-10 h-full w-full" />
      )}
      <div className="mx-auto max-w-[1200px] px-5 pb-20 pt-5 sm:px-8 lg:pb-24">
        <BackButton href={KIND_PATH[item.kind]} label="Back" />
        <div className="mt-8 flex flex-col items-center gap-7 text-center md:flex-row md:items-end md:text-left lg:gap-11">
          <div className="relative shrink-0">
            <span aria-hidden className="absolute -inset-3 rounded-b-[34px] rounded-t-full border border-dashed opacity-60" style={{ borderColor: theme.gold }} />
            <div className="relative h-[280px] w-[220px] rounded-b-[28px] rounded-t-full p-[5px] shadow-[0_28px_60px_rgba(0,0,0,0.5)] lg:h-[340px] lg:w-[264px]" style={{ background: `linear-gradient(160deg, ${theme.gold}, ${theme.glow} 55%, ${theme.gold})` }}>
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt={item.name} className="h-full w-full rounded-b-[24px] rounded-t-full object-cover" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-4 rounded-b-[24px] rounded-t-full" style={{ background: `linear-gradient(170deg, ${theme.main}, ${theme.deep})`, color: theme.gold }}>
                  <MotifIcon motif={theme.motif} className="h-20 w-20" />
                  <span className="notranslate font-serif text-4xl font-bold" translate="no">{initialsOf(item.name)}</span>
                </div>
              )}
            </div>
          </div>
          <div className="min-w-0 pb-2">
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <span className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider" style={{ background: theme.gold, color: theme.deep }}>
                <MotifIcon motif={theme.motif} className="h-3.5 w-3.5" />
                {item.tag}
              </span>
              <span className="flex items-center gap-1.5 rounded-full border border-white/40 bg-black/20 px-3.5 py-1.5 text-xs font-semibold backdrop-blur">
                {RoleIcon ? <RoleIcon className="h-3.5 w-3.5" aria-hidden /> : <ShieldCheck className="h-3.5 w-3.5" aria-hidden />}
                {"Verified "}{role?.name ?? KIND_LABEL[item.kind]}
                {role?.nameHi && <span className="notranslate opacity-75" translate="no">{` · ${role.nameHi}`}</span>}
              </span>
            </div>
            <h1 className="notranslate mt-4 break-words font-serif text-4xl font-bold leading-[1.2] [text-shadow:0_4px_18px_rgba(0,0,0,0.45)] lg:text-6xl" translate="no">{item.name}</h1>
            {item.deity && <p className="mt-2 font-serif text-xl" style={{ color: theme.gold }}>{item.deity}</p>}
            {item.location && (
              <p className="mt-3 flex items-center justify-center gap-2 text-base text-white/90 md:justify-start">
                <MapPin className="h-4 w-4 shrink-0" style={{ color: theme.gold }} aria-hidden />
                {item.location}
              </p>
            )}
            <SocialIcons links={item.links} size={42} className="mt-4 justify-center md:justify-start" />
          </div>
        </div>
      </div>
      <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-8 w-full" aria-hidden>
        <path d="M0 40 V30 C 200 30 460 30 540 18 C 575 12 590 6 600 0 C 610 6 625 12 660 18 C 740 30 1000 30 1200 30 V40 Z" fill={theme.soft} />
      </svg>
    </header>
  );
}

function Profile({ item, others }: { item: Listing; others: Listing[] }) {
  const theme = themeFor(item);
  const [copied, setCopied] = useState(false);
  const performer = item.kind === "artist" || item.kind === "dancer" || item.kind === "musician";
  const aboutTitle = performer ? "About" : item.kind === "mandal" ? "Recurring events" : item.kind === "temple" ? "About the temple" : "About the stay";
  const directions = item.mapsUrl ?? (item.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.name}, ${item.address}`)}` : null);
  const photos = item.gallery;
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
      /* the visitor closed the share sheet, or copying is not allowed */
    }
  }

  return (
    <div style={{ background: theme.soft }}>
      <Hero item={item} theme={theme} />

      <div className="mx-auto grid max-w-[1200px] gap-6 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          {item.facts.length > 0 && (
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {item.facts.map((f) => (
                <div key={f.label} className="min-w-0 rounded-2xl border bg-white px-4 py-3.5 shadow-sm" style={{ borderColor: `${theme.main}26` }}>
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-[#8c7f72]">{f.label}</dt>
                  <dd className="mt-1 break-words text-[15px] font-bold" style={{ color: theme.ink }}>{f.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {item.about && (
            <Section title={aboutTitle} theme={theme}>
              <p className="whitespace-pre-line break-words font-serif text-[17px] leading-[1.85] text-[#3f2f2a]">{item.about}</p>
            </Section>
          )}

          {item.timings.length > 0 && (
            <Section title="Darshan and aarti timings" theme={theme}>
              <ul className="grid gap-3 sm:grid-cols-2">
                {item.timings.map((t) => (
                  <li key={t.label} className={`flex items-start gap-3 rounded-2xl px-4 py-3.5 ${t.label === "Aarti" ? "sm:col-span-2" : ""}`} style={{ background: theme.soft }}>
                    <Clock className="mt-0.5 h-5 w-5 shrink-0" style={{ color: theme.ink }} aria-hidden />
                    <span>
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-[#8c7f72]">{t.label}</span>
                      <span className="block whitespace-pre-line break-words text-[15px] font-semibold text-[#3e1815]">{t.value}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {item.chips.map((group) => (
            <Section key={group.title} title={group.title} theme={theme}>
              <ul className="flex flex-wrap gap-2.5">
                {group.items.map((chip) => (
                  <li key={chip} className="flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold" style={{ background: theme.soft, borderColor: `${theme.main}33`, color: theme.ink }}>
                    <span aria-hidden className="h-1.5 w-1.5 rotate-45" style={{ background: theme.main }} />
                    {chip}
                  </li>
                ))}
              </ul>
            </Section>
          ))}

          {photos.length > 0 && (
            <Section title="Photos" theme={theme}>
              <Gallery photos={photos} name={item.name} />
            </Section>
          )}

          {(item.videos.length > 0 || item.audios.length > 0) && (
            <Section title="Listen and watch" theme={theme}>
              <div className="flex flex-col gap-4">
                {item.videos.map((url) => (
                  <video key={url} src={url} controls preload="metadata" playsInline className="w-full rounded-2xl bg-black" />
                ))}
                {item.audios.map((url) => (
                  <audio key={url} src={url} controls preload="none" className="w-full" />
                ))}
              </div>
            </Section>
          )}
        </div>

        <aside className="flex flex-col gap-4 rounded-[24px] p-6 text-white shadow-[0_20px_44px_rgba(40,20,10,0.22)] lg:sticky lg:top-32" style={{ background: `linear-gradient(160deg, ${theme.main}, ${theme.deep})` }}>
          <h2 className="font-serif text-2xl font-bold" style={{ color: theme.gold }}>
            {performer ? "Invite to your event" : item.kind === "mandal" ? "Connect" : "Plan your visit"}
          </h2>
          {item.address && (
            <p className="flex items-start gap-2.5 text-sm leading-relaxed text-white/90">
              <MapPin className="mt-1 h-4 w-4 shrink-0" style={{ color: theme.gold }} aria-hidden />
              {item.address}
            </p>
          )}
          {item.phone && (
            <a href={telHref(item.phone)} className="flex items-center gap-2.5 text-base font-bold hover:underline">
              <Phone className="h-4 w-4 shrink-0" style={{ color: theme.gold }} aria-hidden />
              {item.phone}
            </a>
          )}
          {!item.phone && (
            <p className="text-sm leading-relaxed text-white/85">{"To get in touch, send us a message and the Shyam Jagat Foundation team will connect you."}</p>
          )}
          <div className="mt-1 flex flex-col gap-3">
            {directions && !performer && (
              <a href={directions} target="_blank" rel="noopener noreferrer" className={button} style={{ background: theme.gold, color: theme.deep }}>
                <Navigation className="h-4 w-4" aria-hidden />
                {"Get directions"}
              </a>
            )}
            {!item.phone && (
              <Link href="/contact" className={`${button} ${performer ? "" : "border border-white/50"}`} style={performer ? { background: theme.gold, color: theme.deep } : undefined}>
                {"Send an enquiry"}
              </Link>
            )}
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
        <section className="border-t bg-white px-5 py-14 sm:px-8" style={{ borderColor: `${theme.main}26` }}>
          <div className="mx-auto max-w-[1200px]">
            <h2 className="mb-8 text-center font-serif text-3xl font-bold" style={{ color: theme.ink }}>{"You may also like"}</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((other) => (
                <ListingCard key={other.id} item={other} />
              ))}
            </div>
          </div>
        </section>
      )}
      <AdSlot />
    </div>
  );
}

/** The page of one approved listing, found by its id among the given kinds. */
export default function ListingProfile({ id, kinds }: { id: string; kinds: readonly ListingKind[] }) {
  const { items, state, retry } = useListings(kinds);
  const item = items.find((i) => i.id === id);

  if (item) {
    const rest = items.filter((i) => i.id !== item.id);
    // The same art or kind first.
    const others = [...rest.filter((i) => i.tag === item.tag), ...rest.filter((i) => i.tag !== item.tag)].slice(0, 3);
    return <Profile key={item.id} item={item} others={others} />;
  }

  return (
    <section className="flex min-h-[420px] flex-col items-center justify-center gap-4 bg-cream-light px-6 py-16 text-center">
      {state === "loading" && <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading" />}
      {state !== "loading" && (
        <>
          <h1 className="font-serif text-3xl font-bold text-[#3e1815]">{state === "error" ? "We could not open this page" : "This listing is not available"}</h1>
          <p className="max-w-[440px] text-base text-[#595656]">
            {state === "error" ? "Please check your connection and try again." : "The link may be wrong, or the listing is no longer public."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {state === "error" && (
              <button type="button" onClick={retry} className="rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white">{"Try again"}</button>
            )}
            <BackButton href={KIND_PATH[kinds[0]]} label="Back to the list" />
          </div>
        </>
      )}
    </section>
  );
}
