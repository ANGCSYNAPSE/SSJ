"use client";

import { Check, ImagePlus, Loader2, Plus, Trash2, Upload } from "lucide-react";
import Image from "next/image";
import { STATES } from "@/components/auth/signup/categories";
import { citiesFor } from "@/lib/data/indiaCities";
import { openPicker } from "@/lib/utils";
import type { RoleField } from "@/lib/roleLook";

export type EventEntry = { name: string; date: string; place: string };
export type Booking = { date: string; start: string; end: string };
export type Answer = Booking[] | string | string[] | EventEntry[] | boolean | null;

/** Themed form controls: the role's accent comes from the page's CSS variables (--ra, --ras). */
export const inputCls =
  "w-full min-w-0 rounded-xl border border-[#e8ddd0] bg-white px-3.5 py-2.5 text-sm text-[#2c1a10] shadow-sm outline-none transition placeholder:text-[#a99d90] focus:border-[color:var(--ra)] focus:shadow-[0_0_0_4px_var(--ras)] disabled:bg-[#f7f3ee] disabled:text-[#a99d90]";
export const labelCls = "text-[13px] font-semibold text-[#3a2416]";
export const linkBtn = "inline-flex items-center gap-1.5 rounded-full border border-dashed border-[color:var(--ram)] px-3 py-1.5 text-xs font-bold text-[color:var(--rad)] transition hover:bg-[var(--ras)]";

/**
 * One question of a role's own form, drawn for its kind of answer. A profile photo question offers the photo already on
 * their account first ("Use my profile photo"), or a new one.
 */
