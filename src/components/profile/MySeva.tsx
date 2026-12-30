"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Award, CalendarDays, Clock, HandHeart, ImagePlus, Loader2, MapPin, Plus, Star, X } from "lucide-react";
import { ApiError, sevaActivitiesApi, uploadsApi, type MySeva as Seva, type SevaActivity, type SevaReport } from "@/lib/api";
import { INITIATIVES } from "@/lib/data/initiatives";
import { eventDate, mediaUrl } from "@/lib/events";
import { useToast } from "@/components/ui/Toast";
import { cn, openPicker } from "@/lib/utils";
import { rangeWords } from "@/components/seva/SevaWhen";

/** The kinds of seva: the initiatives, seva at an event, and anything else. */
export const SEVA_KINDS: [string, string][] = [...INITIATIVES.map((i) => [i.slug, i.title] as [string, string]), ["event-seva", "Seva at an event"], ["your-choice", "Seva of Own Wish"], ["other", "Other seva"]];
export const sevaKind = (slug: string) => SEVA_KINDS.find(([k]) => k === slug)?.[1] ?? slug;

const STATUS: Record<Seva["status"], { label: string; style: string }> = {
  joined: { label: "Joined", style: "bg-[#eef4ff] text-[#2f5bd3]" },
  reported: { label: "Waiting for verification", style: "bg-pf-fff6e0 text-pf-8a5a00" },
  verified: { label: "Verified", style: "bg-[#eaf7ee] text-[#1e7b3a]" },
  not_verified: { label: "Not verified", style: "bg-[#fdf0ef] text-[#8b1d12]" },
  cancelled: { label: "Withdrawn", style: "bg-[#eef0f3] text-[#6b6b6b]" },
};

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const today = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

/**
 * "My seva activities": seva the person gives their time to. Join an activity the team announced, or report seva done on
 * one's own; the team verifies it, and a verified seva earns its points and (where it gives one) a certificate.
 */
