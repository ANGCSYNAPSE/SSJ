"use client";

import { useState } from "react";
import { request, uploadsApi } from "@/lib/api";

type Field = { type: string; label: string; help?: string; options?: string[]; required?: boolean };
export type ProfileForm = {
  id: string; revision: number; name: string; description: string; category?: string;
  status?: "pending" | "approved"; fields: Field[];
};
type EventEntry = { name: string; date: string; place: string };
type Answer = string | string[] | EventEntry[] | boolean | null;
const input = "w-full min-w-0 rounded-xl border border-[#eadac6] bg-white px-3 py-2.5 text-sm text-[#422a18] focus:border-orange-500";
const action = "text-xs font-bold text-[#99430d] underline";

export function ProfileApplication({ form, back, sent }: { form: ProfileForm; back: () => void; sent: () => void }) {
  const [answers, setAnswers] = useState<Answer[]>(() => form.fields.map(() => null));
  const [shareMedia, setShareMedia] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const hasMedia = form.fields.some(f => ["photos","videos"].includes(f.type));
  function change(i: number, value: Answer) {
    setAnswers(current => current.map((answer, index) => index === i ? value : answer));
  }
  async function upload(i: number, files: File[]) {
    const urls = [...((answers[i] as string[]) || [])];
    if (urls.length + files.length > 8) return setError("Choose up to eight files per gallery.");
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
      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-5">
        <button type="button" className={action + " self-start"} onClick={back}>← All roles</button>
        <div><h3 className="font-serif text-xl font-bold">{form.name}</h3><p>{form.description}</p></div>
        {form.fields.map((f, i) => {
          const answer = answers[i];
          const values = (answer || []) as string[];
          const events = (answer || []) as EventEntry[];
          if (f.type === "section") return <div key={i} className="border-b border-[#eadac6] pb-2"><h4 className="font-serif text-lg font-bold">{f.label}</h4>{f.help}</div>;
          const common = {
            className: input, required: f.required, "aria-label": f.label, value: String(answer ?? ""),
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(i, e.target.value),
          };
          return (
            <fieldset key={i} className="min-w-0 space-y-2">
              <legend className="font-semibold">{f.label} {f.required ? "*" : <span className="text-xs font-normal text-stone-500">(optional)</span>}</legend>
              {f.help && <p className="text-xs text-stone-600">{f.help}</p>}
              {f.type === "events" ? (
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
              ) : f.type === "photos" || f.type === "videos" ? (
                <>
                  <input type="file" aria-label={f.label} multiple className="block w-full text-xs" accept={f.type === "photos" ? "image/jpeg,image/png,image/webp" : "video/mp4,video/webm"}
                    onChange={e => { void upload(i, Array.from(e.target.files ?? [])); e.target.value = ""; }} />
                  {values.map((_, j) => <button key={j} type="button" className={action + " mr-3"} onClick={() => change(i, values.filter((_, k) => k !== j))}>Remove file {j+1}</button>)}
                </>
              ) : f.type === "choice" || f.type === "checks" ? f.options?.map(option => (
                <label key={option} className="flex gap-2">
                  <input type={f.type === "choice" ? "radio" : "checkbox"} name={"question-" + i}
                    checked={f.type === "choice" ? answer === option : values.includes(option)}
                    onChange={e => change(i, f.type === "choice" ? option : e.target.checked ? [...values,option] : values.filter(v => v !== option))} />
                  {option}
                </label>
              )) : f.type === "checkbox" ? (
                <label><input type="checkbox" required={f.required} checked={answer === true} onChange={e => change(i,e.target.checked)} /> Yes</label>
              ) : f.type === "textarea" ? <textarea {...common} rows={4} maxLength={4000} /> :
                <input {...common} type={f.type} min={f.type === "number" ? 0 : undefined} maxLength={f.type === "url" ? 2048 : 250} />}
            </fieldset>
          );
        })}
        {hasMedia && <label className="flex items-start gap-2 rounded-xl bg-orange-50 p-3"><input type="checkbox" checked={shareMedia} onChange={e => setShareMedia(e.target.checked)} />I allow the team to feature my uploaded photos and videos on the website after review.</label>}
        <button className="rounded-full bg-[#a74a10] px-4 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Working…" : "Submit for review"}</button>
      </fieldset>
      {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
    </form>
  );
}
