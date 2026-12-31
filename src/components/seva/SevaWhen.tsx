"use client";

import { useEffect, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { API_BASE } from "@/lib/api";

const DAY_MS = 86400000;
export const indiaToday = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const addDays = (day: string, count: number) => new Date(Date.parse(day) + count * DAY_MS).toISOString().slice(0, 10);
const dayCount = (start: string, end: string) => (Date.parse(end) - Date.parse(start)) / DAY_MS + 1;
const civilDate = (day: string) => new Date(`${day}T00:00:00Z`);
const monthStart = (day: string) => `${day.slice(0, 7)}-01`;
const shiftMonth = (month: string, amount: number) => {
  const date = civilDate(month);
  date.setUTCMonth(date.getUTCMonth() + amount);
  return date.toISOString().slice(0, 10);
};

export interface SevaDates {
  start: string;
  end: string;
  repeat: boolean;
}

export function selectedDates({ start, end, repeat }: SevaDates) {
  if (!start) return [];
  if (!repeat) return [start];
  const count = dayCount(start, end);
  return count >= 2 && count <= 366 ? Array.from({ length: count }, (_, index) => addDays(start, index)) : [];
}

const hour = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
};
export const rangeWords = (range: string) => range === "any" ? "Any time" : `${hour(range.slice(0, 5))} – ${hour(range.slice(6))}`;
const dayLabel = (day: string) => civilDate(day).toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });

export function datesLabel(dates: string[]) {
  if (dates.length === 1) return dayLabel(dates[0]);
  return `${dates.length} days · ${dayLabel(dates[0])} – ${dayLabel(dates[dates.length - 1])}`;
}

interface Entry {
  first: string;
  last: string;
  dates?: string[];
  time: string;
  daily: boolean;
  title: string;
  by?: string;
  confirmed: boolean;
}

function entryTime(entry: Entry) {
  if (!entry.time.includes("-")) return entry.time === "any" ? "Any time" : hour(entry.time);
  if (!entry.daily && entry.first !== entry.last) {
    const [start, end] = entry.time.split("-");
    return dayLabel(entry.first) + " " + hour(start) + " – " + dayLabel(entry.last) + " " + hour(end);
  }
  return rangeWords(entry.time);
}

