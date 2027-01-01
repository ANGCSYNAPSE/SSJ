"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Camera, CalendarDays, CheckCircle2, ImagePlus, PanelTop, Clock3, ExternalLink, EyeOff, Images, Link2, Loader2, Palette, Send, Tags, Trophy, Undo2, XCircle } from "lucide-react";
import { ApiError, roleRequestsApi, uploadsApi, type CustomRoleRequest, type SavedShowcase } from "@/lib/api";
import { roleIcon, roleTheme } from "@/lib/roleLook";
import { setColourChoice, useColourChoice } from "@/lib/profileColours";
import { AwardsStep, EventsStep, GalleryStep, KindsStep, LinksStep, emptyShowcase, showcaseBody, showcaseProblem, type ShowcaseDraft } from "@/components/upgrade/ShowcaseSteps";
import { cn } from "@/lib/utils";

const MB = 1024 * 1024;

/** A saved showcase as the editor holds it (without the ids and the team's hidden marks). */
function editable(s?: SavedShowcase | null): ShowcaseDraft {
  if (!s) return emptyShowcase();
  return {
    cover: s.cover,
    photo: s.photo,
    tagline: s.tagline,
    kinds: [...(s.kinds ?? [])],
    events: (s.events ?? []).map(({ when, name, date, place, poster, note }) => ({ when, name, date, place, poster, note })),
    photos: (s.photos ?? []).map(({ url, caption }) => ({ url, caption })),
    videos: (s.videos ?? []).map(({ url, title }) => ({ url, title })),
    socials: { ...(s.socials ?? {}) },
    playlist: (s.playlist ?? []).map(({ title, url }) => ({ title, url })),
    achievements: (s.achievements ?? []).map(({ title, year }) => ({ title, year })),
  };
}

const hiddenCount = (s?: SavedShowcase | null) =>
  !s ? 0 : [s.events, s.photos, s.videos, s.playlist, s.achievements].reduce((n, list) => n + (list ?? []).filter((x) => x.hidden).length, 0) + (s.hiddenSocials?.length ?? 0);

/**
 * "My artist page": what an approved person's public page shows, to change at any time. Changes go to the team first; the
 * page keeps what was approved until they approve the change. Here too: whether the profile wears the role's colours.
 */
