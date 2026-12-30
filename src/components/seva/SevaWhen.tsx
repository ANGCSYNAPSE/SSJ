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
export const validTime = (value: string) => value === "any" || (/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(value) && value.slice(0, 5) < value.slice(6));
const dayLabel = (day: string) => civilDate(day).toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });

export function datesLabel(dates: string[]) {
  if (dates.length === 1) return dayLabel(dates[0]);
  return `${dates.length} days · ${dayLabel(dates[0])} – ${dayLabel(dates[dates.length - 1])}`;
}

interface Counts {
  confirmed: number;
  requested: number;
}

interface BookedDay extends Counts {
  date: string;
  times: Record<string, Counts>;
}

interface Slot {
  time: string;
  label: string;
  capacity: number;
}

const DEFAULT_SLOTS: Slot[] = ["06:00-09:00", "09:00-12:00", "12:00-15:00", "15:00-18:00", "18:00-21:00"].map((time) => ({ time, label: "", capacity: 0 }));

interface Schedule {
  slots: Array<Slot | string>;
  days: BookedDay[];
}

const field = "h-10 w-full min-w-0 rounded-lg border border-[#e8ddd0] bg-white px-2 text-sm text-[#3e1815] focus:border-[#e87722] focus:outline-none focus:ring-2 focus:ring-[#e87722]/30";
const nav = "grid size-10 place-items-center rounded-lg border border-[#eadfd2] text-[#6b1f1f] hover:bg-[#fff2de] disabled:opacity-35";
const countLabel = ({ confirmed, requested }: Counts) =>
  [confirmed ? `${confirmed} booked` : "", requested ? `${requested} requested` : ""].filter(Boolean).join(" · ") || "Free";

function overlaps(a: string, b: string) {
  return a !== "any" && b !== "any" && a.slice(0, 5) < b.slice(6) && b.slice(0, 5) < a.slice(6);
}

