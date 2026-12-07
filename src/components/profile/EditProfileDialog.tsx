"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { PLATFORMS, handleOf, linkFrom } from "@/components/profile/socialLinks";
import { ApiError, meApi, type Dashboard, type FamilyPerson, type LinkKey, type PersonalDetails } from "@/lib/api";

const inputClass =
  "h-12 w-full rounded-xl border border-[#e8ddd0] bg-white px-4 text-sm text-[#3e1815] placeholder-[#a39a92] shadow-sm transition focus:border-[#e87722] focus:outline-none focus:ring-4 focus:ring-[#e87722]/15";

const today = () => new Date().toISOString().slice(0, 10);

/** A heading inside the form. */
function Part({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-3 mt-7 first:mt-0">
      <h3 className="font-serif text-lg font-bold text-[#6b1f1f]">{title}</h3>
      {hint && <p className="text-sm text-[#6b6b6b]">{hint}</p>}
    </div>
  );
}

function Field({ label, optional = true, children, wide = false }: { label: string; optional?: boolean; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-1.5 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-[13px] font-semibold text-[#444]">
        {label}
        {optional && <span className="ml-1.5 text-xs font-normal text-[#8c8c8c]">{"(optional)"}</span>}
      </span>
      {children}
    </label>
  );
}

const GENDERS = [
  ["male", "Male"],
  ["female", "Female"],
  ["other", "Other"],
] as const;

/**
 * Edit the things that show on a profile and card: name, city, a line about yourself, and your links. Each link must be a link
 * on its own platform; the server checks it, and its message is shown beside the field.
 */
export default function EditProfileDialog({ account, onClose, onSaved }: { account: Dashboard["account"]; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(account.fullName);
  // The account keeps "City, State": the last part is the state.
  const parts = (account.location ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  const [city, setCity] = useState(parts.length > 1 ? parts.slice(0, -1).join(", ") : (parts[0] ?? ""));
  const [region, setRegion] = useState(parts.length > 1 ? parts[parts.length - 1] : "");
  const [address, setAddress] = useState(account.address ?? "");
  const [bio, setBio] = useState(account.bio ?? "");
  const [links, setLinks] = useState<Record<LinkKey, string>>(() => Object.fromEntries(PLATFORMS.map((p) => [p.key, handleOf(p, account.socialLinks?.[p.key])])) as Record<LinkKey, string>);
  // The personal and family details, when the server keeps them.
  const had = account.personal;
  const [dob, setDob] = useState(had?.dateOfBirth ?? "");
  const [gender, setGender] = useState<PersonalDetails["gender"]>(had?.gender ?? null);
  const [occupation, setOccupation] = useState(had?.occupation ?? "");
  const [marital, setMarital] = useState<PersonalDetails["maritalStatus"]>(had?.maritalStatus ?? null);
  const [anniversary, setAnniversary] = useState(had?.anniversary ?? "");
  const [spouse, setSpouse] = useState<FamilyPerson>(had?.spouse ?? { name: "", dateOfBirth: "", mobile: "" });
  const [children, setChildren] = useState<FamilyPerson[]>(had?.children ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !saving && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    first.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save() {
    setError(null);
    setFieldErrors({});
    if (name.trim().length < 2) {
      setError("Please write your name.");
      return;
    }
    setSaving(true);
    try {
      await meApi.update({
        fullName: name.trim(),
        location: [city.trim(), region.trim()].filter(Boolean).join(", ") || null,
        ...(account.address !== undefined && { address: address.trim() || null }),
        bio: bio.trim() || null,
        socialLinks: Object.fromEntries(PLATFORMS.map((p) => [p.key, linkFrom(p, links[p.key])])),
        ...(had && {
          dateOfBirth: dob || null,
          gender,
          occupation: occupation.trim() || null,
          maritalStatus: marital,
          anniversary: marital === "married" || marital === "widowed" ? anniversary || null : null,
          spouse: (marital === "married" || marital === "widowed") && spouse.name?.trim() ? { name: spouse.name.trim(), dateOfBirth: spouse.dateOfBirth || null, mobile: spouse.mobile?.trim() || null } : null,
          children: children.filter((c) => c.name.trim()).map((c) => ({ name: c.name.trim(), dateOfBirth: c.dateOfBirth || null, gender: c.gender ?? null })),
        }),
      });
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.errors?.length) {
        const map: Record<string, string> = {};
        for (const e of err.errors) map[e.field.replace(/^socialLinks\./, "")] = e.message;
        if (Object.keys(map).some((k) => /^(dateOfBirth|anniversary|spouse|children)/.test(k))) map._family = Object.entries(map).filter(([k]) => /^(dateOfBirth|anniversary|spouse|children)/.test(k)).map(([, m]) => m).join(" ");
        setFieldErrors(map);
        setError("Please check the highlighted fields.");
      } else {
        setError(err instanceof ApiError ? err.message : "Could not save. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Edit profile" className="gs-rise relative flex max-h-[94vh] w-full max-w-[760px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[#f0e6d9] px-6 py-5 sm:px-8">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#6b1f1f]">{"Edit your profile"}</h2>
            <p className="mt-1 text-sm text-[#6b6b6b]">{"This is what appears on your profile and, if you share it, on your digital card."}</p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fdf6ec] text-[#3e1815] transition-colors hover:bg-[#f3e3c3]">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-8">
          <Part title="Basic details" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" optional={false}>
              <input ref={first} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} autoComplete="name" />
            </Field>
            {had && (
              <>
                <Field label="Date of birth">
                  <input type="date" value={dob} max={today()} min="1900-01-01" onChange={(e) => setDob(e.target.value)} className={inputClass} autoComplete="bday" />
                </Field>
                <Field label="Gender">
                  <div className="flex h-12 gap-2">
                    {GENDERS.map(([key, text]) => (
                      <button key={key} type="button" onClick={() => setGender(gender === key ? null : key)} aria-pressed={gender === key} className={`flex-1 rounded-xl border text-sm font-semibold transition-colors ${gender === key ? "border-[#e87722] bg-[#fff1e3] text-[#9a4b06]" : "border-[#e8ddd0] text-[#5b4a40] hover:bg-[#fffaf3]"}`}>
                        {text}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Occupation">
                  <input value={occupation} onChange={(e) => setOccupation(e.target.value)} maxLength={80} placeholder="e.g. Teacher, business, student" className={inputClass} />
                </Field>
              </>
            )}
          </div>

          <Part title="Where you live" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="City" optional={false}>
              <input value={city} onChange={(e) => setCity(e.target.value)} maxLength={60} placeholder="e.g. Jaipur" className={inputClass} autoComplete="address-level2" />
            </Field>
            <Field label="State" optional={false}>
              <input value={region} onChange={(e) => setRegion(e.target.value)} maxLength={50} placeholder="e.g. Rajasthan" className={inputClass} autoComplete="address-level1" />
            </Field>
            {account.address !== undefined && (
              <Field label="Address (for your membership card)" wide>
                <input value={address} onChange={(e) => setAddress(e.target.value)} maxLength={250} placeholder="House, street, area, PIN code" className={inputClass} autoComplete="street-address" />
              </Field>
            )}
          </div>

          <label className="mt-4 flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between text-[13px] font-semibold text-[#444]">
              <span>
                {"A line about yourself"}
                <span className="ml-1.5 text-xs font-normal text-[#8c8c8c]">{"(optional)"}</span>
              </span>
              <span className="text-xs font-normal text-[#8c8c8c]">{bio.length}/300</span>
            </span>
            <textarea value={bio} onChange={(e) => setBio(e.target.value.slice(0, 300))} rows={2} placeholder="For example: Bhajan singer from Jaipur. Seva is my prayer." className="w-full resize-none rounded-xl border border-[#e8ddd0] bg-white p-4 text-sm leading-relaxed text-[#3e1815] placeholder-[#a39a92] shadow-sm transition focus:border-[#e87722] focus:outline-none focus:ring-4 focus:ring-[#e87722]/15" />
          </label>

          {had && (
            <>
              <Part title="Family" hint="All optional. We use the dates only to send you our good wishes on the day." />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Marital status">
                  <select value={marital ?? ""} onChange={(e) => setMarital((e.target.value || null) as PersonalDetails["maritalStatus"])} className={inputClass}>
                    <option value="">{"Choose"}</option>
                    <option value="single">{"Single"}</option>
                    <option value="married">{"Married"}</option>
                    <option value="widowed">{"Widowed"}</option>
                    <option value="other">{"Other"}</option>
                  </select>
                </Field>
                {(marital === "married" || marital === "widowed") && (
                  <>
                    <Field label="Wedding anniversary">
                      <input type="date" value={anniversary} max={today()} min="1900-01-01" onChange={(e) => setAnniversary(e.target.value)} className={inputClass} />
                    </Field>
                    <Field label={gender === "female" ? "Husband's name" : gender === "male" ? "Wife's name" : "Husband's or wife's name"}>
                      <input value={spouse.name} onChange={(e) => setSpouse((v) => ({ ...v, name: e.target.value }))} maxLength={120} className={inputClass} />
                    </Field>
                    <Field label="Their date of birth">
                      <input type="date" value={spouse.dateOfBirth ?? ""} max={today()} min="1900-01-01" onChange={(e) => setSpouse((v) => ({ ...v, dateOfBirth: e.target.value }))} className={inputClass} />
                    </Field>
                    <Field label="Their mobile">
                      <input value={spouse.mobile ?? ""} onChange={(e) => setSpouse((v) => ({ ...v, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) }))} inputMode="numeric" placeholder="10-digit number" className={inputClass} />
                    </Field>
                  </>
                )}
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[13px] font-semibold text-[#444]">
                    {"Children"}
                    <span className="ml-1.5 text-xs font-normal text-[#8c8c8c]">{"(if any)"}</span>
                  </p>
                  {children.length < 12 && (
                    <button type="button" onClick={() => setChildren((c) => [...c, { name: "", dateOfBirth: "", gender: null }])} className="inline-flex items-center gap-1.5 rounded-full border border-[#e0b94f] px-3.5 py-1.5 text-xs font-bold text-[#6b1f1f] hover:bg-[#fff4d6]">
                      <Plus className="h-3.5 w-3.5" aria-hidden /> {"Add a child"}
                    </button>
                  )}
                </div>
                {children.length > 0 && (
                  <ul className="mt-3 flex flex-col gap-3">
                    {children.map((child, i) => (
                      <li key={i} className="grid gap-2 rounded-2xl border border-[#f0e3cc] bg-[#fffaf3] p-3 sm:grid-cols-[1.4fr_1fr_auto_auto] sm:items-center">
                        <input value={child.name} onChange={(e) => setChildren((c) => c.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} maxLength={120} placeholder="Name" aria-label={`Child ${i + 1} name`} className={inputClass} />
                        <input type="date" value={child.dateOfBirth ?? ""} max={today()} min="1900-01-01" onChange={(e) => setChildren((c) => c.map((x, j) => (j === i ? { ...x, dateOfBirth: e.target.value } : x)))} aria-label={`Child ${i + 1} date of birth`} className={inputClass} />
                        <select value={child.gender ?? ""} onChange={(e) => setChildren((c) => c.map((x, j) => (j === i ? { ...x, gender: (e.target.value || null) as FamilyPerson["gender"] } : x)))} aria-label={`Child ${i + 1}: son or daughter`} className={inputClass}>
                          <option value="">{"Son / daughter"}</option>
                          <option value="male">{"Son"}</option>
                          <option value="female">{"Daughter"}</option>
                        </select>
                        <button type="button" onClick={() => setChildren((c) => c.filter((_, j) => j !== i))} aria-label={`Remove child ${i + 1}`} className="flex h-12 w-12 items-center justify-center justify-self-end rounded-xl text-[#a33] hover:bg-red-50">
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {fieldErrors._family && <p className="mt-3 text-xs text-red-600">{fieldErrors._family}</p>}
            </>
          )}

          <div className="mt-7">
            <h3 className="font-serif text-lg font-bold text-[#6b1f1f]">{"Your links"}</h3>
            <p className="mb-3 text-sm text-[#6b6b6b]">{"Just write your username. Leave a box empty to skip it."}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {PLATFORMS.map((p) => (
                <label key={p.key} className="flex flex-col gap-1.5">
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-[#444]">
                    <p.icon size={18} color={p.colour} />
                    {p.label}
                  </span>
                  <span className={`flex h-12 items-center overflow-hidden rounded-xl border bg-white shadow-sm transition focus-within:border-[#e87722] focus-within:ring-4 focus-within:ring-[#e87722]/15 ${fieldErrors[p.key] ? "border-red-400" : "border-[#e8ddd0]"}`}>
                    <span className="notranslate shrink-0 border-r border-[#f0e6d9] bg-[#fdf8f1] px-3 py-3.5 text-[13px] text-[#8a7d72]" translate="no">
                      {p.prefix ? p.prefix : "https://"}
                    </span>
                    <input value={links[p.key]} onChange={(e) => setLinks((l) => ({ ...l, [p.key]: e.target.value.trim() }))} placeholder={p.placeholder} autoCapitalize="none" autoCorrect="off" spellCheck={false} className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-[#3e1815] placeholder-[#a39a92] focus:outline-none" />
                  </span>
                  {fieldErrors[p.key] && <span className="text-xs text-red-600">{fieldErrors[p.key]}</span>}
                </label>
              ))}
            </div>
          </div>

          {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
        </div>

        <footer className="flex shrink-0 items-center justify-end gap-3 border-t border-[#f0e6d9] px-6 py-4 sm:px-8">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-full px-5 py-3 text-sm font-semibold text-[#6b1f1f] transition-colors hover:bg-[#fdf6ec]">
            {"Cancel"}
          </button>
          <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-[#e87722] px-8 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(232,119,34,0.35)] transition-transform hover:scale-[1.03] disabled:opacity-60">
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {saving ? "Saving…" : "Save changes"}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
