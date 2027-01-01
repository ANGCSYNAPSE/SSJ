"use client";

import { CalendarCheck, CalendarPlus, Check, Disc3, Facebook, Film, Globe, ImagePlus, Instagram, Link2, Loader2, MapPin, Plus, Trash2, Trophy, Youtube } from "lucide-react";
import Image from "next/image";
import { openPicker } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { inputCls, labelCls, linkBtn } from "./RoleFields";

/** What a person shows on their profile, sent with their form (the backend checks it against the role). */
export interface ShowEvent {
  when: "past" | "upcoming";
  name: string;
  date: string;
  place: string;
  poster?: string;
  note?: string;
}
export interface ShowcaseDraft {
  /** the picture across the top of their page */
  cover?: string;
  /** their photo on the page, instead of the registration photo */
  photo?: string;
  /** the line under their name */
  tagline?: string;
  kinds: string[];
  events: ShowEvent[];
  photos: { url: string; caption?: string }[];
  videos: { url: string; title?: string }[];
  socials: Partial<Record<SocialKey, string>>;
  playlist: { title: string; url: string }[];
  achievements: { title: string; year?: string }[];
}
export type SocialKey = "youtube" | "instagram" | "facebook" | "spotify" | "website";

export const SOCIALS: { key: SocialKey; label: string; icon: LucideIcon; hint: string }[] = [
  { key: "youtube", label: "YouTube", icon: Youtube, hint: "https://youtube.com/@yourchannel" },
  { key: "instagram", label: "Instagram", icon: Instagram, hint: "https://instagram.com/yourname" },
  { key: "facebook", label: "Facebook", icon: Facebook, hint: "https://facebook.com/yourpage" },
  { key: "spotify", label: "Spotify", icon: Disc3, hint: "https://open.spotify.com/artist/…" },
  { key: "website", label: "Website", icon: Globe, hint: "https://yourwebsite.com" },
];

export const emptyShowcase = (): ShowcaseDraft => ({ kinds: [], events: [], photos: [], videos: [], socials: {}, playlist: [], achievements: [] });

const secure = (v: string) => /^https:\/\/\S+$/i.test(v.trim());

/** Choosing the kinds of the role (Bhajan singer, Kirtan singer …): as many as fit. */
export function KindsStep({ kinds, chosen, onChange, Icon, role }: { kinds: string[]; chosen: string[]; onChange: (k: string[]) => void; Icon: LucideIcon; role: string }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-[#5b4a3c]">{`Which kind of ${role.toLowerCase()} are you? Choose all that fit. They show as tags on your profile, and devotees can find you by them.`}</p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {kinds.map((k, i) => {
          const on = chosen.includes(k);
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? chosen.filter((x) => x !== k) : [...chosen, k])}
              style={{ animationDelay: `${i * 40}ms` }}
              className={`gs-rise group relative flex items-center gap-3 overflow-hidden rounded-2xl border-2 px-4 py-3.5 text-left transition ${on ? "border-[color:var(--ra)] bg-[var(--ras)] shadow-md" : "border-[#ece2d6] bg-white hover:-translate-y-0.5 hover:border-[color:var(--ram)] hover:shadow"}`}
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${on ? "bg-[var(--ra)] text-[color:var(--ron)]" : "bg-[var(--ras)] text-[color:var(--rad)]"}`}>
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="flex-1 text-[14px] font-bold text-[#2c1a10]">{k}</span>
              <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition ${on ? "border-[color:var(--ra)] bg-[var(--ra)] text-[color:var(--ron)]" : "border-[#dccfc1] text-transparent"}`}>
                <Check className="h-3.5 w-3.5" aria-hidden />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Past and upcoming events, each with its date, place and an optional poster. */
