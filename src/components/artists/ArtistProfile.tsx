"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, ArrowUpRight, BadgeCheck, Bookmark, Heart, CalendarDays, ChevronRight, ExternalLink, Facebook, Globe, Linkedin, Loader2, MapPin, Music2, Share2, Twitter, X,
} from "lucide-react";
import { initialsOf } from "@/components/directory/ListingCard";
import { Countdown, VideoTile } from "@/components/artists/ArtistMedia";
import { BrandMark } from "@/components/artists/BrandMark";
import BackButton from "@/components/ui/BackButton";
import AdSlot from "@/components/ui/AdSlot";
import { filledLinks } from "@/components/profile/socialLinks";
import { request } from "@/lib/api";
import { useArtistLikes } from "@/lib/artistLikes";
import { dayLabel, kindsOf, lookOf, tint, useRoles, type ArtistLook } from "@/lib/artistLook";
import { isUpcoming, listingHref, useListings, videoOf, worksOf, type BookingQuestion, type Listing, type PublicShowcase } from "@/lib/listings";
import { cn } from "@/lib/utils";

const KINDS = ["artist", "dancer", "musician"] as const;

type ShowEvent = PublicShowcase["events"][number];

/** The name to call someone by: their first name after any title (Dr., Shri, Pt. …). */
export const firstName = (name: string) => name.split(/\s+/).find((w) => !/^(dr|shri|sri|smt|mr|mrs|ms|pt|pandit|prof|sant|acharya|kumari|km)\.?$/i.test(w)) ?? name;

/* The design's pieces, as its stylesheet has them. */
const card = "rounded-3xl bg-white px-8 py-6 shadow-[0_3px_12px_#20203308] max-[680px]:p-4";
const heading = "text-[24px] font-bold tracking-[-0.9px] max-[680px]:text-[21px]";
const head = "mb-4 flex h-10 items-center justify-between gap-2";
const item = "flex w-full items-center justify-start gap-4 py-4 text-left text-[17px] transition-opacity duration-[180ms] hover:opacity-[0.68] [&+&]:border-t [&+&]:border-[#eee] last:pb-[3px] max-[680px]:gap-2 max-[680px]:text-[15px]";
const small = "mt-[3px] block text-[14px] font-normal text-[#73747d] max-[680px]:text-[12px]";
const circle = "flex h-10 w-10 items-center justify-center rounded-full bg-white transition-opacity duration-[180ms] hover:opacity-[0.68]";
const dark = "flex items-center justify-center gap-2 rounded-full bg-[#19191b] px-8 py-4 text-[16px] font-semibold text-white transition-opacity duration-[180ms] hover:opacity-[0.68]";
const field = "mt-1 block w-full rounded-[10px] border border-[#ccc] p-[11px] font-[inherit] text-[15px] focus:border-[#19191b] focus:outline-none";

/** A window over the page, like the design's dialogs: white, rounded, with a round close button. */
export function Dialog({ open, onClose, wide, children }: { open: boolean; onClose: () => void; wide?: boolean | "xl"; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cn("font-dm rounded-[26px] border-0 bg-white text-[#19191b] backdrop:bg-[#111111]/60", wide === "xl" ? "w-[min(1060px,96%)] p-1.5" : wide ? "w-[min(800px,95%)] p-1.5" : "w-[min(430px,94%)] px-[30px] py-[26px]")}
    >
      {open && children}
      <button type="button" onClick={onClose} title="Close" aria-label="Close" className={cn(circle, "absolute right-2.5 top-2.5")}>
        <X className="h-[18px] w-[18px]" strokeWidth={1.8} />
      </button>
    </dialog>
  );
}

/** What their Book button says: their own words, else "Book <first name>". */
export const bookLabelOf = (item: Pick<Listing, "name" | "bookingLabel">) => item.bookingLabel?.trim() || `Book ${firstName(item.name)}`;