const nav = "grid size-10 place-items-center rounded-lg border border-[#eadfd2] text-[#6b1f1f] hover:bg-[#fff2de] disabled:opacity-35";
export default function SevaWhen({ today, value, onDates }: {
  today: string;
  value: SevaDates;
  onDates: (dates: SevaDates) => void;
}) {
  const [editing, setEditing] = useState<"start" | "end" | null>(null);
  const [month, setMonth] = useState(monthStart(value.end || value.start || today));
  const [viewDay, setViewDay] = useState(value.end || value.start || today);
  const nextMonth = shiftMonth(month, 1);
  const daysInMonth = dayCount(month, nextMonth) - 1;
  const { current, retry } = useCalendar(month, daysInMonth);
  const entriesFor = (day: string) => current?.data?.filter((item) =>
    item.dates ? item.dates.includes(day) : item.first <= day && day <= item.last
  ) ?? [];
  const agenda = entriesFor(viewDay);
  const dates = selectedDates(value);
  const selected = new Set(value.start ? [value.start, ...dates] : []);
  function navigate(day: string) {
    if (!day) return;
    setMonth(monthStart(day));
    setViewDay(day);
  }

  function pickDay(day: string) {
    setViewDay(day);
    if (!value.repeat || !value.start || editing === "start") {
      const keepEnd = value.end > day && dayCount(day, value.end) <= 366;
      onDates({ ...value, start: day, end: keepEnd ? value.end : "" });
      setEditing(value.repeat && !keepEnd ? "end" : null);
    } else if ((editing === "end" || !value.end) && day > value.start && dayCount(value.start, day) <= 366) {
      onDates({ ...value, end: day });
      setEditing(null);
    }
  }

  return (
    <section className="flex min-w-0 flex-col gap-4 text-[#6b1f1f]">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Request frequency">
        {[false, true].map((repeat) => (
          <button key={String(repeat)} type="button" aria-pressed={repeat === value.repeat}
            onClick={() => {
              if (value.repeat !== repeat) {
                setEditing(null);
                onDates({ repeat, start: value.start, end: "" });
                navigate(value.start);
              }
            }}
            className={`rounded-lg border px-4 py-2 text-xs font-semibold ${repeat === value.repeat ? "border-[#b55313] bg-[#ffebd7] text-[#6b1f1f]" : "border-[#eadfd2] bg-white text-[#6b1f1f]"}`}>
            {repeat ? "Daily" : "One day"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {(["start", "end"] as const).map((key) => key === "end" && !value.repeat ? null : (
          <button type="button" key={key} disabled={key === "end" && !value.start}
            aria-pressed={editing === key} onClick={() => {
              setEditing(key);
              navigate(value[key] || (key === "end" ? addDays(value.start, 1) : today));
            }}
            className={`rounded-lg border p-2 text-left text-xs disabled:opacity-50 ${value.repeat ? "" : "col-span-2"} ${editing === key ? "border-[#b55313] bg-[#fff6e8]" : "border-[#eadfd2]"}`}>
            <span className="flex items-center gap-2"><CalendarDays className="size-4" />{!value.repeat ? "Date" : key === "start" ? "First day" : "Last day"}</span>
            <strong className="mt-2 block">{value[key] ? dayLabel(value[key]) : "Choose date"}</strong>
          </button>
        ))}
      </div>
      {value.repeat && value.start && <div className="flex justify-between text-xs">
        <span>{dates.length ? dates.length + " daily sessions" : "Choose the last day (up to 366 days)"}</span>
        <button type="button" className="underline" onClick={() => { setEditing(null); onDates({ repeat: true, start: "", end: "" }); }}>Clear dates</button>
      </div>}
      <div className="rounded-xl border border-[#eadfd2] bg-white p-2 sm:p-4">
        <div className="flex items-center justify-between gap-2 pb-2">
          <button type="button" className={nav} aria-label="Previous month" disabled={month <= monthStart(today)}
            onClick={() => { const previous = shiftMonth(month, -1); navigate(previous < today ? today : previous); }}>
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <h4 className="text-sm font-bold text-[#6b1f1f]" aria-live="polite">{civilDate(month).toLocaleDateString("en-IN", { timeZone: "UTC", month: "long", year: "numeric" })}</h4>
          <button type="button" className={nav} aria-label="Next month" onClick={() => navigate(nextMonth)}>
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-y-2 text-center">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span key={day} className="pb-1 text-[11px] font-semibold text-[#7a5a3a]">{day}</span>)}
          {Array.from({ length: (civilDate(month).getUTCDay() + 6) % 7 }, (_, index) => <span key={`blank-${index}`} />)}
          {Array.from({ length: daysInMonth }, (_, index) => {
            const day = addDays(month, index);
            const info = entriesFor(day);
            const hasBooking = info.some((entry) => entry.confirmed);
            const isSelected = selected.has(day);
            const focused = day === viewDay;
            const outOfRange = value.repeat && value.start && (editing === "end" || (!value.end && editing !== "start")) && (day <= value.start || dayCount(value.start, day) > 366);
            return (
              <button type="button" key={day} disabled={day < today || Boolean(outOfRange)} aria-pressed={isSelected}
                aria-current={day === today ? "date" : undefined}
                aria-label={dayLabel(day) + (hasBooking ? ", has booked times" : "")}
                onClick={() => pickDay(day)}
                className={`relative flex min-w-0 min-h-12 flex-col items-center justify-center gap-0.5 text-xs font-semibold text-[#6b1f1f] focus-visible:z-10 focus-visible:outline-[#b55313] disabled:opacity-35
                  ${isSelected ? "bg-[#ffebd7]" : "hover:bg-[#fff6e8]"} ${focused ? "rounded-lg ring-1 ring-inset ring-[#b55313]" : ""}`}>
                {index + 1}
                <span aria-hidden className={`size-1.5 rounded-full ${hasBooking ? "bg-[#b55313]" : "bg-transparent"}`} />
              </button>
            );
          })}
        </div>

        <p className="mt-2 text-xs text-[#745231]">● Has booked times. Select a day to see its schedule.</p>
        <div className="mt-2 border-t border-[#eadfd2] pt-2">
        <h4 className="flex items-center gap-2 text-sm font-bold text-[#6b1f1f]"><Clock className="size-4 text-[#b55313]" aria-hidden />{dayLabel(viewDay)} · IST</h4>
        {!current ? <p className="mt-2 text-xs text-[#7a5a3a]" role="status">Loading bookings…</p> :
          !current.data ? (
            <p className="mt-2 text-xs text-[#7a5a3a]" role="status">
              Bookings could not be loaded. <button type="button" className="font-semibold underline" onClick={() => retry()}>Retry</button>
            </p>
          ) : agenda.length ? (
            <Entries items={agenda} />
          ) : <p className="mt-2 text-xs">No sevas on this day.</p>}
        </div>
      </div>
    </section>
  );
}

function useCalendar(month: string, daysInMonth?: number) {
  const [result, setResult] = useState<{ key: string; data?: Entry[] }>();
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const refresh = () => setReload((n) => n + 1);
    window.addEventListener("seva-booked", refresh);
    return () => window.removeEventListener("seva-booked", refresh);
  }, []);
  const requestKey = `${month}:${daysInMonth}:${reload}`;
  const current = result?.key === requestKey ? result : undefined;



  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE}/api/v1/donations/calendar?from=${month}${daysInMonth ? "&days=" + daysInMonth : ""}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Schedule unavailable");
        const { data } = await response.json() as { data: Entry[] };
        if (!controller.signal.aborted) setResult({ key: requestKey, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key: requestKey });
      });
    return () => controller.abort();
  }, [month, daysInMonth, requestKey]);

  return { current, retry: () => setReload((n) => n + 1) };
}

