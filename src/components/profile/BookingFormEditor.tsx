"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Lock, Plus, Trash2, X } from "lucide-react";
import { BOOKING_MAX_OPTIONS, BOOKING_MAX_QUESTIONS, type BookingQuestion } from "@/lib/listings";
import { cn } from "@/lib/utils";

/** What every Book form asks, before the artist's own questions. */
export const BOOKING_BASICS = ["Your name", "Phone number", "Email (optional)", "Event date", "City or venue"];
export const MAX_QUESTIONS = BOOKING_MAX_QUESTIONS;
/** the most characters on the Book button */
export const BOOKING_LABEL_MAX = 40;

type Kind = BookingQuestion["type"];

const hasOptions = (k: Kind) => k === "choice" || k === "multi";

/** What they perform, roughly, from their role's name and their category: the ideas fit it. */
function artOf(role: string, category?: string): "singer" | "musician" | "dancer" | "other" {
  const r = role.toLowerCase();
  if (category === "dancer" || /danc|nritya|nrity|jhanki/.test(r)) return "dancer";
  if (category === "musician" || /music|instrument|tabla|dhol|harmonium|keyboard|flute|band|vadak/.test(r)) return "musician";
  if (/sing|bhajan|gayak|kirtan|vocal|qawwal/.test(r) || category === "artist") return "singer";
  return "other";
}

/**
 * Questions an artist is likely to want, one tap to add, fitted to their role: what a singer should sing, which
 * instruments a musician brings, a dancer's style. Their own kinds and the events they take are the answers where they fit.
 */
export function bookingIdeas({ role = "", category, kinds = [], events = [] }: { role?: string; category?: string; kinds?: string[]; events?: string[] }): BookingQuestion[] {
  const art = artOf(role, category);
  const own = kinds.filter(Boolean).slice(0, BOOKING_MAX_OPTIONS);
  const pick = (list: string[], fallback: string[]) => (list.length >= 2 ? list : fallback).slice(0, BOOKING_MAX_OPTIONS);
  const eventType: BookingQuestion = { label: "Type of event", type: "choice", options: pick(events, ["Jagran", "Kirtan", "Bhajan sandhya", "Temple festival", "Wedding", "Private event"]), required: true };
  const byArt: Record<typeof art, BookingQuestion[]> = {
    singer: [
      { label: "What should be sung?", type: "multi", hint: "Tick all you want", options: pick(own, ["Shyam bhajan", "Kirtan", "Aarti", "Devotional songs", "Folk songs"]), required: false },
      { label: "Do you need a live band with the singer?", type: "choice", options: ["Yes", "No"], required: false },
      { label: "Any songs you would like?", type: "long", hint: "Write their names", required: false },
    ],
    musician: [
      { label: "Which instruments do you need?", type: "multi", options: pick(own, ["Harmonium", "Tabla", "Dholak", "Keyboard", "Flute", "Octopad"]), required: true },
      { label: "Will there be a singer to play with?", type: "choice", options: ["Yes", "No"], required: false },
    ],
    dancer: [
      { label: "Which dance styles?", type: "multi", options: pick(own, ["Classical", "Folk", "Devotional", "Jhanki", "Group dance"]), required: false },
      { label: "How many dancers do you need?", type: "number", required: false },
      { label: "Costume or theme", type: "text", hint: "e.g. Radha Krishna", required: false },
    ],
    other: own.length >= 2 ? [{ label: "What do you need?", type: "multi", options: own, required: false }] : [],
  };
  return [
    eventType,
    ...byArt[art],
    { label: "What will you arrange?", type: "multi", hint: "Tick what the venue will have", options: ["Sound system", "Stage", "Lights", "Travel", "Stay", "Food"], required: false },
    { label: "How long should the performance be?", type: "choice", options: ["1 hour", "2 hours", "3 hours", "Full night"], required: false },
    { label: "Start time", type: "text", hint: "e.g. 8 pm", required: false },
    { label: "Expected audience", type: "number", required: false },
    { label: "Your budget (₹)", type: "number", required: false },
    { label: "Anything else we should know?", type: "long", required: false },
  ];
}