/**
 * The Book form visitors fill in: name, phone, email, the event's date and place, then the artist's own questions. On the
 * page it sends; in the artist's editor (`onSubmit` left out) it only shows what visitors will see.
 */
export function BookingForm({ title, first, questions, onSubmit, sending = false }: { title: string; first: string; questions: BookingQuestion[]; onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void; sending?: boolean }) {
  const today = new Date().toLocaleDateString("sv-SE");
  return (
    <>
      <h2 className={heading}>{title}</h2>
      <p className="mt-1.5 text-[14px] text-[#73747d]">{`Your request goes to ${first}. They will call or write to you.`}</p>
      <form onSubmit={onSubmit ?? ((e) => e.preventDefault())} className={cn("mt-5 grid gap-3.5 pr-1", onSubmit && "max-h-[62vh] overflow-y-auto")}>
        <label className="font-semibold">
          {"Your name"}
          <input name="name" required minLength={2} maxLength={100} autoComplete="name" className={field} />
        </label>
        <div className="grid grid-cols-2 gap-3 max-[420px]:grid-cols-1">
          <label className="font-semibold">
            {"Phone number"}
            <input type="tel" name="phone" required pattern="[+0-9][0-9 \-]{6,18}" maxLength={20} autoComplete="tel" className={field} />
          </label>
          <label className="font-semibold">
            {"Email "}
            <span className="text-[13px] font-normal text-[#8a8b94]">{"(optional)"}</span>
            <input type="email" name="email" maxLength={200} autoComplete="email" className={field} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3 max-[420px]:grid-cols-1">
          <label className="font-semibold">
            {"Event date"}
            <input type="date" name="date" required min={today} className={field} />
          </label>
          <label className="font-semibold">
            {"City or venue"}
            <input name="place" required minLength={2} maxLength={200} className={field} />
          </label>
        </div>
        {questions.map((q, i) => {
          const title = (
            <>
              {q.label || "Your question"}
              {!q.required && <span className="ml-1 text-[13px] font-normal text-[#8a8b94]">{"(optional)"}</span>}
              {q.hint && <span className="mt-0.5 block text-[13px] font-normal text-[#73747d]">{q.hint}</span>}
            </>
          );
          const options = (q.options ?? []).filter((o) => o.trim());
          // tick boxes, or yes or no: a set of boxes to tick, each its own line
          if (q.type === "multi" || q.type === "yesno" || (q.type === "choice" && options.length <= 8)) {
            const multi = q.type === "multi";
            return (
              <fieldset key={`${q.label}${i}`} className="min-w-0">
                <legend className="font-semibold">{title}</legend>
                <div className={cn("mt-2 flex flex-wrap gap-2", options.length > 4 && "grid grid-cols-2 max-[420px]:grid-cols-1")}>
                  {(q.type === "yesno" ? ["Yes", "No"] : options).map((o) => (
                    <label key={o} className="flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#ccc] px-3 py-2 text-[14px] font-medium transition-colors has-[:checked]:border-[#19191b] has-[:checked]:bg-[#f4f4f6]">
                      <input type={multi ? "checkbox" : "radio"} name={`q${i}`} value={o} required={!multi && q.required} className="h-4 w-4 shrink-0 accent-[#19191b]" />
                      {o}
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          }
          return (
            <label key={`${q.label}${i}`} className="font-semibold">
              {title}
              {q.type === "long" ? (
                <textarea name={`q${i}`} required={q.required} maxLength={600} className={cn(field, "min-h-[80px]")} />
              ) : q.type === "choice" ? (
                <select name={`q${i}`} required={q.required} defaultValue="" className={field}>
                  <option value="" disabled={q.required}>
                    {"Choose…"}
                  </option>
                  {options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : q.type === "date" ? (
                <input type="date" name={`q${i}`} required={q.required} min={today} className={field} />
              ) : (
                <input name={`q${i}`} required={q.required} inputMode={q.type === "number" ? "numeric" : undefined} pattern={q.type === "number" ? "[0-9][0-9,.]*" : undefined} maxLength={q.type === "number" ? 12 : 200} className={field} />
              )}
            </label>
          );
        })}
        <button type="submit" disabled={sending || !onSubmit} className={cn(dark, "disabled:opacity-60")}>
          {sending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} {"Send booking request"}
        </button>
      </form>
    </>
  );
}

/**
 * One artist's page. With `preview` (their own editor shows it as they change their details) nothing leaves the page: the
 * buttons only say what visitors can do, and the tab keeps its title.
 */
export function Profile({ item: artist, look, others, preview = false }: { item: Listing; look: ArtistLook; others: { item: Listing; look: ArtistLook }[]; preview?: boolean }) {
  const { theme } = look;
  const [c1, c2, c3] = theme.wash;
  const kinds = kindsOf(artist);
  const show = artist.show;
  const first = firstName(artist.name);
  const bookLabel = bookLabelOf(artist);

  const events = show?.events ?? [];
  const upcoming = events.filter((e) => e.when === "upcoming" && isUpcoming(e.date)).sort((a, b) => a.date.localeCompare(b.date));
  const past = events.filter((e) => !(e.when === "upcoming" && isUpcoming(e.date))).sort((a, b) => b.date.localeCompare(a.date));
  const [tab, setTab] = useState(0);
  const shows = tab === 0 ? upcoming : past;
  const videos = [...(show?.videos ?? []).map((v) => ({ url: v.url, title: v.title })), ...artist.videos.map((url) => ({ url, title: undefined as string | undefined }))];
  const songs = show?.playlist ?? [];
  // songs for a musician or singer, performances for a dancer, their work for others
  const works = worksOf(artist.kind, [artist.tag, ...kinds]);
  const awards = show?.achievements ?? [];
  const spotify = show?.socials.spotify;
  const links = filledLinks(artist.links);
  const allSongs = spotify ?? links.find((l) => l.key === "youtube")?.href ?? null;
  // a photo of them on stage for the cover, when they have one that is not their portrait
  const cover = show?.cover ?? artist.cover ?? artist.gallery.find((p) => p !== artist.image) ?? null;
  const cities = new Set(events.map((e) => e.place.split(",").pop()!.trim().toLowerCase()).filter(Boolean)).size;

  const [detail, setDetail] = useState<ShowEvent | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [booking, setBooking] = useState(false);
  const [received, setReceived] = useState(false);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState("");
  const timer = useRef<number>();
  // likes, live: everyone sees the count; a signed-in visitor can like
  const likes = useArtistLikes();
  const likeCount = likes.counts[artist.id] ?? 0;
  const liked = likes.mine.has(artist.id);
  const saveKey = `sj-saved-artist:${artist.id}`;
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(localStorage.getItem(saveKey) === "yes"), [saveKey]);

  useEffect(() => {
    if (preview) return;
    const before = document.title;
    document.title = `${artist.name} • ${kinds[0] ?? look.name} | Shyam Jagat Foundation`;
    return () => {
      document.title = before;
    };
  }, [artist.name, kinds, look.name, preview]);

  function notice(message: string) {
    setToast(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(""), 3000);
  }

  function toggleSave() {
    if (preview) return notice("Visitors use this to save your page");
    const on = !saved;
    localStorage.setItem(saveKey, on ? "yes" : "no");
    setSaved(on);
    notice(on ? "Saved on this device" : "Removed from saved");
  }

  async function share() {
    if (preview) return notice("Visitors use this to share your page");
    try {
      if (navigator.share) {
        await navigator.share({ url: location.href, title: document.title });
        void likes.shared(artist.id, "app");
      } else {
        await navigator.clipboard.writeText(location.href);
        notice("Profile link copied");
        void likes.shared(artist.id, "link");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        window.prompt("Copy profile link", location.href);
        void likes.shared(artist.id, "link");
      }
    }
  }

  // A booking request goes to the artist (on their profile, with a notification); the team sees it too.
  const questions = artist.bookingForm ?? [];
  async function book(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (preview) return notice("Visitors send this to you; it comes to your profile");
    const form = e.currentTarget;
    const f = new FormData(form);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    // tick boxes send every box ticked; one that must be answered needs at least one
    const missed = questions.find((q, i) => q.type === "multi" && q.required && f.getAll(`q${i}`).length === 0);
    if (missed) return window.alert(`Please tick at least one for “${missed.label}”.`);
    setSending(true);
    try {
      await request(`/artist-enquiries/${artist.id}`, {
        body: { name: get("name"), phone: get("phone"), email: get("email"), date: get("date"), place: get("place"), answers: questions.map((q, i) => (q.type === "multi" ? f.getAll(`q${i}`).map(String) : get(`q${i}`))) },
        auth: true,
      });
      form.reset();
      setBooking(false);
      setReceived(true);
    } catch (error) {
      window.alert((error as Error).message || "Could not send. Check your details and try again.");
    } finally {
      setSending(false);
    }
  }

  const stats = [
    [events.length, "Live shows"],
    [cities, "Cities"],
    [upcoming.length, "Upcoming"],
    [artist.gallery.length, "Photos"],
    [videos.length, "Videos"],
  ].filter(([n]) => (n as number) > 0).slice(0, 3) as [number, string][];

  return (
    <div className="font-dm flow-root bg-[#efeff2] py-8 text-[15px] text-[#19191b] max-[680px]:py-4">
      <main className="mx-auto mb-8 w-[min(1040px,94%)]">
        {/* their card: the cover, their photo, name and links, the numbers, and Book */}
        <section className="relative overflow-hidden rounded-[28px] bg-white p-1 shadow-[0_3px_12px_#20203308]">
          <div
            className="h-[clamp(200px,22vw,240px)] rounded-3xl bg-cover bg-center max-[680px]:h-44"
            style={{
              backgroundImage: cover
                ? `linear-gradient(transparent 34%, #ffffff50 58%, white 99%), url("${cover}")`
                : `linear-gradient(transparent 34%, #ffffff50 58%, white 99%), radial-gradient(ellipse at 30% 62%, ${tint(c3, 235)} 0 9%, transparent 26%), linear-gradient(180deg, ${c2} 0%, ${c1} 48%, ${c3} 72%, ${tint(c2, 150)} 100%)`,
            }}
          />
          {preview ? (
            <span aria-hidden className={cn(circle, "absolute left-6 top-6 max-[680px]:left-4 max-[680px]:top-4 max-[680px]:h-8 max-[680px]:w-8")}>
              <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </span>
          ) : (
            <Link href="/artists" title="All artists" aria-label="All artists" className={cn(circle, "absolute left-6 top-6 max-[680px]:left-4 max-[680px]:top-4 max-[680px]:h-8 max-[680px]:w-8")}>
              <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </Link>
          )}
          <div className="absolute right-6 top-6 flex items-center gap-2 max-[680px]:right-4 max-[680px]:top-4">
            <button
              type="button"
              title={liked ? "You liked this" : "Give a like"}
              aria-pressed={liked}
              aria-label={`${liked ? "You liked this. Take your like back" : "Give a like"} · ${likeCount} ${likeCount === 1 ? "like" : "likes"}`}
              onClick={() => (preview ? notice("Visitors use this to like your page") : void likes.toggle(artist.id).then((problem) => problem && notice(problem)))}
              className={cn("flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-[14px] font-semibold transition active:scale-95 max-[680px]:h-8 max-[680px]:px-2.5 max-[680px]:text-[12px]", liked ? "text-[#e11d48]" : "text-[#19191b] hover:text-[#e11d48]")}
            >
              <Heart className="h-[18px] w-[18px]" strokeWidth={1.8} fill={liked ? "currentColor" : "none"} aria-hidden /> {likeCount}
            </button>
            <button type="button" title="Save profile" aria-pressed={saved} onClick={toggleSave} className={cn(circle, "max-[680px]:h-8 max-[680px]:w-8")}>
              <Bookmark className="h-[18px] w-[18px]" strokeWidth={1.8} fill={saved ? "black" : "none"} />
            </button>
            <button type="button" title="Share profile" onClick={share} className={cn(circle, "max-[680px]:h-8 max-[680px]:w-8")}>
              <Share2 className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </button>
          </div>

          <div className="relative mx-8 -mt-24 max-[680px]:mx-4 max-[680px]:-mt-[72px]">
            {artist.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={artist.image} alt={artist.name} className="block h-[120px] w-[120px] rounded-full border-4 border-white object-cover max-[680px]:h-[88px] max-[680px]:w-[88px]" />
            ) : (
              <span className="flex h-[124px] w-[124px] items-center justify-center rounded-full border-[5px] border-white text-[36px] font-bold max-[680px]:h-[88px] max-[680px]:w-[88px]" style={{ background: tint(c1, 90), color: theme.deep }}>
                <span className="notranslate" translate="no">
                  {initialsOf(artist.name)}
                </span>
              </span>
            )}

            <div className="flex items-end justify-between gap-2 max-[680px]:flex-col max-[680px]:items-start max-[680px]:gap-4">
              <div className="min-w-0">
                <h1 className="notranslate mt-2 flex items-center gap-2 text-[36px] font-bold leading-tight tracking-[-1.6px] max-[680px]:text-[29px]" translate="no">
                  {artist.name}
                  <BadgeCheck className="h-[26px] w-[26px] shrink-0" fill="#3487fa" color="white" strokeWidth={1.8} aria-label="Verified by Shyam Jagat" />
                </h1>
                <p className="text-[17px]">{show?.tagline ?? (kinds.length ? kinds.join(", ") : look.name)}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1 text-[14px] text-[#73747d] max-[680px]:text-[12px]">
                  {artist.location && (
                    <>
                      <MapPin className="h-4 w-4" strokeWidth={1.8} aria-hidden /> {artist.location}
                      <b className="mx-[5px]">{"·"}</b>
                    </>
                  )}
                  <look.Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden /> {look.nameHi ? `${look.name} · ${look.nameHi}` : look.name}
                </div>
              </div>

              {(links.length > 0 || spotify) && (
                <nav aria-label="Their links" className="flex items-center gap-2 max-[680px]:absolute max-[680px]:right-0 max-[680px]:top-14 max-[680px]:gap-1">
                  {links.map((l) => (
                    <a key={l.key} href={l.href} target="_blank" rel="noopener noreferrer nofollow" aria-label={l.label} title={l.label} className={cn(circle, "border border-[#e6e6ea] max-[680px]:h-8 max-[680px]:w-8")} style={{ color: l.key === "youtube" ? "#ff0000" : "#19191b" }}>
                      {l.key === "youtube" || l.key === "instagram" ? (
                        <BrandMark name={l.key} className="h-[21px] w-[21px] max-[680px]:h-[17px] max-[680px]:w-[17px]" />
                      ) : (
                        (() => {
                          const Mark = l.key === "facebook" ? Facebook : l.key === "x" ? Twitter : l.key === "linkedin" ? Linkedin : Globe;
                          return <Mark className="h-[21px] w-[21px] max-[680px]:h-[17px] max-[680px]:w-[17px]" strokeWidth={1.8} />;
                        })()
                      )}
                    </a>
                  ))}
                  {spotify && (
                    <a href={spotify} target="_blank" rel="noopener noreferrer nofollow" aria-label="Spotify" title="Spotify" className={cn(circle, "border border-[#e6e6ea] text-[#1db954] max-[680px]:h-8 max-[680px]:w-8")}>
                      <BrandMark name="spotify" className="h-[21px] w-[21px] max-[680px]:h-[17px] max-[680px]:w-[17px]" />
                    </a>
                  )}
                </nav>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between gap-6 border-t border-[#eee] py-6 max-[680px]:mt-4 max-[680px]:flex-col max-[680px]:items-stretch max-[680px]:gap-4 max-[680px]:py-4">
              <div className="flex min-w-0 flex-wrap items-center gap-x-8 gap-y-4">
                {stats.length > 0 && (
                  <div className="flex items-center text-[21px] font-bold max-[680px]:w-full max-[680px]:justify-between max-[680px]:text-[18px]">
                    {stats.map(([n, label], i) => (
                      <div key={label} className={cn("px-8 max-[880px]:px-4 max-[680px]:px-2", i === 0 ? "pl-0 max-[880px]:pl-0 max-[680px]:pl-0" : "border-l border-[#ddd]")}>
                        {n}
                        <small className={small}>{label}</small>
                      </div>
                    ))}
                  </div>
                )}
                {/* Available for, Performs in */}
                {artist.chips.map((group) => (
                  <div key={group.title} className="min-w-0">
                    <h2 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#73747d]">{group.title}</h2>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {group.items.map((chip) => (
                        <span key={chip} className="inline-flex h-8 items-center rounded-full bg-[#f4f4f6] px-4 text-[13px] font-semibold">
                          {chip}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => setBooking(true)} className={cn(dark, "shrink-0 max-[680px]:w-full")}>
                <CalendarDays className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden /> {bookLabel}
              </button>
            </div>
          </div>
        </section>

        {(artist.about || artist.facts.length > 0) && (
          <section className={cn(card, "mt-6")}>
            <header className={head}>
              <h2 className={heading}>{"About"}</h2>
            </header>
            {artist.about && <p className="whitespace-pre-line break-words text-[16px] leading-[1.75] text-[#3b3c44]">{artist.about}</p>}
            {artist.facts.length > 0 && (
              <div className={cn("grid grid-cols-2 gap-4 sm:grid-cols-3", artist.about && "mt-4")}>
                {artist.facts.map((f) => (
                  <div key={f.label} className="rounded-2xl bg-[#f5f5f7] p-4">
                    <small className="block text-[13px] text-[#73747d]">{f.label}</small>
                    <span className="mt-0.5 block font-semibold">{f.value}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <div className="my-6 grid grid-cols-[1.12fr_1fr] gap-6 max-[880px]:grid-cols-1">
          <section className={card}>
            <header className={head}>
              <h2 className={heading}>{"Events"}</h2>
              <div className="flex items-center rounded-[30px] bg-[#f4f4f6] p-1">
                {["Upcoming", "Past"].map((t, i) => (
                  <button key={t} type="button" onClick={() => setTab(i)} className={cn("rounded-[30px] px-4 py-[7px] text-[13px] font-semibold max-[680px]:px-[11px]", tab === i && "bg-[#19191b] text-white")}>
                    {t}
                  </button>
                ))}
              </div>
            </header>
            <div id="events">
              {shows.map((e) => (
                <button key={e.id} type="button" onClick={() => setDetail(e)} className={item}>
                  <span className="h-14 w-14 shrink-0 rounded-xl bg-[#f5f5f7] p-[7px] text-center text-[21px] leading-[1.12]">
                    <strong className="mb-[3px] block text-[12px] tracking-[1px] text-[#df543b]">{dayLabel(e.date, { month: "short" }).toUpperCase()}</strong>
                    {dayLabel(e.date, { day: "2-digit" })}
                  </span>
                  <span className="min-w-0">
                    {e.place}
                    <small className={small}>{e.name}</small>
                  </span>
                  <ChevronRight className="ml-auto h-[18px] w-[18px] shrink-0" strokeWidth={1.8} aria-hidden />
                </button>
              ))}
              {!shows.length && <p className="text-[15px]">{"No shows listed yet."}</p>}
            </div>
          </section>

          <section className={card}>
            <header className={head}>
              <h2 className={heading}>{works.title}</h2>
              {allSongs && (
                <a href={allSongs} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-2.5 text-[14px] font-semibold transition-opacity duration-[180ms] hover:opacity-[0.68]">
                  {"View all"} <ArrowUpRight className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                </a>
              )}
            </header>
            <div>
              {songs.map((s, i) => {
                const v = videoOf(s.url);
                return (
                  <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer nofollow" className={item}>
                    {v.kind === "youtube" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={v.thumb} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: `linear-gradient(135deg, ${[c1, c2, c3][i % 3]}, ${[c2, c3, c1][i % 3]})` }}>
                        <Music2 className="h-5 w-5" strokeWidth={1.8} aria-hidden />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate">{s.title}</span>
                      <small className={small}>{v.kind === "youtube" ? `${works.item} · YouTube` : works.item}</small>
                    </span>
                    <span className="ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#e6e6ea] bg-white">
                      <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
                    </span>
                  </a>
                );
              })}
              {!songs.length && <p className="text-[15px]">{works.empty}</p>}
            </div>
          </section>
        </div>

        {videos.length + artist.audios.length > 0 && (
          <section className={cn(card, "mb-6")}>
            <header className={head}>
              <h2 className={heading}>{"Videos"}</h2>
            </header>
            <div className="grid gap-4 sm:grid-cols-2">
              {videos.map((v, i) => (
                <VideoTile key={`${v.url}${i}`} url={v.url} title={v.title} accent={theme.accent} className={videos.length === 1 ? "sm:col-span-2" : ""} />
              ))}
            </div>
            {artist.audios.map((url) => (
              <audio key={url} src={url} controls preload="none" className="mt-3 w-full" />
            ))}
          </section>
        )}

        <section className={card}>
          <header className={head}>
            <h2 className={heading}>{"Live gallery"}</h2>
          </header>
          {artist.gallery.length ? (
            <div className="grid grid-cols-4 gap-4 max-[680px]:grid-cols-2">
              {artist.gallery.map((src, i) => (
                <button key={src} type="button" onClick={() => setPhoto(src)} className="transition-opacity duration-[180ms] hover:opacity-[0.68]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`Open concert photo ${i + 1}`} loading="lazy" className="aspect-square w-full rounded-[15px] object-cover" />
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[15px]">{"No photos yet."}</p>
          )}
        </section>

        {awards.length > 0 && (
          <section className={cn(card, "mt-6")}>
            <header className={head}>
              <h2 className={heading}>{"Achievements"}</h2>
            </header>
            <div>
              {[...awards].sort((a, b) => (b.year ?? "").localeCompare(a.year ?? "")).map((a) => (
                <div key={a.id} className={cn(item, "hover:opacity-100")}>
                  <span className="h-14 w-14 shrink-0 rounded-xl bg-[#f5f5f7] p-[7px] text-center text-[17px] font-semibold leading-[42px]">{a.year ?? "★"}</span>
                  <span className="min-w-0">{a.title}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {!!artist.bookings?.length && (
          <section className={cn(card, "mt-6")}>
            <div>
              <h2 className={cn(heading, "mb-1")}>{"Booked dates · IST"}</h2>
              {artist.bookings.map((slot, i) => (
                <div key={i} className={cn(item, "hover:opacity-100")}>
                  <span className="min-w-0">
                    {dayLabel(slot.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                    <small className={small}>{`Booked · ${slot.start} – ${slot.end}`}</small>
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {artist.portfolioUrl && (
          <a href={artist.portfolioUrl} target="_blank" rel="noopener noreferrer nofollow" className={cn(dark, "mx-auto mt-6 w-fit")}>
            <ExternalLink className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden /> {"See their work"}
          </a>
        )}

        {others.length > 0 && (
          <section className={cn(card, "mt-6")}>
            <header className={head}>
              <h2 className={heading}>{"More artists"}</h2>
              <Link href="/artists" className="flex items-center gap-2.5 text-[14px] font-semibold transition-opacity duration-[180ms] hover:opacity-[0.68]">
                {"View all"} <ArrowUpRight className="h-4 w-4" strokeWidth={1.8} aria-hidden />
              </Link>
            </header>
            <div>
              {others.map(({ item: o, look: l }) => (
                <Link key={o.id} href={listingHref(o)} className={item}>
                  {o.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={o.image} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#f5f5f7]" style={{ color: l.theme.deep }}>
                      <l.Icon className="h-5 w-5" aria-hidden />
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="notranslate block truncate" translate="no">
                      {o.name}
                    </span>
                    <small className={small}>{kindsOf(o)[0] ?? l.name}</small>
                  </span>
                  <ChevronRight className="ml-auto h-[18px] w-[18px] shrink-0" strokeWidth={1.8} aria-hidden />
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      {!preview && <AdSlot />}

      <Dialog open={booking} onClose={() => setBooking(false)}>
        <BookingForm title={bookLabel} first={first} questions={questions} onSubmit={book} sending={sending} />
      </Dialog>

      <Dialog open={received} onClose={() => setReceived(false)}>
        <h2 className={heading}>{"Request received"}</h2>
        <p className="mt-[15px] text-[17px]">{`Your request has been sent to ${first}. They will call or write to you to confirm the date.`}</p>
      </Dialog>

      <Dialog open={!!detail} onClose={() => setDetail(null)}>
        {detail && (
          <>
            {detail.poster && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={detail.poster} alt={`Poster of ${detail.name}`} className="mb-4 max-h-64 w-full rounded-[14px] object-cover" />
            )}
            <h2 className={cn(heading, "pr-10")}>{detail.name}</h2>
            <p className="mt-[15px] text-[17px]">{`${dayLabel(detail.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · ${tab === 0 ? "Upcoming show" : "Past show"}`}</p>
            <p className="mt-[15px] text-[17px]">{detail.place}</p>
            {detail.note && <p className="mt-[15px] text-[15px] text-[#4b4c55]">{detail.note}</p>}
            {tab === 0 && (
              <div className="mt-[15px]">
                <Countdown date={detail.date} accent="#df543b" ink="#19191b" light />
              </div>
            )}
            <a href={`https://maps.google.com/?q=${encodeURIComponent(detail.place)}`} target="_blank" rel="noopener noreferrer" className={cn(dark, "mt-[15px]")}>
              {"View venue"} <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
            </a>
          </>
        )}
      </Dialog>

      <Dialog open={!!photo} onClose={() => setPhoto(null)} wide>
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt={artist.name} className="max-h-[76vh] w-full rounded-[14px] object-contain" />
        )}
      </Dialog>

      {toast && (
        <div role="status" className="font-dm fixed bottom-[22px] left-1/2 z-[95] -translate-x-1/2 rounded-[30px] bg-[#222] px-6 py-3 text-white">
          {toast}
        </div>
      )}
    </div>
  );
}

/** One artist's page, found by id among the approved artists, dancers and musicians. */
export default function ArtistProfile({ id }: { id: string }) {
  const { items, state, retry } = useListings(KINDS);
  const roles = useRoles();
  const item = items.find((i) => i.id === id);
  const found = useMemo(() => {
    if (!item) return null;
    const look = lookOf(item, roles);
    const rest = items.filter((i) => i.id !== item.id).map((i) => ({ item: i, look: lookOf(i, roles) }));
    const others = [...rest.filter((r) => r.look.key === look.key), ...rest.filter((r) => r.look.key !== look.key)].slice(0, 3);
    return { look, others };
  }, [item, items, roles]);

  if (item && found) return <Profile key={item.id} item={item} look={found.look} others={found.others} />;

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
