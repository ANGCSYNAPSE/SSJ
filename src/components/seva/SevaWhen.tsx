"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock, Loader2 } from "lucide-react";
import { openPicker } from "@/lib/utils";
import { API_URL } from "@/lib/api";

/** What is booked on one day: sevas the team has set, and sevas asked for, in all and per time range. */
interface BookedDay {
  date: string;
  confirmed: number;
  requested: number;
  times: Record<string, { confirmed: number; requested: number }>;
}

/** One of the team's time slots (made in admin): a range, an optional name, and how many it takes (0 = no limit). */
interface Slot {
  time: string;
  label: string;
  capacity: number;
}
/** Used until the server says which slots the team has made. */
const DEFAULT_SLOTS: Slot[] = ["06:00-09:00", "09:00-12:00", "12:00-15:00", "15:00-18:00", "18:00-21:00"].map((time) => ({ time, label: "", capacity: 0 }));
const toSlot = (v: unknown): Slot | null =>
  typeof v === "string" ? { time: v, label: "", capacity: 0 } : v && typeof v === "object" && typeof (v as Slot).time === "string" ? { time: (v as Slot).time, label: String((v as Slot).label ?? ""), capacity: Number((v as Slot).capacity) || 0 } : null;
const STRIP_DAYS = 14;

const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return isoOf(d);
};
const hour = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
};
/** "12:00-15:00" → "12 pm – 3 pm". */
export const rangeWords = (range: string) => (range === "any" ? "Any time" : `${hour(range.slice(0, 5))} – ${hour(range.slice(6))}`);
const partOfDay = (range: string) => {
  const h = Number(range.slice(0, 2));
  return h < 12 ? "Morning" : h < 16 ? "Afternoon" : "Evening";
};
const longDay = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

const busyWords = (confirmed: number, requested: number) =>
  [confirmed && `${confirmed} set`, requested && `${requested} asked`].filter(Boolean).join(" · ") || "Free";

/**
 * The first thing a seva asks: the day, then the time range. Under each day and range it shows how many sevas the team has
 * already set there and how many are asked for (never who), so a devotee can choose a quieter time. Nothing is refused: many
 * may ask for the same time, and the team sets the final day and time and tells them.
 */
