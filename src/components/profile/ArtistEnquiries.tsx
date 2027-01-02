"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Check, Inbox, Loader2, Mail, MapPin, MessageCircle, Phone, RotateCcw } from "lucide-react";
import { ApiError, request } from "@/lib/api";
import { cn } from "@/lib/utils";

export type Enquiry = {
  id: string;
  artistName: string;
  name: string;
  phone: string;
  email: string | null;
  date: string;
  place: string;
  answers: { question: string; answer: string }[];
  status: "new" | "seen" | "done";
  signedIn: boolean;
  createdAt: string;
};

const mine = () => request<Enquiry[]>("/me/artist-enquiries", { method: "GET", auth: true });

/** How many enquiries they have not opened yet, for the badge on the section. */
export function useNewEnquiries(enabled: boolean) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    mine()
      .then((list) => live && setCount(list.filter((e) => e.status === "new").length))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [enabled]);
  return count;
}

const day = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", opts);
const digits = (phone: string) => phone.replace(/[^\d+]/g, "");
const whatsapp = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return `https://wa.me/${d.length === 10 ? `91${d}` : d}`;
};

/**
 * The booking enquiries visitors sent with their Book form: newest first, each with the date, place, their answers and
 * ways to reply (call, WhatsApp, email). Opening one marks it seen; they mark it done once it is settled.
 */
export default function ArtistEnquiries({ onChange }: { onChange?: () => void }) {
  const [list, setList] = useState<Enquiry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [show, setShow] = useState<"open" | "done">("open");

  const load = useCallback(() => {
    setError(null);
    mine()
      .then(setList)
      .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load your enquiries."));
  }, []);
  useEffect(load, [load]);

  async function mark(e: Enquiry, status: Enquiry["status"]) {
    setBusy(e.id);
    try {
      const saved = await request<Enquiry>(`/me/artist-enquiries/${e.id}`, { method: "PATCH", body: { status }, auth: true });
      setList((l) => l?.map((x) => (x.id === e.id ? saved : x)) ?? null);
      onChange?.();
    } catch {
      // stays as it was
    } finally {
      setBusy(null);
    }
  }

  if (error)
    return (
      <div className="rounded-3xl bg-white p-6 text-center text-sm text-[#595656] shadow-sm">
        <p>{error}</p>
        <button type="button" onClick={load} className="mt-3 rounded-full bg-pf-e87722 px-5 py-2 font-semibold text-white">
          {"Try again"}
        </button>
      </div>
    );
  if (!list)
    return (
      <div className="flex justify-center p-10">
        <Loader2 className="h-6 w-6 animate-spin text-pf-e87722" aria-label="Loading" />
      </div>
    );

  const open = list.filter((e) => e.status !== "done");
  const done = list.filter((e) => e.status === "done");
  const shown = show === "open" ? open : done;

  return (
    <section id="enquiries" className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-pf-3e1815">{"Booking enquiries"}</h2>
          <p className="text-sm text-[#595656]">{"Sent with the Book form on your page. Reply by call, WhatsApp or email."}</p>
        </div>
        <div role="tablist" className="flex rounded-full bg-pf-fff1d8 p-1 text-[13px] font-semibold">
          {([["open", `Open · ${open.length}`], ["done", `Done · ${done.length}`]] as const).map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={show === k} onClick={() => setShow(k)} className={cn("rounded-full px-4 py-1.5 transition-colors", show === k ? "bg-white text-pf-6b1f1f shadow-sm" : "text-pf-9a4b06")}>
              {label}
            </button>
          ))}
        </div>
      </header>

      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-pf-e0b94f/60 bg-white px-6 py-12 text-center">
          <Inbox className="h-8 w-8 text-pf-e87722" aria-hidden />
          <p className="font-semibold text-pf-3e1815">{show === "open" ? "No enquiries yet" : "Nothing marked done yet"}</p>
          {show === "open" && <p className="max-w-sm text-sm text-[#595656]">{"When someone presses Book on your page, their request shows here and you get a notification."}</p>}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((e) => (
            <li key={e.id} className={cn("rounded-3xl border bg-white p-5 shadow-sm", e.status === "new" ? "border-pf-e87722/60" : "border-pf-e0b94f/40")}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-[17px] font-bold text-pf-3e1815">
                    {e.name}
                    {e.status === "new" && <span className="rounded-full bg-pf-e87722 px-2 py-0.5 text-[11px] font-bold text-white">{"New"}</span>}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-[#595656]">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="h-4 w-4 text-pf-e87722" aria-hidden /> {day(e.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-pf-e87722" aria-hidden /> {e.place}
                    </span>
                  </p>
                </div>
                <p className="text-[12px] text-[#8c8c8c]">{`Sent ${new Date(e.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}</p>
              </div>

              {e.answers.length > 0 && (
                <dl className="mt-3 grid gap-2 rounded-2xl bg-[#fffaf3] p-3 text-[14px] sm:grid-cols-2">
                  {e.answers.map((a) => (
                    <div key={a.question}>
                      <dt className="text-[12px] font-semibold text-[#8c7a6b]">{a.question}</dt>
                      <dd className="whitespace-pre-line text-pf-3e1815">{a.answer}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a href={`tel:${digits(e.phone)}`} onClick={() => e.status === "new" && void mark(e, "seen")} className="flex items-center gap-1.5 rounded-full bg-pf-e87722 px-4 py-2 text-[13px] font-bold text-white">
                  <Phone className="h-4 w-4" aria-hidden /> {e.phone}
                </a>
                <a href={whatsapp(e.phone)} target="_blank" rel="noopener noreferrer" onClick={() => e.status === "new" && void mark(e, "seen")} className="flex items-center gap-1.5 rounded-full border border-green-600/40 px-4 py-2 text-[13px] font-bold text-green-700">
                  <MessageCircle className="h-4 w-4" aria-hidden /> {"WhatsApp"}
                </a>
                {e.email && (
                  <a href={`mailto:${e.email}`} onClick={() => e.status === "new" && void mark(e, "seen")} className="flex items-center gap-1.5 rounded-full border border-pf-e0b94f/70 px-4 py-2 text-[13px] font-bold text-pf-6b1f1f">
                    <Mail className="h-4 w-4" aria-hidden /> {"Email"}
                  </a>
                )}
                <span className="flex-1" />
                {e.status === "new" && (
                  <button type="button" disabled={busy === e.id} onClick={() => void mark(e, "seen")} className="rounded-full px-3 py-2 text-[13px] font-semibold text-pf-9a4b06 hover:bg-pf-fff1d8">
                    {"Mark as seen"}
                  </button>
                )}
                {e.status !== "done" ? (
                  <button type="button" disabled={busy === e.id} onClick={() => void mark(e, "done")} className="flex items-center gap-1.5 rounded-full border border-pf-e0b94f/70 px-4 py-2 text-[13px] font-semibold text-pf-6b1f1f hover:bg-pf-fff1d8 disabled:opacity-60">
                    {busy === e.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />} {"Done"}
                  </button>
                ) : (
                  <button type="button" disabled={busy === e.id} onClick={() => void mark(e, "seen")} className="flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold text-pf-9a4b06 hover:bg-pf-fff1d8">
                    <RotateCcw className="h-4 w-4" aria-hidden /> {"Open again"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
