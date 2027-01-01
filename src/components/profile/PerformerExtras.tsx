"use client";

import { CalendarPlus, Link2, Plus, X } from "lucide-react";
import { isUpcoming } from "@/lib/listings";
import { cn } from "@/lib/utils";

const box =
  "h-10 w-full rounded-xl border-[1.5px] border-border bg-cream-light px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary";
const newId = () => Math.random().toString(36).slice(2, 10);

export interface ShowRow {
  id: string;
  name: string;
  date: string;
  place: string;
  note?: string;
}
export interface WorkRow {
  id: string;
  title: string;
  url: string;
}

const rowsOf = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter((v) => v && typeof v === "object") : []);
const str = (v: unknown) => (typeof v === "string" ? v : "");
export const showsFrom = (value: unknown): ShowRow[] =>
  rowsOf(value).map((r) => ({ id: str(r.id) || newId(), name: str(r.name), date: str(r.date).slice(0, 10), place: str(r.place), note: str(r.note) || undefined }));
export const worksFrom = (value: unknown): WorkRow[] => rowsOf(value).map((r) => ({ id: str(r.id) || newId(), title: str(r.title), url: str(r.url) }));

const blankShow = (r: ShowRow) => !r.name.trim() && !r.date && !r.place.trim() && !r.note?.trim();
const blankWork = (r: WorkRow) => !r.title.trim() && !r.url.trim();

/** What is wrong with the rows (a row left half-filled), or null. Blank rows are dropped when saving. */
export function showsProblem(rows: ShowRow[]): string | null {
  const bad = rows.filter((r) => !blankShow(r)).find((r) => r.name.trim().length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || r.place.trim().length < 2);
  return bad ? "Each event needs its name, date and place." : null;
}
export function worksProblem(rows: WorkRow[], item: string): string | null {
  const bad = rows.filter((r) => !blankWork(r)).find((r) => !r.title.trim() || !/^https?:\/\/\S+\.\S+/.test(r.url.trim()));
  return bad ? `Each ${item.toLowerCase()} needs a title and a full link (starting https://).` : null;
}
export const cleanShows = (rows: ShowRow[]) =>
  rows.filter((r) => !blankShow(r)).map((r) => ({ id: r.id, name: r.name.trim(), date: r.date, place: r.place.trim(), ...(r.note?.trim() ? { note: r.note.trim() } : {}) }));
export const cleanWorks = (rows: WorkRow[]) => rows.filter((r) => !blankWork(r)).map((r) => ({ id: r.id, title: r.title.trim(), url: r.url.trim() }));

/** Their events, soonest first: name, date and place, with a note if they like. Upcoming or Past follows from the date. */
export function ShowsEditor({ rows, onChange }: { rows: ShowRow[]; onChange: (rows: ShowRow[]) => void }) {
  const set = (id: string, patch: Partial<ShowRow>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  return (
    <div className="flex flex-col gap-2">
      {rows.map((r) => {
        const when = /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? (isUpcoming(r.date) ? "Upcoming" : "Past") : null;
        return (
          <div key={r.id} className="rounded-2xl border-[1.5px] border-border bg-cream-light/60 p-3">
            <div className="grid gap-2 sm:grid-cols-[1fr_160px]">
              <input value={r.name} onChange={(e) => set(r.id, { name: e.target.value })} maxLength={150} placeholder="Event name, e.g. Shyam Bhajan Sandhya" aria-label="Event name" className={box} />
              <input type="date" value={r.date} onChange={(e) => set(r.id, { date: e.target.value })} aria-label="Event date" className={box} />
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <input value={r.place} onChange={(e) => set(r.id, { place: e.target.value })} maxLength={200} placeholder="Place, e.g. Khatu Dham, Sikar" aria-label="Event place" className={box} />
              <input value={r.note ?? ""} onChange={(e) => set(r.id, { note: e.target.value })} maxLength={300} placeholder="Note (optional)" aria-label="Event note" className={box} />
              <div className="flex items-center justify-between gap-2 sm:justify-end">
                {when && <span className={cn("rounded-full px-3 py-1 text-xs font-bold", when === "Upcoming" ? "bg-green-100 text-green-800" : "bg-stone-100 text-stone-600")}>{when}</span>}
                <button type="button" onClick={() => onChange(rows.filter((x) => x.id !== r.id))} aria-label="Remove this event" className="flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-red-50 hover:text-red-600">
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        );
      })}
      {rows.length === 0 && <p className="text-sm text-muted-foreground">No events yet.</p>}
      <button type="button" onClick={() => onChange([...rows, { id: newId(), name: "", date: "", place: "" }])} className="inline-flex h-10 w-fit items-center gap-2 rounded-xl border-[1.5px] border-dashed border-primary px-4 text-sm font-semibold text-primary hover:bg-primary/5">
        <CalendarPlus className="h-4 w-4" aria-hidden /> Add an event
      </button>
    </div>
  );
}

/** Their latest songs (or performances, talks, work): a title and a link, e.g. on YouTube. */
export function WorksEditor({ rows, onChange, add, placeholder }: { rows: WorkRow[]; onChange: (rows: WorkRow[]) => void; add: string; placeholder: string }) {
  const set = (id: string, patch: Partial<WorkRow>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  return (
    <div className="flex flex-col gap-2">
      {rows.map((r) => (
        <div key={r.id} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
          <input value={r.title} onChange={(e) => set(r.id, { title: e.target.value })} maxLength={150} placeholder={placeholder} aria-label="Title" className={box} />
          <label className="relative">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input value={r.url} onChange={(e) => set(r.id, { url: e.target.value })} maxLength={500} placeholder="https://youtube.com/watch?v=…" aria-label="Link" className={cn(box, "pl-9")} />
          </label>
          <button type="button" onClick={() => onChange(rows.filter((x) => x.id !== r.id))} aria-label="Remove" className="flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-red-50 hover:text-red-600">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ))}
      {rows.length === 0 && <p className="text-sm text-muted-foreground">Nothing added yet.</p>}
      <button type="button" onClick={() => onChange([...rows, { id: newId(), title: "", url: "" }])} className="inline-flex h-10 w-fit items-center gap-2 rounded-xl border-[1.5px] border-dashed border-primary px-4 text-sm font-semibold text-primary hover:bg-primary/5">
        <Plus className="h-4 w-4" aria-hidden /> {add}
      </button>
    </div>
  );
}