export default function MySeva() {
  const toast = useToast();
  const [mine, setMine] = useState<{ items: Seva[]; totals: { verified: number; waiting: number; hours: number; points: number } } | null>(null);
  const [open, setOpen] = useState<SevaActivity[]>([]);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);

  const load = useCallback(() => {
    Promise.all([sevaActivitiesApi.mine(), sevaActivitiesApi.open().catch(() => [])])
      .then(([m, o]) => {
        setMine(m);
        setOpen(o);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  async function act(id: string, work: () => Promise<unknown>, message: string) {
    setBusy(id);
    try {
      await work();
      toast.show({ tone: "success", message });
      load();
    } catch (err) {
      toast.show({ tone: "error", message: err instanceof ApiError ? err.message : "That did not work. Please try again." });
    } finally {
      setBusy(null);
    }
  }

  if (failed)
    return (
      <section className="rounded-2xl border border-pf-d4af37/30 bg-white p-6 text-sm text-[#8b1d12]">
        {"Your seva could not be loaded. "}
        <button type="button" onClick={load} className="font-bold underline">
          {"Try again"}
        </button>
      </section>
    );
  if (!mine)
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-pf-e87722" aria-label="Loading" />
      </div>
    );

  const joinedIds = new Set(mine.items.filter((s) => s.activityId && s.status !== "cancelled").map((s) => s.activityId));
  const { totals } = mine;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-pf-6b1f1f">{"My seva activities"}</h2>
          <p className="mt-1 text-sm text-[#595656]">{"Verified seva earns points and a certificate."}</p>
        </div>
        <button type="button" onClick={() => setReporting(true)} className="flex items-center gap-2 rounded-xl bg-pf-e87722 px-4 py-2.5 text-sm font-bold text-white shadow">
          <Plus className="h-4 w-4" aria-hidden />
          {"Report seva I did"}
        </button>
      </div>

      {/* made afresh when the numbers change: the page translation would otherwise keep showing the old ones */}
      <div key={JSON.stringify(totals)} className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
        {[
          { label: "Verified seva", value: totals.verified, icon: HandHeart },
          { label: "Waiting", value: totals.waiting, icon: Clock },
          { label: "Hours given", value: Math.round(totals.hours * 10) / 10, icon: CalendarDays },
          { label: "Points from seva", value: totals.points, icon: Star },
        ].map((t) => (
          <div key={t.label} className="flex min-w-0 items-center gap-2 rounded-2xl border border-pf-d4af37/30 bg-white p-2.5 shadow-sm sm:p-3 xl:gap-3 xl:p-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pf-fff1d8 text-pf-e87722 xl:h-10 xl:w-10">
              <t.icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <span className="block text-lg font-extrabold text-pf-3e1815 sm:text-xl">{t.value}</span>
              <span className="block text-[11px] font-semibold text-[#8a8580]">{t.label}</span>
            </span>
          </div>
        ))}
      </div>

      <section className="flex flex-col gap-3">
        <h3 className="font-serif text-xl font-bold text-pf-6b1f1f">{"Seva you can join"}</h3>
        {open.length === 0 ? (
          <p className="rounded-xl bg-[#fffbf3] px-4 py-5 text-center text-sm text-pf-6b4f4f">{"No seva activities are open right now. You will get a message when one opens."}</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {open.map((a) => {
              const joined = joinedIds.has(a.id);
              return (
                <li key={a.id} className="flex flex-col overflow-hidden rounded-2xl border border-pf-d4af37/30 bg-white shadow-sm">
                  {a.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={mediaUrl(a.imageUrl)} alt="" className="h-36 w-full object-cover" />
                  )}
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-pf-e87722">
                      {sevaKind(a.category)}
                      {a.phase === "live" ? " · on now" : ""}
                    </p>
                    <p className="font-serif text-lg font-bold text-pf-3e1815">{a.title}</p>
                    <p className="flex items-center gap-1.5 text-xs text-[#595656]">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                      {a.recurrence && a.endsAt
                        ? `${day(a.startsAt)} – ${day(a.endsAt)} · ${a.recurrence.occurrences} days · ${rangeWords(a.recurrence.time)} IST`
                        : `${when(a.startsAt)}${a.endsAt ? ` – ${when(a.endsAt)}` : ""}`}
                    </p>
                    {(a.location || a.city) && (
                      <p className="flex items-center gap-1.5 text-xs text-[#595656]">
                        <MapPin className="h-3.5 w-3.5" aria-hidden />
                        {[a.location, a.city].filter(Boolean).join(", ")}
                      </p>
                    )}
                    {a.description && <p className="line-clamp-3 text-sm text-[#595656]">{a.description}</p>}
                    <p className="text-xs text-pf-6b4f4f">
                      {a.points ? `${a.points} points` : "No points"}
                      {a.givesCertificate ? " · certificate" : ""}
                      {a.capacity ? ` · ${Math.max(0, a.capacity - a.taken)} places left` : ""}
                      {a.contact ? ` · ${a.contact}` : ""}
                    </p>
                    <div className="mt-auto pt-2">
                      {joined ? (
                        <span className="inline-flex rounded-lg bg-[#eaf7ee] px-3 py-2 text-xs font-bold text-[#1e7b3a]">{"You have joined"}</span>
                      ) : (
                        <button
                          type="button"
                          disabled={busy !== null || a.full}
                          onClick={() => act(a.id, () => sevaActivitiesApi.join(a.id), "You have joined. Jai Shri Shyam!")}
                          className="flex items-center gap-2 rounded-lg bg-pf-e87722 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                        >
                          {busy === a.id && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                          {a.full ? "Full" : "Join this seva"}
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="font-serif text-xl font-bold text-pf-6b1f1f">{"My seva record"}</h3>
        {mine.items.length === 0 ? (
          <p className="rounded-xl bg-[#fffbf3] px-4 py-5 text-center text-sm text-pf-6b4f4f">{"Nothing yet. Join a seva above, or report seva you have done."}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {mine.items.map((s) => (
              <li key={s.id} className="flex flex-wrap items-start gap-3 rounded-2xl border border-pf-d4af37/30 bg-white p-4 shadow-sm">
                <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", s.status === "verified" ? "bg-[#eaf7ee] text-[#1e7b3a]" : "bg-pf-fff1d8 text-pf-e87722")}>
                  <HandHeart className="h-5 w-5" aria-hidden />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="font-bold text-pf-3e1815">{s.title}</p>
                  <p className="text-xs text-[#595656]">
                    {sevaKind(s.category)}
                    {" · "}
                    {eventDate(s.sevaDate)}
                    {s.location ? ` · ${s.location}` : ""}
                    {s.hours ? ` · ${s.hours} hours` : ""}
                    {s.activityId ? "" : " · reported by you"}
                  </p>
                  {s.adminNote && s.status !== "verified" && <p className="text-xs text-[#8b1d12]">{s.adminNote}</p>}
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className={cn("rounded-md px-2 py-0.5 text-[11px] font-bold", STATUS[s.status].style)}>{STATUS[s.status].label}</span>
                    {s.status === "verified" && s.points > 0 && <span className="text-xs font-bold text-[#1e7b3a]">+{s.points} points</span>}
                    {s.certificateNumber && s.certificateStatus === "issued" && (
                      <Link href={`/certificates/${s.certificateNumber}`} className="flex items-center gap-1 text-xs font-bold text-pf-e87722 hover:underline">
                        <Award className="h-3.5 w-3.5" aria-hidden />
                        {"Certificate"}
                      </Link>
                    )}
                    {(s.status === "joined" || s.status === "reported") && (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => window.confirm("Withdraw from this seva?") && act(s.id, () => sevaActivitiesApi.cancel(s.id), "Withdrawn.")}
                        className="ml-auto text-xs font-bold text-[#8b1d12] hover:underline disabled:opacity-50"
                      >
                        {"Withdraw"}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {reporting && (
        <ReportDialog
          onClose={() => setReporting(false)}
          onSent={() => {
            setReporting(false);
            toast.show({ tone: "success", message: "Thank you! The team will verify your seva." });
            load();
          }}
        />
      )}
    </div>
  );
}

function ReportDialog({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const [form, setForm] = useState<SevaReport>({ title: "", category: "annadan", location: "", sevaDate: today(), hours: null, description: "", photos: [] });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<SevaReport>) => setForm((f) => ({ ...f, ...patch }));
  const field = "w-full rounded-lg border border-pf-e0b94f/60 bg-white px-3 py-2 text-sm text-pf-3e1815 focus:border-pf-e87722 focus:outline-none";
  const label = "flex flex-col gap-1 text-sm font-bold text-pf-3e1815";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function addPhoto(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Please choose a picture.");
    if (file.size > 5 * 1024 * 1024) return setError("Please choose a picture smaller than 5 MB.");
    setUploading(true);
    setError(null);
    try {
      const { url } = await uploadsApi.upload(file, "seva");
      set({ photos: [...form.photos, url].slice(0, 5) });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "The picture could not be uploaded.");
    } finally {
      setUploading(false);
    }
  }

  async function send() {
    setBusy(true);
    setError(null);
    try {
      await sevaActivitiesApi.report({ ...form, location: form.location?.trim() || null, hours: form.hours || null });
      onSent();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "It could not be sent. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[95] flex items-start justify-center overflow-y-auto bg-pf-12060a/70 p-3 sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Report seva" className="my-6 flex w-full max-w-lg flex-col gap-4 rounded-3xl bg-[#fffaf1] p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-xl font-bold text-pf-6b1f1f">{"Report seva I did"}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs text-pf-6b4f4f">{"Seva you did yourself. The team checks it."}</p>
        <label className={label}>
          {"What seva did you do?"}
          <input value={form.title} onChange={(e) => set({ title: e.target.value.slice(0, 200) })} className={field} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={label}>
            {"Kind of seva"}
            <select value={form.category} onChange={(e) => set({ category: e.target.value })} className={field}>
              {SEVA_KINDS.map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            {"Date"}
            <input type="date" onClick={openPicker} max={today()} value={form.sevaDate} onChange={(e) => set({ sevaDate: e.target.value })} className={field} />
          </label>
          <label className={label}>
            {"Place"}
            <input value={form.location ?? ""} onChange={(e) => set({ location: e.target.value.slice(0, 255) })} className={field} />
          </label>
          <label className={label}>
            {"Hours (optional)"}
            <input type="number" min={0.5} step={0.5} max={240} value={form.hours ?? ""} onChange={(e) => set({ hours: e.target.value ? Number(e.target.value) : null })} className={field} />
          </label>
        </div>
        <label className={label}>
          {"Tell us about it"}
          <textarea rows={3} value={form.description} onChange={(e) => set({ description: e.target.value.slice(0, 2000) })} className={`${field} resize-y`} />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {form.photos.map((url) => (
            <span key={url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl(url)} alt="" className="h-14 w-14 rounded-lg object-cover" />
              <button type="button" aria-label="Remove picture" onClick={() => set({ photos: form.photos.filter((p) => p !== url) })} className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#8b1d12] shadow">
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {form.photos.length < 5 && (
            <label className="flex h-14 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-pf-e0b94f px-3 text-xs font-bold text-pf-e87722">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ImagePlus className="h-4 w-4" aria-hidden />}
              {"Add a photo"}
              <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => void addPhoto(e.target.files?.[0])} />
            </label>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium text-[#8b1d12]">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-bold text-pf-6b1f1f">
            {"Cancel"}
          </button>
          <button
            type="button"
            disabled={busy || uploading || form.title.trim().length < 3 || form.description.trim().length < 10 || !form.sevaDate}
            onClick={send}
            className="flex items-center gap-2 rounded-lg bg-pf-e87722 px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {"Send for verification"}
          </button>
        </div>
      </div>
    </div>
  );
}