export default function SevaWhen({ seva, today, value, time, onDates, onTime }: {
  seva: string;
  today: string;
  value: SevaDates;
  time: string;
  onDates: (dates: SevaDates) => void;
  onTime: (time: string) => void;
}) {
  const [month, setMonth] = useState(monthStart(value.end || value.start || today));
  const [viewDay, setViewDay] = useState(value.end || value.start || today);
  const [result, setResult] = useState<{ key: string; data?: Schedule }>();
  const [reload, setReload] = useState(0);
  const [custom, setShowCustom] = useState<boolean | null>(null);
  const [from, setFrom] = useState(time.includes("-") ? time.split("-")[0] : "");
  const [to, setTo] = useState(time.includes("-") ? time.split("-")[1] : "");
  const nextMonth = shiftMonth(month, 1);
  const daysInMonth = dayCount(month, nextMonth) - 1;
  const requestKey = `${seva}:${month}:${reload}`;
  const current = result?.key === requestKey ? result : undefined;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE}/api/v1/donations/schedule?seva=${encodeURIComponent(seva)}&from=${month}&days=${daysInMonth}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Schedule unavailable");
        const { data } = await response.json() as { data: Schedule };
        if (!controller.signal.aborted) setResult({ key: requestKey, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key: requestKey });
      });
    return () => controller.abort();
  }, [seva, month, daysInMonth, requestKey]);

  const booked = new Map(current?.data?.days.map((day) => [day.date, day]));
  const slots = current?.data?.slots.map((slot) => typeof slot === "string" ? { time: slot, label: "", capacity: 0 } : slot) ?? DEFAULT_SLOTS;
  const showCustom = custom ?? (Boolean(time && time !== "any") && !slots.some((slot) => slot.time === time));
  const agenda = Object.entries(booked.get(viewDay)?.times ?? {}).sort(([a], [b]) => a.localeCompare(b));
  const dates = selectedDates(value);
  const selected = new Set(value.start ? [value.start, ...dates] : []);
  const maxEnd = value.start ? addDays(value.start, 365) : undefined;

  function navigate(day: string) {
    if (!day) return;
    setMonth(monthStart(day));
    setViewDay(day);
  }

  function pickDay(day: string) {
    setViewDay(day);
    if (!value.repeat || !value.start) onDates({ ...value, start: day, end: "" });
    else if (!value.end && day !== value.start) {
      const [start, end] = [value.start, day].sort();
      if (dayCount(start, end) <= 366) onDates({ repeat: true, start, end });
    }
  }

  function changeCustom(start: string, end: string) {
    setFrom(start);
    setTo(end);
    const range = `${start}-${end}`;
    onTime(validTime(range) ? range : "");
  }

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-[#e0b94f]/60 bg-[#fffaf0] p-3 sm:p-5">
      <div className="flex items-start gap-3">
        <CalendarDays className="mt-0.5 size-5 shrink-0 text-[#b55313]" aria-hidden />
        <div>
          <h3 className="font-bold text-[#6b1f1f]">When would you like this seva done?</h3>
          <p className="text-xs leading-relaxed text-[#7a5a3a]">Choose one day or request the same time every day in a date range. Our team confirms the schedule.</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Request frequency">
        {[false, true].map((repeat) => (
          <button key={String(repeat)} type="button" aria-pressed={repeat === value.repeat}
            onClick={() => {
              if (value.repeat !== repeat) {
                onDates({ repeat, start: value.start, end: "" });
                navigate(value.start);
              }
            }}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold ${repeat === value.repeat ? "border-[#b55313] bg-[#ffebd7] text-[#6b1f1f]" : "border-[#eadfd2] bg-white text-[#6b1f1f]"}`}>
            {repeat ? "Every day in a range" : "One day"}
          </button>
        ))}
      </div>

      <div className={`grid gap-2 ${value.repeat ? "sm:grid-cols-2" : ""}`}>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-[#6b1f1f]">
          {value.repeat ? "First day" : "Requested day"}
          <input type="date" min={today} value={value.start} className={field} onChange={(e) => {
            const start = e.target.value;
            const count = dayCount(start, value.end);
            onDates({ ...value, start, end: count >= 2 && count <= 366 ? value.end : "" });
            navigate(start);
          }} />
        </label>
        {value.repeat && (
          <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-[#6b1f1f]">
            Last day (inclusive)
            <input type="date" min={value.start ? addDays(value.start, 1) : today} max={maxEnd} disabled={!value.start} value={value.end} className={field}
              onChange={(e) => {
                onDates({ ...value, end: e.target.value });
                navigate(e.target.value);
              }} />
          </label>
        )}
      </div>
      {value.repeat && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs font-semibold text-[#7a5a3a]">
          <p aria-live="polite">
            {dates.length ? `${dates.length} daily sessions selected. Tap a day to see its bookings.` :
              value.end ? "Choose a range of 2 to 366 days." : value.start ? "Choose the last day to complete your range." : "Choose the first day of your range."}
          </p>
          {value.start && (
            <button type="button" className="text-[#933e0c] underline" onClick={() => onDates({ repeat: true, start: "", end: "" })}>
              Clear dates
            </button>
          )}
        </div>
      )}

      <div className="rounded-xl border border-[#eadfd2] bg-white p-2 sm:p-3">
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
        <div className="grid grid-cols-7 gap-y-1 text-center">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span key={day} className="pb-1 text-[11px] font-semibold text-[#7a5a3a]">{day}</span>)}
          {Array.from({ length: (civilDate(month).getUTCDay() + 6) % 7 }, (_, index) => <span key={`blank-${index}`} />)}
          {Array.from({ length: daysInMonth }, (_, index) => {
            const day = addDays(month, index);
            const info = booked.get(day);
            const isSelected = selected.has(day);
            const focused = day === viewDay;
            const outOfRange = value.repeat && value.start && !value.end && Math.abs(dayCount(value.start, day) - 1) >= 366;
            return (
              <button type="button" key={day} disabled={day < today || Boolean(outOfRange)} aria-pressed={isSelected}
                aria-current={day === today ? "date" : undefined}
                aria-label={`${dayLabel(day)}${current?.data ? `, ${info ? countLabel(info) : "free"}` : ""}`}
                onClick={() => pickDay(day)}
                className={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 text-xs font-semibold text-[#6b1f1f] focus-visible:z-10 focus-visible:outline-[#b55313] disabled:opacity-35
                  ${isSelected ? "bg-[#ffebd7]" : "hover:bg-[#fff6e8]"} ${focused ? "rounded-lg ring-1 ring-inset ring-[#b55313]" : ""}`}>
                {index + 1}
                <span className="flex h-1.5 gap-0.5" aria-hidden>
                  {!!info?.confirmed && <span className="size-1.5 rounded-full bg-[#b42318]" />}
                  {!!info?.requested && <span className="size-1.5 rounded-full bg-[#9a690f]" />}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-[#eadfd2] pt-2 text-[11px] font-medium text-[#745231]">
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#b42318]" />Booked time</span>
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#9a690f]" />Requested time</span>
        </div>
      </div>

      <div className="rounded-xl border border-[#eadfd2] bg-white p-3">
        <h4 className="flex items-center gap-2 text-sm font-bold text-[#6b1f1f]"><Clock className="size-4 text-[#b55313]" aria-hidden />{dayLabel(viewDay)} · IST</h4>
        {!current ? <p className="mt-2 text-xs text-[#7a5a3a]" role="status">Loading bookings…</p> :
          !current.data ? (
            <p className="mt-2 text-xs text-[#7a5a3a]" role="status">
              Bookings could not be loaded. <button type="button" className="font-semibold underline" onClick={() => setReload((n) => n + 1)}>Retry</button>
            </p>
          ) : agenda.length ? (
            <ul className="mt-2 space-y-1 text-xs text-[#6b1f1f]">
              {agenda.map(([range, counts]) => <li key={range} className="flex flex-wrap justify-between gap-x-2 rounded-md bg-[#fff6e8] px-2 py-1.5"><span>{rangeWords(range)}</span><span className="font-semibold">{countLabel(counts)}</span></li>)}
            </ul>
          ) : <p className="mt-2 text-xs text-[#7a5a3a]">No bookings or requests for this day.</p>}
      </div>

      {value.start && (
        <div className="flex flex-col gap-2">
          <h4 className="text-sm font-bold text-[#6b1f1f]">{value.repeat ? "Preferred daily time (IST)" : "Preferred time (IST)"}</h4>
          <div className="grid gap-2 sm:grid-cols-2">
            {[...slots, { time: "any", label: "", capacity: 0 }].map((slot) => {
              const active = !showCustom && time === slot.time;
              const overlap = agenda.some(([range, counts]) => counts.confirmed > 0 && overlaps(range, slot.time));
              const exact = booked.get(viewDay)?.times[slot.time];
              const remaining = Math.max(0, slot.capacity - (exact?.confirmed ?? 0) - (exact?.requested ?? 0));
              const capacityText = current?.data && slot.capacity > 0
                ? remaining > 0 ? `${remaining}/${slot.capacity} left on viewed day` : "Full on viewed day"
                : "";
              const status = overlap ? "Booked on viewed day" : capacityText;
              return (
                <button type="button" key={slot.time} aria-pressed={active} onClick={() => { setShowCustom(false); onTime(slot.time); }}
                  className={`flex min-h-11 flex-wrap items-center justify-between gap-x-2 rounded-lg border px-2.5 py-2 text-left text-xs font-semibold text-[#6b1f1f] ${active ? "border-[#b55313] bg-[#ffebd7]" : "border-[#eadfd2] bg-white hover:border-[#b55313]"}`}>
                  <span>{rangeWords(slot.time)}{slot.label && <span className="block font-normal text-[#7a5a3a]">{slot.label}</span>}</span>
                  {status && <span className={`text-[11px] ${overlap || remaining === 0 ? "text-[#9d2720]" : "text-[#326c44]"}`}>{status}</span>}
                </button>
              );
            })}
          </div>
          <button type="button" aria-expanded={showCustom} className="self-start py-1 text-xs font-semibold text-[#933e0c] underline"
            onClick={() => {
              if (!showCustom) changeCustom(from, to);
              setShowCustom(!showCustom);
              if (showCustom) onTime("");
            }}>Choose a custom time</button>
          {showCustom && (
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-semibold text-[#6b1f1f]">From<input type="time" value={from} onChange={(e) => changeCustom(e.target.value, to)} className={field} /></label>
              <label className="text-xs font-semibold text-[#6b1f1f]">To<input type="time" value={to} onChange={(e) => changeCustom(from, e.target.value)} className={field} /></label>
              {from && to && from >= to && <p className="col-span-full text-xs text-[#9d2720]">Choose an end time after the start time.</p>}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