export default function SevaWhen({ seva, today, date, time, onDate, onTime }: { seva: string; today: string; date: string; time: string; onDate: (date: string) => void; onTime: (time: string) => void }) {
  const [slots, setSlots] = useState<Slot[]>(DEFAULT_SLOTS);
  const [days, setDays] = useState<Map<string, BookedDay>>(new Map());
  const [loaded, setLoaded] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  // the next weeks at once, and later days as they are chosen
  const want = date && date >= today && !loaded.has(date) ? date : !loaded.has(today) ? today : null;
  useEffect(() => {
    if (!want) return;
    let live = true;
    setLoading(true);
    fetch(`${API_URL}/api/v1/donations/schedule?seva=${encodeURIComponent(seva)}&from=${want}&days=31`)
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (!live) return;
        const data = body?.data as { slots?: unknown[]; days?: BookedDay[] } | undefined;
        const made = (data?.slots ?? []).map(toSlot).filter((x): x is Slot => Boolean(x));
        if (made.length) setSlots(made);
        setDays((prev) => {
          const next = new Map(prev);
          (data?.days ?? []).forEach((d) => next.set(d.date, d));
          return next;
        });
        setLoaded((prev) => {
          const next = new Set(prev);
          for (let i = 0; i < 31; i += 1) next.add(addDays(want, i));
          return next;
        });
      })
      .catch(() => live && setLoaded((prev) => new Set(prev).add(want)))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [seva, want]);

  const strip = useMemo(() => Array.from({ length: STRIP_DAYS }, (_, i) => addDays(today, i)), [today]);
  const chosen = date ? days.get(date) : undefined;

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-[#e0b94f]/60 bg-gradient-to-br from-[#fffdf8] to-[#fdf3dc] p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e87722] text-white">
          <CalendarDays className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <p className="text-[15px] font-bold text-[#6b1f1f]">{"When would you like this seva done?"}</p>
          <p className="text-[12.5px] leading-relaxed text-[#7a5a3a]">{"Choose a day and a time. You can see how busy each day is. Many devotees may choose the same time: our team sets the final time and lets you know."}</p>
        </div>
      </div>

      {/* the next two weeks, with how many sevas each day has */}
      <div className="-mx-1 flex min-w-0 snap-x gap-2 overflow-x-auto overscroll-x-contain px-1 pb-1.5 [scrollbar-width:thin]" role="listbox" aria-label="Choose a day">
        {strip.map((d) => {
          const info = days.get(d);
          const count = (info?.confirmed ?? 0) + (info?.requested ?? 0);
          const on = d === date;
          const dt = new Date(`${d}T12:00:00`);
          return (
            <button
              key={d}
              type="button"
              role="option"
              aria-selected={on}
              onClick={() => onDate(d)}
              className={`flex w-[68px] shrink-0 flex-col items-center gap-0.5 rounded-xl border px-1 py-2 text-center transition-all ${on ? "border-[#e87722] bg-[#e87722] text-white shadow-md" : "border-[#eadfd2] bg-white text-[#6b1f1f] hover:border-[#e87722]"}`}
            >
              <span className={`text-[10.5px] font-semibold uppercase ${on ? "text-white/85" : "text-[#9a7a52]"}`}>{d === today ? "Today" : dt.toLocaleDateString("en-IN", { weekday: "short" })}</span>
              <span className="text-lg font-extrabold leading-none">{dt.getDate()}</span>
              <span className={`text-[10.5px] ${on ? "text-white/85" : "text-[#9a7a52]"}`}>{dt.toLocaleDateString("en-IN", { month: "short" })}</span>
              <span className={`mt-0.5 rounded-full px-1.5 text-[10px] font-bold ${on ? "bg-white/25" : count ? "bg-[#fde9cf] text-[#a84908]" : "bg-[#eaf7ee] text-[#1e7b3a]"}`}>{count ? `${count} seva${count > 1 ? "s" : ""}` : "Free"}</span>
            </button>
          );
        })}
      </div>

      <label className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-[#444]">
        {"Another day:"}
        <input
          type="date"
          value={date}
          min={today}
          onClick={openPicker}
          onChange={(e) => onDate(e.target.value)}
          className="h-10 rounded-xl border border-[#e8ddd0] bg-white px-3 text-sm text-[#3e1815] shadow-sm focus:border-[#e87722] focus:outline-none focus:ring-4 focus:ring-[#e87722]/15"
        />
      </label>

      {date && (
        <div className="gs-rise flex flex-col gap-3 rounded-xl bg-white/85 p-3.5">
          <p className="flex flex-wrap items-center gap-2 text-[13.5px] font-bold text-[#6b1f1f]">
            <Clock className="h-4 w-4 text-[#e87722]" aria-hidden />
            {longDay(date)}
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#e87722]" aria-label="Loading" />}
            {chosen && <span className="rounded-full bg-[#fde9cf] px-2 py-0.5 text-[11px] font-bold text-[#a84908]">{`${busyWords(chosen.confirmed, chosen.requested)} on this day`}</span>}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {[...slots, { time: "any", label: "", capacity: 0 }].map(({ time: s, label, capacity }) => {
              const b = chosen?.times[s];
              const on = s === time;
              const busy = (b?.confirmed ?? 0) + (b?.requested ?? 0);
              const full = capacity > 0 && busy >= capacity;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onTime(s)}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all ${on ? "border-[#e87722] bg-[#e87722] text-white shadow-md" : "border-[#eadfd2] bg-white text-[#3e1815] hover:border-[#e87722]"}`}
                >
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-bold">{rangeWords(s)}</span>
                    <span className={`block text-[11px] ${on ? "text-white/85" : "text-[#8c7f72]"}`}>{s === "any" ? "Whenever suits the team" : label || partOfDay(s)}</span>
                  </span>
                  {s !== "any" && (
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${on ? "bg-white/25 text-white" : full ? "bg-[#fde2e2] text-[#b42318]" : busy ? "bg-[#fde9cf] text-[#a84908]" : "bg-[#eaf7ee] text-[#1e7b3a]"}`}>
                      {capacity > 0 ? (full ? `Full · ${busy}/${capacity}` : `${capacity - busy} of ${capacity} left`) : busyWords(b?.confirmed ?? 0, b?.requested ?? 0)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-[11.5px] leading-relaxed text-[#8c7f72]">{"“Set” means the team has fixed a seva at that time; “asked” means devotees have asked for it. You can still choose a busy or full time: the team will fit you in and tell you the final time."}</p>
        </div>
      )}
    </section>
  );
}