/** The questions as they are saved: trimmed, blank ones left out, answers only where the kind has them. */
export function cleanQuestions(list: BookingQuestion[]): BookingQuestion[] {
  return list
    .map((q) => {
      const hint = q.hint?.trim();
      return {
        label: q.label.trim(),
        type: q.type,
        ...(hint ? { hint } : {}),
        ...(hasOptions(q.type) ? { options: [...new Set((q.options ?? []).map((o) => o.trim()).filter(Boolean))].slice(0, BOOKING_MAX_OPTIONS) } : {}),
        required: q.required,
      };
    })
    .filter((q) => q.label);
}

/** The first thing to fix before saving, in words, or null. */
export function questionsProblem(list: BookingQuestion[]): string | null {
  for (const q of cleanQuestions(list)) {
    if (q.label.length < 2) return "Write each question on your Book form in a few words.";
    if (q.type === "choice" && (q.options?.length ?? 0) < 2) return `Give at least two options to pick from for “${q.label}”.`;
    if (q.type === "multi" && (q.options?.length ?? 0) < 1) return `Add an option to tick for “${q.label}”.`;
  }
  return null;
}

const input = "h-10 w-full rounded-xl border border-[#e3e3e8] bg-white px-3.5 text-[14px] outline-none focus:border-[#19191b]";
const round = "flex h-8 w-8 items-center justify-center rounded-full text-[#73747d] hover:bg-[#ebebef] hover:text-[#19191b] disabled:opacity-30 disabled:hover:bg-transparent";

/** A field's tick options: each a chip with its ×, and a box to add one more. With none, visitors write their answer. */
function OptionsEditor({ options, onChange }: { options: string[]; onChange: (o: string[]) => void }) {
  const [typed, setTyped] = useState("");
  const room = options.length < BOOKING_MAX_OPTIONS;
  const add = () => {
    const parts = typed.split(",").map((t) => t.trim().slice(0, 60)).filter(Boolean);
    const fresh = parts.filter((t, i) => !options.some((o) => o.toLowerCase() === t.toLowerCase()) && parts.findIndex((x) => x.toLowerCase() === t.toLowerCase()) === i);
    if (fresh.length) onChange([...options, ...fresh].slice(0, BOOKING_MAX_OPTIONS));
    setTyped("");
  };
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {options.map((o, i) => (
        <span key={`${o}${i}`} className="inline-flex items-center gap-1.5 rounded-full border border-[#e3e3e8] bg-white py-1 pl-2.5 pr-1 text-[13px] font-semibold">
          <span className="h-3.5 w-3.5 rounded-[4px] border-[1.5px] border-[#9a9ba3]" aria-hidden />
          {o}
          <button type="button" onClick={() => onChange(options.filter((_, j) => j !== i))} aria-label={`Remove ${o}`} className="flex h-5 w-5 items-center justify-center rounded-full text-[#73747d] hover:bg-[#ebebef] hover:text-red-600">
            <X className="h-3 w-3" aria-hidden />
          </button>
        </span>
      ))}
      {room && (
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
          placeholder={options.length ? "+ Add option" : "+ Add tick options (optional)"}
          aria-label="Add a tick option"
          className="h-8 w-52 rounded-full border border-dashed border-[#c9c9d1] bg-white px-3 text-[13px] outline-none focus:border-[#19191b]"
        />
      )}
    </div>
  );
}

/**
 * The artist's Book form: the basics every form asks (shown locked), then up to eight fields of their own. A field is a
 * name and, if they like, a few options: with options visitors tick them, without they write their answer. Each can be
 * required, moved up or down, or taken off. Fields that suit their role are one tap away.
 */
