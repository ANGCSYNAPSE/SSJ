"use client";

import { Lock, Plus, Trash2 } from "lucide-react";
import type { BookingQuestion } from "@/lib/listings";
import { cn } from "@/lib/utils";

/** What every Book form asks, before the artist's own questions. */
export const BOOKING_BASICS = ["Your name", "Phone number", "Email (optional)", "Event date", "City or venue"];
export const MAX_QUESTIONS = 4;

/** Questions an artist is likely to want, one tap to add. */
const IDEAS: BookingQuestion[] = [
  { label: "Type of event", type: "choice", options: ["Jagran", "Kirtan", "Bhajan sandhya", "Temple festival", "Private event"], required: true },
  { label: "Expected audience", type: "number", required: false },
  { label: "Your budget (₹)", type: "number", required: false },
  { label: "How long should the performance be?", type: "text", required: false },
  { label: "Anything else we should know?", type: "long", required: false },
];

const KINDS: [BookingQuestion["type"], string][] = [
  ["text", "Short answer"],
  ["long", "Long answer"],
  ["number", "Number"],
  ["choice", "Pick one"],
];

/** The questions as they are saved: trimmed, blank ones left out. */
export function cleanQuestions(list: BookingQuestion[]): BookingQuestion[] {
  return list
    .map((q) => ({
      label: q.label.trim(),
      type: q.type,
      ...(q.type === "choice" ? { options: (q.options ?? []).map((o) => o.trim()).filter(Boolean).slice(0, 8) } : {}),
      required: q.required,
    }))
    .filter((q) => q.label);
}

/** The first thing to fix before saving, in words, or null. */
export function questionsProblem(list: BookingQuestion[]): string | null {
  for (const q of cleanQuestions(list)) {
    if (q.label.length < 2) return "Write each question on your Book form in a few words.";
    if (q.type === "choice" && (q.options?.length ?? 0) < 2) return `Give at least two answers to pick from for “${q.label}”.`;
  }
  return null;
}

const input = "h-11 w-full rounded-xl border border-[#e3e3e8] bg-white px-3.5 text-[14px] outline-none focus:border-[#19191b]";

/**
 * The artist's Book form: the basics every form asks (shown locked), then up to four questions of their own, each a
 * short or long answer, a number or one of a few choices, and whether it must be answered.
 */
export default function BookingFormEditor({ questions, onChange }: { questions: BookingQuestion[]; onChange: (q: BookingQuestion[]) => void }) {
  const set = (i: number, patch: Partial<BookingQuestion>) => onChange(questions.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const ideas = IDEAS.filter((idea) => !questions.some((q) => q.label.trim().toLowerCase() === idea.label.toLowerCase()));
  const room = questions.length < MAX_QUESTIONS;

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
        <p className="text-[13px] font-semibold text-[#73747d]">{`Your questions (up to ${MAX_QUESTIONS})`}</p>
        {questions.length === 0 && <p className="mt-2 text-[14px] text-[#73747d]">{"None yet. Add the details you need before you say yes."}</p>}
        <ol className="mt-2 flex flex-col gap-3">
          {questions.map((q, i) => (
            <li key={i} className="rounded-2xl border border-[#e3e3e8] bg-[#fafafb] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <input value={q.label} onChange={(e) => set(i, { label: e.target.value })} maxLength={80} placeholder="Your question" aria-label={`Question ${i + 1}`} className={cn(input, "min-w-[200px] flex-[2]")} />
                <select value={q.type} onChange={(e) => set(i, { type: e.target.value as BookingQuestion["type"] })} aria-label="Kind of answer" className={cn(input, "w-auto flex-1")}>
                  {KINDS.map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-2 px-1 text-[13px] font-semibold">
                  <input type="checkbox" checked={q.required} onChange={(e) => set(i, { required: e.target.checked })} className="h-4 w-4 accent-[#19191b]" /> {"Must answer"}
                </label>
                <button type="button" onClick={() => onChange(questions.filter((_, j) => j !== i))} aria-label="Remove this question" title="Remove" className="flex h-10 w-10 items-center justify-center rounded-full text-[#73747d] hover:bg-[#f0f0f3] hover:text-red-600">
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
              {q.type === "choice" && (
                <input
                  value={(q.options ?? []).join(", ")}
                  onChange={(e) => set(i, { options: e.target.value.split(",").map((o) => o.trimStart()) })}
                  placeholder="The answers, with commas: Jagran, Kirtan, Private event"
                  aria-label="Answers to pick from"
                  className={cn(input, "mt-2")}
                />
              )}
            </li>
          ))}
        </ol>
      </div>

      {room && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onChange([...questions, { label: "", type: "text", required: false }])} className="flex items-center gap-1.5 rounded-full bg-[#19191b] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-85">
            <Plus className="h-4 w-4" aria-hidden /> {"Add a question"}
          </button>
          {ideas.slice(0, 4).map((idea) => (
            <button key={idea.label} type="button" onClick={() => onChange([...questions, { ...idea }])} className="rounded-full border border-dashed border-[#c9c9d1] px-3 py-1.5 text-[13px] font-semibold text-[#4b4c55] hover:border-[#19191b] hover:text-[#19191b]">
              {`+ ${idea.label}`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