export function EventsStep({ events, onChange, onPoster, uploading }: { events: ShowEvent[]; onChange: (e: ShowEvent[]) => void; onPoster: (index: number, file: File) => void; uploading: number | null }) {
  const add = (when: ShowEvent["when"]) => onChange([...events, { when, name: "", date: "", place: "" }]);
  const set = (i: number, change: Partial<ShowEvent>) => onChange(events.map((e, j) => (j === i ? { ...e, ...change } : e)));
  const list = (when: ShowEvent["when"]) => events.map((e, i) => ({ e, i })).filter(({ e }) => e.when === when);
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-[#5b4a3c]">{"Like a resume of your seva: where you have performed, and where devotees can see you next. Add as many as you like, or skip this."}</p>
      {(["upcoming", "past"] as const).map((when) => (
        <section key={when} className="flex flex-col gap-3">
          <h3 className="flex items-center gap-2 text-[15px] font-bold text-[#2c1a10]">
            {when === "upcoming" ? <CalendarPlus className="h-4 w-4 text-[color:var(--rad)]" aria-hidden /> : <CalendarCheck className="h-4 w-4 text-[color:var(--rad)]" aria-hidden />}
            {when === "upcoming" ? "Upcoming events" : "Past events"}
            <span className="rounded-full bg-[var(--ras)] px-2 text-[11px] text-[color:var(--rad)]">{list(when).length}</span>
          </h3>
          {list(when).map(({ e, i }) => (
            <div key={i} className="gs-rise grid gap-3 rounded-2xl border border-[#eee3d6] bg-[#fffdfa] p-3.5 sm:grid-cols-[88px_minmax(0,1fr)]">
              <label className="relative flex aspect-[3/4] cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#e0d3c4] bg-white text-[color:var(--rad)] hover:border-[color:var(--ra)]" title="Poster (optional)">
                {e.poster ? <Image src={e.poster} alt="" fill sizes="88px" className="object-cover" unoptimized /> : uploading === i ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <span className="flex flex-col items-center gap-1 text-[10px] font-semibold"><ImagePlus className="h-5 w-5" aria-hidden />{"Poster"}</span>}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(ev) => {
                    const file = ev.target.files?.[0];
                    if (file) onPoster(i, file);
                    ev.target.value = "";
                  }}
                />
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <input className={`${inputCls} sm:col-span-2`} maxLength={150} placeholder="Event name, e.g. Shyam Jagran" aria-label="Event name" value={e.name} onChange={(ev) => set(i, { name: ev.target.value })} />
                <input className={inputCls} type="date" onClick={openPicker} aria-label="Date" value={e.date} onChange={(ev) => set(i, { date: ev.target.value })} />
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a99d90]" aria-hidden />
                  <input className={`${inputCls} pl-9`} maxLength={200} placeholder="Place" aria-label="Place" value={e.place} onChange={(ev) => set(i, { place: ev.target.value })} />
                </div>
                <input className={`${inputCls} sm:col-span-2`} maxLength={300} placeholder="A line about it (optional)" aria-label="About the event" value={e.note ?? ""} onChange={(ev) => set(i, { note: ev.target.value })} />
                <div className="flex gap-3 sm:col-span-2">
                  {e.poster && (
                    <button type="button" className="text-xs font-semibold text-[#7a6a5c] hover:underline" onClick={() => set(i, { poster: undefined })}>
                      {"Remove poster"}
                    </button>
                  )}
                  <button type="button" className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline" onClick={() => onChange(events.filter((_, j) => j !== i))}>
                    <Trash2 className="h-3 w-3" aria-hidden /> {"Remove event"}
                  </button>
                </div>
              </div>
            </div>
          ))}
          {events.length < 20 && (
            <button type="button" className={linkBtn + " w-fit"} onClick={() => add(when)}>
              <Plus className="h-3.5 w-3.5" aria-hidden /> {when === "upcoming" ? "Add an upcoming event" : "Add a past event"}
            </button>
          )}
        </section>
      ))}
    </div>
  );
}