export default function BookingFormEditor({
  questions,
  onChange,
  role,
  category,
  kinds,
  events,
}: {
  questions: BookingQuestion[];
  onChange: (q: BookingQuestion[]) => void;
  /** their role's name (Singer, Dancer …), their category, their kinds and the events they take: for the suggestions */
  role?: string;
  category?: string;
  kinds?: string[];
  events?: string[];
}) {
  const set = (i: number, patch: Partial<BookingQuestion>) => onChange(questions.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  // options make it tick boxes (one to pick, if it was that); none, a box to write in (a number or date stays one)
  const setOptions = (i: number, options: string[]) => {
    const q = questions[i];
    const type = options.length ? (hasOptions(q.type) ? q.type : "multi") : hasOptions(q.type) || q.type === "yesno" ? "text" : q.type;
    set(i, { options, type });
  };
  const move = (i: number, by: number) => {
    const next = [...questions];
    const [q] = next.splice(i, 1);
    next.splice(i + by, 0, q);
    onChange(next);
  };
  const room = questions.length < MAX_QUESTIONS;
  const ideas = bookingIdeas({ role, category, kinds, events }).filter((idea) => !questions.some((q) => q.label.trim().toLowerCase() === idea.label.toLowerCase()));

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-[13px] font-semibold text-[#73747d]">{"Every form asks"}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {BOOKING_BASICS.map((b) => (
            <span key={b} className="inline-flex items-center gap-1.5 rounded-full bg-[#f4f4f6] px-3 py-1.5 text-[13px] font-semibold text-[#4b4c55]">
              <Lock className="h-3.5 w-3.5" aria-hidden /> {b}
            </span>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[13px] font-semibold text-[#73747d]">{`Your fields · ${questions.length} of ${MAX_QUESTIONS}`}</p>
        <p className="mt-0.5 text-[12px] text-[#8a8b94]">{"Add options to a field and visitors tick them; leave it without options and they write their answer."}</p>
        <ol className="mt-3 flex flex-col gap-2.5">
          {questions.map((q, i) => (
            <li key={i} className="rounded-2xl border border-[#e3e3e8] bg-[#fafafb] p-3">
              <div className="flex items-center gap-2">
                <input value={q.label} onChange={(e) => set(i, { label: e.target.value })} maxLength={80} placeholder="Field name, e.g. What should be sung?" aria-label={`Field ${i + 1}`} className={cn(input, "font-semibold")} />
                <button type="button" onClick={() => onChange(questions.filter((_, j) => j !== i))} aria-label="Remove this field" title="Remove" className={cn(round, "shrink-0 hover:text-red-600")}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <div className="mt-2">
                <OptionsEditor options={q.options ?? []} onChange={(options) => setOptions(i, options)} />
              </div>
              <div className="mt-2 flex items-center gap-1">
                <label className="mr-auto flex items-center gap-2 text-[13px] font-semibold">
                  <input type="checkbox" checked={q.required} onChange={(e) => set(i, { required: e.target.checked })} className="h-4 w-4 accent-[#19191b]" /> {"Must fill"}
                </label>
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" title="Move up" className={round}>
                  <ArrowUp className="h-4 w-4" aria-hidden />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === questions.length - 1} aria-label="Move down" title="Move down" className={round}>
                  <ArrowDown className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ol>
        {room ? (
          <button type="button" onClick={() => onChange([...questions, { label: "", type: "text", required: false }])} className="mt-3 flex items-center gap-1.5 rounded-full bg-[#19191b] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-85">
            <Plus className="h-4 w-4" aria-hidden /> {"Add field"}
          </button>
        ) : (
          <p className="mt-3 text-[13px] text-[#73747d]">{`That is ${MAX_QUESTIONS}, the most a form can have. Take one off to add another.`}</p>
        )}
      </div>

      {room && ideas.length > 0 && (
        <div>
          <p className="mb-2 text-[13px] font-semibold text-[#73747d]">{role ? `Suggested for a ${role.toLowerCase()} · tap to add, then change anything` : "Suggested · tap to add, then change anything"}</p>
          <div className="flex flex-wrap gap-2">
            {ideas.map((idea) => (
              <button key={idea.label} type="button" onClick={() => onChange([...questions, { ...idea, options: idea.options ? [...idea.options] : undefined }])} title={idea.options?.join(", ")} className="flex items-center gap-1 rounded-full border border-dashed border-[#c9c9d1] px-3 py-1.5 text-[13px] font-semibold text-[#4b4c55] hover:border-[#19191b] hover:text-[#19191b]">
                <Plus className="h-3.5 w-3.5" aria-hidden /> {idea.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