export function RoleQuestion({
  field: f,
  answer,
  state,
  hasState,
  avatar,
  uploading,
  onChange,
  onStateChange,
  onUpload,
}: {
  field: RoleField;
  answer: Answer;
  /** the answer to the form's State question, for the City list */
  state: string;
  hasState: boolean;
  avatar: string | null;
  uploading: boolean;
  onChange: (value: Answer) => void;
  onStateChange: () => void;
  onUpload: (files: File[]) => void;
}) {
  const values = (Array.isArray(answer) ? answer : []) as string[];
  const text = typeof answer === "string" ? answer : "";
  const common = {
    className: inputCls,
    placeholder: f.placeholder,
    "aria-label": f.label,
    value: text,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
  };

  let control: React.ReactNode;
  if (f.type === "choice" || f.type === "state") {
    control = (
      <select
        className={inputCls}
        aria-label={f.label}
        value={text}
        onChange={(e) => {
          onChange(e.target.value);
          if (f.type === "state") onStateChange();
        }}
      >
        <option value="">{"Select…"}</option>
        {(f.type === "state" ? STATES : (f.options ?? [])).map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    );
  } else if (f.type === "city") {
    const locked = hasState && !state;
    control = (
      <>
        <input {...common} list={`cities-${f.label}`} disabled={locked} placeholder={locked ? "Choose your state first" : "Choose or type your city"} />
        <datalist id={`cities-${f.label}`}>
          {citiesFor(state).map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </>
    );
  } else if (f.type === "checks") {
    control = (
      <div className="flex flex-wrap gap-2">
        {(f.options ?? []).map((o) => {
          const on = values.includes(o);
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? values.filter((v) => v !== o) : [...values, o])}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition ${on ? "border-[color:var(--ra)] bg-[var(--ra)] text-[color:var(--ron)] shadow" : "border-[#e8ddd0] bg-white text-[#3a2416] hover:border-[color:var(--ra)]"}`}
            >
              {on && <Check className="h-3.5 w-3.5" aria-hidden />}
              {o}
            </button>
          );
        })}
      </div>
    );
  } else if (f.type === "textarea") {
    control = <textarea {...common} rows={4} maxLength={4000} />;
  } else if (f.type === "photo") {
    const usingAvatar = Boolean(avatar) && values[0] === avatar;
    control = (
      <div className="grid gap-3 sm:grid-cols-2">
        {avatar && (
          <button
            type="button"
            onClick={() => onChange(usingAvatar ? [] : [avatar])}
            aria-pressed={usingAvatar}
            className={`relative flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${usingAvatar ? "border-[color:var(--ra)] bg-[var(--ras)]" : "border-[#e8ddd0] bg-white hover:border-[color:var(--ra)]"}`}
          >
            <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full ring-2 ring-white">
              <Image src={avatar} alt="" fill sizes="56px" className="object-cover" unoptimized />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-bold text-[#2c1a10]">{"Use my profile photo"}</span>
              <span className="block text-[11.5px] text-[#7a6a5c]">{"The photo already on your account"}</span>
            </span>
            <span className={`absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full border-2 ${usingAvatar ? "border-[color:var(--ra)] bg-[var(--ra)] text-[color:var(--ron)]" : "border-[#d8ccbf] bg-white text-transparent"}`}>
              <Check className="h-3.5 w-3.5" aria-hidden />
            </span>
          </button>
        )}
        <label className={`relative flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed p-3 transition ${values[0] && !usingAvatar ? "border-[color:var(--ra)] bg-[var(--ras)]" : "border-[#e0d3c4] bg-white hover:border-[color:var(--ra)]"}`}>
          {values[0] && !usingAvatar ? (
            <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full ring-2 ring-white">
              <Image src={values[0]} alt="" fill sizes="56px" className="object-cover" unoptimized />
            </span>
          ) : (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--ras)] text-[color:var(--rad)]">
              {uploading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <ImagePlus className="h-5 w-5" aria-hidden />}
            </span>
          )}
          <span className="min-w-0">
            <span className="block text-[13px] font-bold text-[#2c1a10]">{values[0] && !usingAvatar ? "New photo chosen" : avatar ? "Choose a new photo" : "Choose a photo"}</span>
            <span className="block text-[11.5px] text-[#7a6a5c]">{"JPG or PNG · up to 4 MB"}</span>
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              onUpload(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
        </label>
      </div>
    );
  } else if (["photos", "videos", "document", "work"].includes(f.type)) {
    const limit = f.type === "work" ? 5 : f.type === "document" ? 1 : 8;
    control = (
      <div className="flex flex-col gap-2">
        <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-[#e0d3c4] bg-white p-3 transition hover:border-[color:var(--ra)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ras)] text-[color:var(--rad)]">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}
          </span>
          <span className="text-[13px] text-[#5b4a3c]">{values.length ? `${values.length} of ${limit} added · add more` : `Choose up to ${limit} file${limit > 1 ? "s" : ""}`}</span>
          <input
            type="file"
            multiple={limit > 1}
            className="sr-only"
            accept={f.type === "document" ? "application/pdf,image/*" : f.type === "work" ? "image/jpeg,image/png,video/mp4,audio/mpeg" : f.type === "videos" ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp"}
            onChange={(e) => {
              onUpload(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
        </label>
        {values.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {values.map((_, j) => (
              <li key={j} className="flex items-center gap-1.5 rounded-full bg-[var(--ras)] py-1 pl-3 pr-1 text-xs font-semibold text-[#3a2416]">
                {`File ${j + 1}`}
                <button type="button" aria-label={`Remove file ${j + 1}`} onClick={() => onChange(values.filter((__, k) => k !== j))} className="rounded-full p-1 hover:bg-white">
                  <Trash2 className="h-3 w-3" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  } else if (f.type === "events") {
    const events = (Array.isArray(answer) ? answer : []) as EventEntry[];
    control = (
      <div className="flex flex-col gap-2">
        {events.map((ev, j) => (
          <div key={j} className="grid gap-2 rounded-xl border border-[#eee3d6] bg-[#fffdfa] p-3 sm:grid-cols-3">
            {(["name", "date", "place"] as const).map((key) => (
              <input
                key={key}
                className={inputCls}
                type={key === "date" ? "date" : "text"}
                onClick={key === "date" ? openPicker : undefined}
                placeholder={key === "name" ? "Event name" : key === "place" ? "Place" : undefined}
                aria-label={key}
                maxLength={150}
                value={ev[key]}
                onChange={(e) => onChange(events.map((x, k) => (k === j ? { ...x, [key]: e.target.value } : x)))}
              />
            ))}
            <button type="button" className="text-left text-xs font-semibold text-red-700 sm:col-span-3" onClick={() => onChange(events.filter((_, k) => k !== j))}>
              {"Remove"}
            </button>
          </div>
        ))}
        {events.length < 20 && (
          <button type="button" className={linkBtn} onClick={() => onChange([...events, { name: "", date: "", place: "" }])}>
            <Plus className="h-3.5 w-3.5" aria-hidden /> {"Add event"}
          </button>
        )}
      </div>
    );
  } else if (f.type === "bookings") {
    const bookings = (Array.isArray(answer) ? answer : []) as Booking[];
    control = (
      <div className="flex flex-col gap-2">
        {bookings.map((b, j) => (
          <div key={j} className="grid gap-2 rounded-xl border border-[#eee3d6] bg-[#fffdfa] p-3 sm:grid-cols-3">
            <input className={inputCls} type="date" onClick={openPicker} aria-label="Booked date" value={b.date} onChange={(e) => onChange(bookings.map((x, k) => (k === j ? { ...x, date: e.target.value } : x)))} />
            <input className={inputCls} type="time" aria-label="From" value={b.start} onChange={(e) => onChange(bookings.map((x, k) => (k === j ? { ...x, start: e.target.value } : x)))} />
            <input className={inputCls} type="time" aria-label="Until" value={b.end} onChange={(e) => onChange(bookings.map((x, k) => (k === j ? { ...x, end: e.target.value } : x)))} />
            <button type="button" className="text-left text-xs font-semibold text-red-700 sm:col-span-3" onClick={() => onChange(bookings.filter((_, k) => k !== j))}>
              {"Remove"}
            </button>
          </div>
        ))}
        <button type="button" className={linkBtn} onClick={() => onChange([...bookings, { date: "", start: "", end: "" }])}>
          <Plus className="h-3.5 w-3.5" aria-hidden /> {"Add booked time"}
        </button>
      </div>
    );
  } else {
    control = (
      <input
        {...common}
        type={f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "email" ? "email" : f.type === "tel" ? "tel" : f.type === "url" ? "url" : "text"}
        onClick={f.type === "date" ? openPicker : undefined}
        min={f.type === "number" ? 0 : undefined}
        maxLength={f.type === "url" ? 2048 : 250}
      />
    );
  }

  // a checkbox is its own sentence ("I confirm…"): the box and the words together
  if (f.type === "checkbox")
    return (
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#e8ddd0] bg-white p-3.5 text-[13px] leading-relaxed text-[#3a2416] sm:col-span-2">
        <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[color:var(--ra)]" checked={answer === true} onChange={(e) => onChange(e.target.checked)} />
        <span>
          {f.label} {f.required && <span className="font-bold text-[color:var(--rad)]">{"*"}</span>}
          {f.help && <span className="mt-0.5 block text-[11.5px] text-[#8a7b6d]">{f.help}</span>}
        </span>
      </label>
    );

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${f.half ? "" : "sm:col-span-2"}`}>
      <p className={labelCls}>
        {f.label} {f.required ? <span className="text-[color:var(--rad)]">{"*"}</span> : <span className="text-[11px] font-normal text-[#9a8c7e]">{"(optional)"}</span>}
      </p>
      {f.help && <p className="-mt-0.5 text-[11.5px] text-[#8a7b6d]">{f.help}</p>}
      {control}
    </div>
  );
}