export default function MyArtistPage({ request, userId, onChanged }: { request: CustomRoleRequest; userId: string; onChanged: () => Promise<void> | void }) {
  const look = request.look!;
  const theme = roleTheme(look.theme);
  const Icon = roleIcon(look.icon, request.role);
  const parts = look.parts;
  const live = request.submission?.showcase ?? null;
  const draft = request.submission?.showcaseDraft ?? null;
  const review = request.submission?.showcaseReview ?? null;
  const [show, setShow] = useState<ShowcaseDraft>(() => editable(draft ?? live));
  const [busy, setBusy] = useState<"send" | "back" | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const choice = useColourChoice(userId);
  const listed = (look.group === "artists" || look.group === "services") && parts.listed && look.formActive;
  const hidden = hiddenCount(live);
  const changed = useMemo(() => JSON.stringify(showcaseBody(show)) !== JSON.stringify(showcaseBody(editable(draft ?? live))), [show, draft, live]);

  const vars = { "--ra": theme.accent, "--ras": `${theme.accent}22`, "--ram": `${theme.accent}77`, "--rad": theme.deep, "--ron": theme.on } as React.CSSProperties;

  async function upload(file: File, max: number) {
    if (file.size > max * MB) throw new Error(`Choose a file up to ${max} MB.`);
    return (await uploadsApi.upload(file, "registrations")).url;
  }
  async function run(key: string, job: () => Promise<void>) {
    setUploading(key);
    setNote(null);
    try {
      await job();
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error ? e.message : "The upload did not work. Please try again." });
    } finally {
      setUploading(null);
    }
  }

  async function send() {
    if (look.subtypes.length && !show.kinds.length) return setNote({ ok: false, text: "Choose at least one kind." });
    const problem = showcaseProblem(show);
    if (problem) return setNote({ ok: false, text: problem });
    setBusy("send");
    setNote(null);
    try {
      await roleRequestsApi.changePage(request.id, showcaseBody(show));
      await onChanged();
      setNote({ ok: true, text: "Sent to the team. Your page changes once they approve it." });
    } catch (e) {
      setNote({ ok: false, text: e instanceof ApiError ? e.message : "Could not send it. Please try again." });
    } finally {
      setBusy(null);
    }
  }

  async function takeBack() {
    setBusy("back");
    setNote(null);
    try {
      await roleRequestsApi.takeBackChanges(request.id);
      setShow(editable(live));
      await onChanged();
      setNote({ ok: true, text: "Changes taken back. Your page stays as it is." });
    } catch (e) {
      setNote({ ok: false, text: e instanceof ApiError ? e.message : "Could not take them back. Please try again." });
    } finally {
      setBusy(null);
    }
  }

  const panel = "relative overflow-hidden rounded-[26px] border border-white/70 bg-white/85 p-5 shadow-[0_18px_40px_-24px_rgba(60,30,10,0.35)] backdrop-blur-xl sm:p-7";
  const heading = (I: React.ComponentType<{ className?: string }>, title: string, hint?: string) => (
    <div className="mb-5 flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style={{ background: `${theme.accent}22`, color: theme.deep }}>
        <I className="h-5 w-5" />
      </span>
      <div>
        <h3 className="font-serif text-xl font-bold text-[#2c1a10]">{title}</h3>
        {hint && <p className="text-[12.5px] text-[#7a6a5c]">{hint}</p>}
      </div>
    </div>
  );

  return (
    <div id="artist-page" style={vars} className="flex scroll-mt-32 flex-col gap-5">
      {/* their page, in its colours */}
      <section className="relative overflow-hidden rounded-[30px] p-6 shadow-[0_30px_60px_-28px_rgba(0,0,0,0.6)] sm:p-8" style={{ background: `linear-gradient(140deg, ${theme.from}, ${theme.to})`, color: theme.ink }}>
        <span aria-hidden className="ru-drift absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-40 blur-[80px]" style={{ background: theme.accent }} />
        <span aria-hidden className="ru-sheen pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        <div className="relative flex flex-wrap items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl shadow-xl" style={{ background: theme.accent, color: theme.on }}>
            <Icon className="h-8 w-8" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-75">{"My page"}</p>
            <h2 className="font-serif text-3xl font-bold leading-tight">{request.role}</h2>
            {look.nameHi && (
              <p className="notranslate opacity-80" translate="no">
                {look.nameHi}
              </p>
            )}
          </div>
          {listed && (
            <Link href={`/artists/${request.id}`} target="_blank" className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold shadow-lg transition hover:-translate-y-0.5" style={{ background: theme.accent, color: theme.on }}>
              <ExternalLink className="h-4 w-4" aria-hidden /> {"View my page"}
            </Link>
          )}
        </div>

        <div className="relative mt-5 flex flex-col gap-2 text-sm">
          {draft ? (
            <p className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 backdrop-blur">
              <Clock3 className="h-4 w-4 shrink-0" aria-hidden />
              <span className="flex-1">{`Changes sent on ${new Date(draft.sentAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} are waiting for the team. Your page shows the approved version until then.`}</span>
              <button type="button" disabled={busy !== null} onClick={() => void takeBack()} className="flex items-center gap-1.5 rounded-full border border-white/30 px-3 py-1 text-xs font-bold hover:bg-white/10 disabled:opacity-60">
                {busy === "back" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Undo2 className="h-3.5 w-3.5" aria-hidden />} {"Take back"}
              </button>
            </p>
          ) : review?.status === "declined" ? (
            <p className="flex items-start gap-2 rounded-2xl border border-red-300/40 bg-red-500/15 px-4 py-2.5">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {`The team did not approve your last changes${review.note ? `: ${review.note}` : "."} You can change them and send again.`}
            </p>
          ) : review?.status === "approved" ? (
            <p className="flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
              {`Your last changes went live on ${new Date(review.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.`}
            </p>
          ) : null}
          {hidden > 0 && (
            <p className="flex items-center gap-2 text-[12.5px] opacity-80">
              <EyeOff className="h-4 w-4 shrink-0" aria-hidden />
              {`The team has hidden ${hidden} item${hidden === 1 ? "" : "s"} from your page. They stay hidden unless you change them.`}
            </p>
          )}
        </div>
      </section>

      {/* which colours the profile wears */}
      <section className={panel}>
        {heading(Palette, "My profile colours", "Your profile, cards and panels can wear your role’s colours or your rank’s.")}
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Profile colours">
          {(["role", "rank"] as const).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={choice === c}
              onClick={() => setColourChoice(userId, c)}
              className={cn("flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition", choice === c ? "shadow-md" : "border-[#ece2d6] hover:border-[color:var(--ram)]")}
              style={choice === c ? { borderColor: theme.accent, background: `${theme.accent}14` } : undefined}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={c === "role" ? { background: `linear-gradient(135deg, ${theme.from}, ${theme.to})`, color: theme.accent } : { background: "linear-gradient(135deg,#fff4e4,#fbd9ae)", color: "#b4530f" }}>
                {c === "role" ? <Icon className="h-5 w-5" /> : <Trophy className="h-5 w-5" aria-hidden />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold text-[#2c1a10]">{c === "role" ? `${request.role} colours` : "My rank’s colours"}</span>
                <span className="block text-[12px] text-[#7a6a5c]">{c === "role" ? theme.name : "Saffron, or the colours of your rank"}</span>
              </span>
              <span className={cn("h-5 w-5 shrink-0 rounded-full border-2", choice === c ? "border-[6px]" : "border-[#d6c8b8]")} style={choice === c ? { borderColor: theme.accent } : undefined} />
            </button>
          ))}
        </div>
      </section>

      {/* the top of their page: the cover across it, their round photo, and the line under their name */}
      <section className={panel}>
        {heading(PanelTop, "Top of my page", "The picture across the top, your photo, and one line about you.")}
        <div className="relative overflow-hidden rounded-[22px] bg-white p-1 shadow-[0_3px_12px_#2020330d]">
          <div
            className="h-36 rounded-[18px] bg-cover bg-top sm:h-44"
            style={{
              backgroundImage: show.cover
                ? `linear-gradient(transparent 40%, #ffffff50 65%, white 99%), url("${show.cover}")`
                : `linear-gradient(transparent 40%, #ffffff50 65%, white 99%), linear-gradient(180deg, ${theme.wash[1]}, ${theme.wash[0]} 50%, ${theme.wash[2]})`,
            }}
          />
          <div className="absolute right-3 top-3 flex gap-2">
            <label className={cn("flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[12.5px] font-bold text-[#19191b] shadow", uploading && "pointer-events-none opacity-60")}>
              {uploading === "cover" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ImagePlus className="h-4 w-4" aria-hidden />}
              {show.cover ? "Change cover" : "Add a cover"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void run("cover", async () => {
                    const url = await upload(file, 4);
                    setShow((s) => ({ ...s, cover: url }));
                  });
                }}
              />
            </label>
            {show.cover && (
              <button type="button" onClick={() => setShow((s) => ({ ...s, cover: undefined }))} className="rounded-full bg-white/90 px-3 py-2 text-[12.5px] font-semibold text-[#6b6b72] shadow">
                {"Remove"}
              </button>
            )}
          </div>
          <div className="relative -mt-12 flex items-end gap-4 px-4 pb-4">
            <label className={cn("group relative block h-24 w-24 shrink-0 cursor-pointer overflow-hidden rounded-full border-4 border-white bg-[#f5f5f7] shadow", uploading && "pointer-events-none")} title="Change my photo">
              {show.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={show.photo} alt="My photo" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center" style={{ color: theme.deep }}>
                  <Icon className="h-8 w-8" />
                </span>
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white opacity-0 transition group-hover:opacity-100">
                {uploading === "avatar" ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Camera className="h-5 w-5" aria-hidden />}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void run("avatar", async () => {
                    const url = await upload(file, 4);
                    setShow((s) => ({ ...s, photo: url }));
                  });
                }}
              />
            </label>
            <div className="min-w-0 flex-1 pb-1">
              <p className="text-[12.5px] text-[#73747d]">{show.photo ? "Press your photo to change it." : "Press the circle to add the photo for your page (else your registration photo is used)."}</p>
              {show.photo && (
                <button type="button" onClick={() => setShow((s) => ({ ...s, photo: undefined }))} className="mt-1 text-[12.5px] font-semibold text-[#6b6b72] underline">
                  {"Use my registration photo"}
                </button>
              )}
            </div>
          </div>
        </div>
        <label className="mt-4 block text-[13px] font-bold text-[#3b2a1e]">
          {"The line under my name"}
          <input
            value={show.tagline ?? ""}
            maxLength={120}
            onChange={(e) => setShow((s) => ({ ...s, tagline: e.target.value }))}
            placeholder="Bhajan singer, kirtan and live jagran performer"
            className="mt-1.5 block w-full rounded-xl border border-[#e3d8cc] bg-white px-3.5 py-2.5 text-[15px] font-normal focus:border-[color:var(--ra)] focus:outline-none"
          />
          <span className="mt-1 block text-right text-[11.5px] font-normal text-[#8a7d70]">{`${(show.tagline ?? "").length}/120`}</span>
        </label>
        {!request.submission?.shareMedia && (show.cover || show.photo) && <p className="mt-2 rounded-xl bg-[#fff4dc] px-3 py-2 text-[12.5px] text-[#8a5a00]">{"You chose to keep your photos for the team only, so the cover and photo do not show on your page."}</p>}
      </section>

      {look.subtypes.length > 0 && (
        <section className={panel}>
          {heading(Tags, "My kinds")}
          <KindsStep kinds={look.subtypes} chosen={show.kinds} onChange={(kinds) => setShow((s) => ({ ...s, kinds }))} Icon={Icon} role={request.role} />
        </section>
      )}

      {parts.events && (
        <section className={panel}>
          {heading(CalendarDays, "My events", "Add new ones as they are fixed. Past ones stay as your record.")}
          <EventsStep
            events={show.events}
            onChange={(events) => setShow((s) => ({ ...s, events }))}
            uploading={uploading?.startsWith("poster") ? Number(uploading.slice(6)) : null}
            onPoster={(i, file) =>
              void run(`poster${i}`, async () => {
                const url = await upload(file, 4);
                setShow((s) => ({ ...s, events: s.events.map((e, j) => (j === i ? { ...e, poster: url } : e)) }));
              })
            }
          />
        </section>
      )}

      {((parts.gallery && parts.photos > 0) || (parts.videos && parts.clips > 0)) && (
        <section className={panel}>
          {heading(Images, "My gallery")}
          <GalleryStep
            photos={show.photos}
            videos={show.videos}
            maxPhotos={parts.gallery ? parts.photos : 0}
            maxVideos={parts.videos ? parts.clips : 0}
            onPhotos={(photos) => setShow((s) => ({ ...s, photos }))}
            onVideos={(videos) => setShow((s) => ({ ...s, videos }))}
            uploading={uploading === "photo" || uploading === "video" ? uploading : null}
            onUpload={(kind, file) =>
              void run(kind, async () => {
                const url = await upload(file, kind === "photo" ? 4 : 8);
                setShow((s) => (kind === "photo" ? { ...s, photos: [...s.photos, { url }] } : { ...s, videos: [...s.videos, { url }] }));
              })
            }
          />
          {!request.submission?.shareMedia && <p className="mt-4 rounded-xl bg-[#fff4dc] px-3 py-2 text-[12.5px] text-[#8a5a00]">{"You chose to keep your photos and videos for the team only, so they do not show on your page."}</p>}
        </section>
      )}

      {(parts.socials || parts.playlist) && (
        <section className={panel}>
          {heading(Link2, parts.socials ? "My links" : "My playlist")}
          <LinksStep socials={show.socials} playlist={show.playlist} showSocials={parts.socials} showPlaylist={parts.playlist} onSocials={(socials) => setShow((s) => ({ ...s, socials }))} onPlaylist={(playlist) => setShow((s) => ({ ...s, playlist }))} />
        </section>
      )}

      {parts.achievements && (
        <section className={panel}>
          {heading(Trophy, "My achievements")}
          <AwardsStep achievements={show.achievements} onChange={(achievements) => setShow((s) => ({ ...s, achievements }))} />
        </section>
      )}

      {/* send the changes: stays in view at the foot while there is something to send */}
      <div className={cn("sticky bottom-24 z-20 flex flex-wrap items-center gap-3 rounded-[22px] border border-white/70 bg-white/90 p-3 pl-5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.4)] backdrop-blur-xl lg:bottom-4", !changed && !note && "opacity-90")}>
        <p className={cn("min-w-0 flex-1 text-[13px]", note ? (note.ok ? "font-semibold text-green-800" : "font-semibold text-red-700") : "text-[#6b5b4d]")} role={note ? "status" : undefined}>
          {note?.text ?? (changed ? "You have changes. The team checks them before your page shows them." : "Change anything above, then send it to the team.")}
        </p>
        <button
          type="button"
          disabled={!changed || busy !== null || uploading !== null}
          onClick={() => void send()}
          className="flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold shadow-lg transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-50"
          style={{ background: theme.accent, color: theme.on }}
        >
          {busy === "send" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
          {"Send for review"}
        </button>
      </div>
    </div>
  );
}