function Entries({ items, showDates = false }: { items: Entry[]; showDates?: boolean }) {
  return (
    <ul className="max-h-64 divide-y divide-[#eadfd2] overflow-y-auto text-sm text-[#6b1f1f]">
      {items.map((entry, i) => {
        const sparse = entry.dates && entry.dates.length !== dayCount(entry.first, entry.last);
        return (
          <li key={i} className="space-y-2 break-words py-4">
            <div className="flex items-start justify-between gap-2">
              <strong>{entry.title}</strong>
              <span className="rounded-lg bg-[#fff2de] px-2 text-xs leading-6">{entry.confirmed ? "Confirmed" : "Requested"}</span>
            </div>
            {entry.by && <p className="text-xs">Seva by {entry.by}</p>}
            <p className="text-xs text-[#745231]">
              {showDates && (entry.daily || entry.first === entry.last) && (
                sparse ? entry.dates?.map(dayLabel).join(", ") : entry.first === entry.last ? dayLabel(entry.first) : dayLabel(entry.first) + " – " + dayLabel(entry.last)
              )}
              <span className="block">{entryTime(entry)} IST</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function PublicSevas() {
  const { current, retry } = useCalendar(indiaToday());
  if (!current) return <p role="status">Loading sevas…</p>;
  if (!current.data) return <button type="button" onClick={retry}>Schedule unavailable. Retry</button>;
  return current.data.length ? <SevaCarousel items={current.data} /> : <p>No sevas scheduled yet.</p>;
}


function SevaCarousel({ items }: { items: Entry[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const count = items.length;
  const active = index % count;
  const entry = items[active];

  useEffect(() => {
    if (count < 2 || paused || hovering || focused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex(i => (i + 1) % count), 5500);
    return () => window.clearInterval(timer);
  }, [count, paused, hovering, focused]);

  return (
    <section aria-label="Upcoming sevas" aria-roledescription="carousel"
      onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}
      onFocus={() => setFocused(true)} onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      className="overflow-hidden rounded-2xl border border-[#ecd7bb] bg-gradient-to-br from-[#fff9ee] to-white p-4">
      <div key={active} className="seva-slide min-h-36 space-y-2">
        <div className="flex items-start justify-between gap-3">
          <h3 className="break-words font-serif text-xl font-bold">{entry.title}</h3>
          <span className="shrink-0 rounded-full bg-[#ffebcf] px-2.5 py-1 text-xs font-semibold">{entry.confirmed ? "Confirmed" : "Requested"}</span>
        </div>
        {entry.by && <p className="break-words text-sm">Seva by <strong>{entry.by}</strong></p>}
        <p className="text-sm text-[#745231]">
          {entry.dates?.length ? datesLabel(entry.dates) : entry.first === entry.last ? dayLabel(entry.first) : `${dayLabel(entry.first)} – ${dayLabel(entry.last)}`}
        </p>
        <p className="flex items-center gap-2 text-sm font-semibold"><Clock className="size-4" aria-hidden />{entryTime(entry)} IST</p>
      </div>
      {count > 1 && <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#ecd7bb] pt-2 text-sm">
        <button type="button" className={nav} aria-label="Previous seva" onClick={() => setIndex((active + count - 1) % count)}><ChevronLeft className="size-4" /></button>
        <span>{active + 1} / {count}</span>
        <button type="button" className="underline" onClick={() => setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>
        <button type="button" className={nav} aria-label="Next seva" onClick={() => setIndex((active + 1) % count)}><ChevronRight className="size-4" /></button>
      </div>}
      <style jsx>{`
        @media (prefers-reduced-motion: no-preference) {
          .seva-slide { animation: seva-enter 320ms ease-out; }
          @keyframes seva-enter {
            from { opacity: 0; transform: translateX(-1.5rem); }
            to { opacity: 1; transform: translateX(0); }
          }
        }
      `}</style>
    </section>
  );
}
