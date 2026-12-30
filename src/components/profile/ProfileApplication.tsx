"use client";

import { STATES } from "@/components/auth/signup/categories";
import { citiesFor } from "@/lib/data/indiaCities";
import { useState } from "react";
import { request, uploadsApi } from "@/lib/api";

type Field = { half?: boolean; placeholder?: string; type: string; label: string; help?: string; options?: string[]; required?: boolean };
export type ProfileForm = {
  artist_group?: boolean; id: string; revision: number; name: string; description: string; category?: string;
  status?: "pending" | "approved"; fields: Field[];
};
type EventEntry = { name: string; date: string; place: string };
type Booking = { date: string; start: string; end: string };
type Answer = Booking[] | string | string[] | EventEntry[] | boolean | null;
const input = "w-full min-w-0 rounded-xl border border-[#eadac6] bg-white px-3 py-2.5 text-sm text-[#422a18] focus:border-orange-500";
const action = "text-xs font-bold text-[#99430d] underline";

export function ProfileApplication({ form, back, sent }: { form: ProfileForm; back: () => void; sent: () => void }) {
  const [step, setStep] = useState(0);
  const starts = form.fields.flatMap((f,i) => i === 0 || f.type === "section" ? [i] : []);
  const heading = form.fields[starts[step]];
  const last = step === starts.length - 1;
  const [answers, setAnswers] = useState<Answer[]>(() => form.fields.map(() => null));
  const [shareMedia, setShareMedia] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const hasMedia = form.fields.some(f => ["photos","videos","work","photo"].includes(f.type));
  function change(i: number, value: Answer) {
    setAnswers(current => current.map((answer, index) => index === i ? value : answer));
  }
  async function upload(i: number, files: File[]) {
    const urls = [...((answers[i] as string[]) || [])];
    const kind = form.fields[i].type;
    const limit = kind === "work" ? 5 : ["photo","document"].includes(kind) ? 1 : 8;
    if (urls.length + files.length > limit) return setError("File limit for this field: " + limit);
    if (files.some(file => file.size > 4 * 1024 * 1024)) return setError("Choose files up to 4 MB each.");
    setBusy(true);
    setError("");
    try {
      for (const file of files) {
        const result = await uploadsApi.upload(file, "registrations");
        urls.push(result.url);
        change(i, [...urls]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Try again.");
    } finally {
      setBusy(false);
    }
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    for (let i = starts[step]; i < (starts[step + 1] ?? form.fields.length); i++) {
      const f = form.fields[i];
      const answer = answers[i];
      if (f.type === "bookings" && (answer as Booking[] | null)?.some(b => b.start >= b.end)) {
        return setError("Each booking must end after it starts.");
      }
      if (f.type !== "section" && f.required && (!answer || (Array.isArray(answer) && !answer.length))) {
        return setError("Please complete " + f.label);
      }
    }
    if (!last) {
      event.currentTarget.scrollTop = 0;
      setStep(step + 1);
      setError("");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await request("/me/role-requests/forms/" + form.id, { auth: true, body: { revision: form.revision, answers, shareMedia } });
      sent();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit the form.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="overflow-y-auto px-5 py-4 text-sm text-[#452d18]">
      <fieldset key={step} disabled={busy} className="grid min-w-0 gap-4 sm:grid-cols-2">
        <div className="col-span-full">
          <p className="text-xs font-semibold uppercase tracking-wide text-orange-600">Register as {form.name}</p>
          <h3 className="mt-1 font-serif text-2xl font-bold text-[#701e1b]">{heading.type === "section" ? heading.label : "Your details"}</h3>
          <p className="my-2 flex justify-between text-xs text-stone-600">Step {step+1} of {starts.length}<span>{Math.round((step+1)*100/starts.length)}%</span></p>
          <div className="flex gap-1">{starts.map((start,j) => <span key={start} className={`h-1.5 flex-1 rounded-full ${j <= step ? "bg-orange-500" : "bg-orange-100"}`} />)}</div>
          <p className="mt-3 text-xs text-stone-600">{heading.type === "section" && heading.help} Fields marked * are required.</p>
        </div>
        {form.fields.map((field, index) => ({ field, index })).sort((a,b) => {
          if (a.field.type === "city" && b.field.type === "state") return 1;
          if (a.field.type === "state" && b.field.type === "city") return -1;
          return 0;
        }).map(({ field: f, index: i }) => {
          if (i < starts[step] || i >= (starts[step+1] ?? form.fields.length) || f.type === "section") return null;
          const stateIndex = form.fields.findIndex(field => field.type === "state");
          const state = String(answers[stateIndex] ?? "");
          const bookings = (answers[i] || []) as Booking[];
          const answer = answers[i];
          const values = (answer || []) as string[];
          const events = (answer || []) as EventEntry[];
          const common = {
            className: input, placeholder: f.placeholder, required: f.required, "aria-label": f.label, value: String(answer ?? ""),
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(i, e.target.value),
          };
          return (
            <fieldset key={i} className={`min-w-0 space-y-2 ${f.half ? "" : "col-span-full"}`}>
              <legend className="font-semibold">{f.label} {f.required ? "*" : <span className="text-xs font-normal text-stone-500">(optional)</span>}</legend>
              {f.help && <p className="text-xs text-stone-600">{f.help}</p>}
              {f.type === "bookings" ? (
                <>
                  {bookings.map((entry,j) => <div key={j} className="rounded-xl bg-orange-50 p-3">
                    <div className="grid grid-cols-2 gap-2">
                      {(["date","start","end"] as const).map(key => <label key={key} className={key === "date" ? "col-span-full" : ""}>
                        {key === "date" ? "Booked date" : key === "start" ? "From (IST)" : "Until (IST)"}
                        <input required className={input} type={key === "date" ? "date" : "time"} value={entry[key]}
                          onChange={e => change(i, bookings.map((b,k) => k === j ? { ...b, [key]: e.target.value } : b))} />
                      </label>)}
                    </div>
                    <button type="button" className={action} onClick={() => change(i, bookings.filter((_,k) => j !== k))}>Remove booking</button>
                  </div>)}
                  <button type="button" className={action} disabled={bookings.length >= 366} onClick={() => change(i,[...bookings,{ date: "", start: "", end: "" }])}>+ Add booked time</button>
                </>
              ) : f.type === "choice" || f.type === "state" ? (
                <select className={input} required={f.required} aria-label={f.label} value={String(answer ?? "")}
                  onChange={e => {
                    change(i,e.target.value);
                    if (f.type === "state") form.fields.forEach((field,index) => { if (field.type === "city") change(index,null); });
                  }}>
                  <option value="">Select…</option>
                  {(f.type === "state" ? STATES : f.options)?.map(option => <option key={option}>{option}</option>)}
                </select>
              ) : f.type === "city" ? (
                <>
                  <input {...common} list={"cities-"+i} disabled={stateIndex >= 0 && !state} placeholder={stateIndex >= 0 && !state ? "Choose your state first" : "Choose or type a city"} />
                  <datalist id={"cities-"+i}>{citiesFor(state).map(city => <option key={city} value={city} />)}</datalist>
                </>
              ) : f.type === "events" ? (
                <>
                  {events.map((entry, j) => (
                    <div key={j} className="space-y-2 rounded-xl bg-orange-50 p-3">
                      {(["name","date","place"] as const).map(key => (
                        <label key={key} className="block text-xs capitalize">{key}
                          <input className={input} type={key === "date" ? "date" : "text"} required maxLength={150} value={entry[key]}
                            onChange={e => change(i, events.map((item,k) => k === j ? { ...item, [key]: e.target.value } : item))} />
                        </label>
                      ))}
                      <button type="button" className={action} onClick={() => change(i, events.filter((_,k) => j !== k))}>Remove event</button>
                    </div>
                  ))}
                  {events.length < 20 && <button type="button" className={action} onClick={() => change(i, [...events, { name: "", date: "", place: "" }])}>+ Add event</button>}
                </>
              ) : ["photos","photo","videos","document","work"].includes(f.type) ? (
                <>
                  <input type="file" aria-label={f.label} multiple={!["photo","document"].includes(f.type)} className="block w-full rounded-xl border border-dashed border-orange-200 bg-orange-50 p-3 text-xs file:mr-3 file:text-orange-700"
                    accept={f.type === "document" ? "application/pdf,image/*" : f.type === "work" ? "image/jpeg,image/png,video/mp4,audio/mpeg" : f.type === "videos" ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp"}
                    onChange={e => { void upload(i, Array.from(e.target.files ?? [])); e.target.value = ""; }} />
                  {values.map((_, j) => <button key={j} type="button" className={action + " mr-3"} onClick={() => change(i, values.filter((_, k) => k !== j))}>Remove file {j+1}</button>)}
                </>
              ) : f.type === "checks" ? f.options?.map(option => (
                <label key={option} className="flex gap-2">
                  <input type="checkbox" name={"question-" + i}
                    checked={values.includes(option)}
                    onChange={e => change(i, e.target.checked ? [...values,option] : values.filter(v => v !== option))} />
                  {option}
                </label>
              )) : f.type === "checkbox" ? (
                <label><input type="checkbox" required={f.required} checked={answer === true} onChange={e => change(i,e.target.checked)} /> Yes</label>
              ) : f.type === "textarea" ? <textarea {...common} rows={4} maxLength={4000} /> :
                <input {...common} type={f.type} min={f.type === "number" ? 0 : undefined} maxLength={f.type === "url" ? 2048 : 250} />}
            </fieldset>
          );
        })}
        {last && form.artist_group && <p className="col-span-full text-xs text-stone-600">After approval, your name, role and booked times will appear in the artist directory.</p>}
        {last && hasMedia && <label className="col-span-full flex items-start gap-2 rounded-xl bg-orange-50 p-3"><input type="checkbox" checked={shareMedia} onChange={e => setShareMedia(e.target.checked)} />I allow the team to feature my uploaded photos and videos on the website after review.</label>}
        <div className="col-span-full flex justify-between">
        <button type="button" className={action} onClick={() => { setError(""); if (step) setStep(step-1); else back(); }}>← Back</button>
        <button className="rounded-full bg-[#a74a10] px-4 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Working…" : last ? "Submit for review" : "Next →"}</button>
        </div>
      </fieldset>
      {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
    </form>
  );
}