/** A small gallery: photos uploaded, videos uploaded or linked (YouTube, Instagram …). */
export function GalleryStep({
  photos,
  videos,
  maxPhotos,
  maxVideos,
  onPhotos,
  onVideos,
  onUpload,
  uploading,
}: {
  photos: ShowcaseDraft["photos"];
  videos: ShowcaseDraft["videos"];
  maxPhotos: number;
  maxVideos: number;
  onPhotos: (p: ShowcaseDraft["photos"]) => void;
  onVideos: (v: ShowcaseDraft["videos"]) => void;
  onUpload: (kind: "photo" | "video", file: File) => void;
  uploading: "photo" | "video" | null;
}) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-[#5b4a3c]">{"Your best work, for your gallery. The team looks at each photo and video before it shows."}</p>
      {maxPhotos > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="flex items-center gap-2 text-[15px] font-bold text-[#2c1a10]">
            <ImagePlus className="h-4 w-4 text-[color:var(--rad)]" aria-hidden /> {"Photos"}
            <span className="text-[12px] font-semibold text-[#9a8c7e]">{`${photos.length} of ${maxPhotos}`}</span>
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((p, i) => (
              <figure key={p.url} className="gs-pop group relative aspect-square overflow-hidden rounded-2xl bg-[#f3ece4] shadow">
                <Image src={p.url} alt="" fill sizes="200px" className="object-cover" unoptimized />
                <button type="button" aria-label="Remove photo" onClick={() => onPhotos(photos.filter((_, j) => j !== i))} className="absolute right-2 top-2 rounded-full bg-black/55 p-1.5 text-white opacity-90 backdrop-blur hover:bg-black/75">
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </button>
              </figure>
            ))}
            {photos.length < maxPhotos && (
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#e0d3c4] bg-white text-[color:var(--rad)] transition hover:border-[color:var(--ra)] hover:bg-[var(--ras)]">
                {uploading === "photo" ? <Loader2 className="h-6 w-6 animate-spin" aria-hidden /> : <ImagePlus className="h-6 w-6" aria-hidden />}
                <span className="text-xs font-bold">{"Add photo"}</span>
                <span className="text-[10.5px] text-[#9a8c7e]">{"JPG or PNG · 4 MB"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUpload("photo", file);
                    e.target.value = "";
                  }}
                />
              </label>
            )}
          </div>
        </section>
      )}
      {maxVideos > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="flex items-center gap-2 text-[15px] font-bold text-[#2c1a10]">
            <Film className="h-4 w-4 text-[color:var(--rad)]" aria-hidden /> {"Videos"}
            <span className="text-[12px] font-semibold text-[#9a8c7e]">{`${videos.length} of ${maxVideos}`}</span>
          </h3>
          {videos.map((v, i) => (
            <div key={i} className="gs-rise flex flex-col gap-2 rounded-2xl border border-[#eee3d6] bg-[#fffdfa] p-3 sm:flex-row sm:items-center">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ras)] text-[color:var(--rad)]">
                <Film className="h-4 w-4" aria-hidden />
              </span>
              {v.url.startsWith("/uploads/") || /\.(mp4|webm)(\?|$)/i.test(v.url) ? (
                <span className="flex-1 truncate text-[13px] font-semibold text-[#3a2416]">{`Uploaded video ${i + 1}`}</span>
              ) : (
                <input className={`${inputCls} flex-1`} maxLength={2048} placeholder="https://www.youtube.com/watch?v=…" aria-label="Video link" value={v.url} onChange={(e) => onVideos(videos.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} />
              )}
              <input className={`${inputCls} sm:w-48`} maxLength={120} placeholder="Title (optional)" aria-label="Video title" value={v.title ?? ""} onChange={(e) => onVideos(videos.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
              <button type="button" aria-label="Remove video" onClick={() => onVideos(videos.filter((_, j) => j !== i))} className="self-end rounded-full p-2 text-red-700 hover:bg-red-50 sm:self-auto">
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
          {videos.length < maxVideos && (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={linkBtn} onClick={() => onVideos([...videos, { url: "" }])}>
                <Link2 className="h-3.5 w-3.5" aria-hidden /> {"Paste a YouTube or Instagram link"}
              </button>
              <label className={linkBtn + " cursor-pointer"}>
                {uploading === "video" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Film className="h-3.5 w-3.5" aria-hidden />} {"Upload a short clip (MP4 · 8 MB)"}
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUpload("video", file);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/** Their links, and a playlist of songs or bhajans. */
export function LinksStep({
  socials,
  playlist,
  showSocials,
  showPlaylist,
  onSocials,
  onPlaylist,
}: {
  socials: ShowcaseDraft["socials"];
  playlist: ShowcaseDraft["playlist"];
  showSocials: boolean;
  showPlaylist: boolean;
  onSocials: (s: ShowcaseDraft["socials"]) => void;
  onPlaylist: (p: ShowcaseDraft["playlist"]) => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      {showSocials && (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-[#5b4a3c]">{"Where devotees can follow you. Links start with https://"}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {SOCIALS.map(({ key, label, icon: I, hint }) => {
              const v = socials[key] ?? "";
              const bad = v.trim() !== "" && !secure(v);
              return (
                <label key={key} className="flex flex-col gap-1.5">
                  <span className={labelCls}>{label}</span>
                  <span className="relative">
                    <I className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${v ? "text-[color:var(--rad)]" : "text-[#a99d90]"}`} aria-hidden />
                    <input className={`${inputCls} pl-9 ${bad ? "border-red-300" : ""}`} type="url" maxLength={2048} placeholder={hint} value={v} onChange={(e) => onSocials({ ...socials, [key]: e.target.value })} />
                  </span>
                  {bad && <span className="text-[11px] text-red-700">{"Start the link with https://"}</span>}
                </label>
              );
            })}
          </div>
        </section>
      )}
      {showPlaylist && (
        <section className="flex flex-col gap-3">
          <h3 className="flex items-center gap-2 text-[15px] font-bold text-[#2c1a10]">
            <Disc3 className="h-4 w-4 text-[color:var(--rad)]" aria-hidden /> {"Playlist"}
            <span className="text-[12px] font-semibold text-[#9a8c7e]">{`${playlist.length} of 10`}</span>
          </h3>
          <p className="-mt-1 text-[12px] text-[#8a7b6d]">{"Your bhajans or songs on YouTube, Spotify or JioSaavn. They play from your profile."}</p>
          {playlist.map((p, i) => (
            <div key={i} className="gs-rise grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]">
              <input className={inputCls} maxLength={120} placeholder="Song title" aria-label="Song title" value={p.title} onChange={(e) => onPlaylist(playlist.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
              <input className={inputCls} type="url" maxLength={2048} placeholder="https://…" aria-label="Song link" value={p.url} onChange={(e) => onPlaylist(playlist.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} />
              <button type="button" aria-label="Remove song" onClick={() => onPlaylist(playlist.filter((_, j) => j !== i))} className="rounded-full p-2 text-red-700 hover:bg-red-50">
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
          {playlist.length < 10 && (
            <button type="button" className={linkBtn + " w-fit"} onClick={() => onPlaylist([...playlist, { title: "", url: "" }])}>
              <Plus className="h-3.5 w-3.5" aria-hidden /> {"Add a song"}
            </button>
          )}
        </section>
      )}
    </div>
  );
}

/** Awards, titles and milestones. */
export function AwardsStep({ achievements, onChange }: { achievements: ShowcaseDraft["achievements"]; onChange: (a: ShowcaseDraft["achievements"]) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-[#5b4a3c]">{"Awards, titles, albums, big stages: the milestones of your journey."}</p>
      {achievements.map((a, i) => (
        <div key={i} className="gs-rise flex items-center gap-2">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ras)] text-[color:var(--rad)]">
            <Trophy className="h-4 w-4" aria-hidden />
          </span>
          <input className={`${inputCls} flex-1`} maxLength={150} placeholder="e.g. Sang at Khatu Phalgun Mela" aria-label="Achievement" value={a.title} onChange={(e) => onChange(achievements.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
          <input className={`${inputCls} w-24`} inputMode="numeric" maxLength={4} placeholder="Year" aria-label="Year" value={a.year ?? ""} onChange={(e) => onChange(achievements.map((x, j) => (j === i ? { ...x, year: e.target.value.replace(/\D/g, "") } : x)))} />
          <button type="button" aria-label="Remove" onClick={() => onChange(achievements.filter((_, j) => j !== i))} className="rounded-full p-2 text-red-700 hover:bg-red-50">
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ))}
      {achievements.length < 15 && (
        <button type="button" className={linkBtn + " w-fit"} onClick={() => onChange([...achievements, { title: "" }])}>
          <Plus className="h-3.5 w-3.5" aria-hidden /> {"Add an achievement"}
        </button>
      )}
    </div>
  );
}

/** Checks a showcase before it is sent; the first problem, in words, or null. */
export function showcaseProblem(s: ShowcaseDraft): string | null {
  for (const e of s.events) {
    if (!e.name.trim() || !e.date || !e.place.trim()) return "Give each event a name, a date and a place, or remove it.";
  }
  if (s.videos.some((v) => !v.url.trim() || (!v.url.startsWith("/uploads/") && !secure(v.url)))) return "Each video needs a link starting with https://, or remove it.";
  for (const [k, v] of Object.entries(s.socials)) if (v && v.trim() && !secure(v)) return `Start your ${k} link with https://`;
  if (s.playlist.some((p) => !p.title.trim() || !secure(p.url))) return "Give each song a title and a link starting with https://, or remove it.";
  if (s.achievements.some((a) => !a.title.trim())) return "Write each achievement, or remove it.";
  if (s.achievements.some((a) => a.year && !/^(19|20)\d\d$/.test(a.year))) return "Write the year as four digits, e.g. 2024.";
  return null;
}

/** The showcase as the backend takes it: empty parts left out, links trimmed. */
export function showcaseBody(s: ShowcaseDraft) {
  const clean = <T extends Record<string, unknown>>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== "")) as T;
  return {
    ...(s.cover ? { cover: s.cover } : {}),
    ...(s.photo ? { photo: s.photo } : {}),
    ...(s.tagline?.trim() ? { tagline: s.tagline.trim() } : {}),
    kinds: s.kinds,
    events: s.events.map((e) => clean({ ...e, name: e.name.trim(), place: e.place.trim(), note: e.note?.trim() })),
    photos: s.photos.map((p) => clean({ ...p, caption: p.caption?.trim() })),
    videos: s.videos.map((v) => clean({ url: v.url.trim(), title: v.title?.trim() })),
    socials: Object.fromEntries(Object.entries(s.socials).map(([k, v]) => [k, (v ?? "").trim()]).filter(([, v]) => v)),
    playlist: s.playlist.map((p) => ({ title: p.title.trim(), url: p.url.trim() })),
    achievements: s.achievements.map((a) => clean({ title: a.title.trim(), year: a.year })),
  };
}
