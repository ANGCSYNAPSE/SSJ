"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn, openPicker } from "@/lib/utils";
import { Camera, Check, Loader2, X } from "lucide-react";
import { PLATFORMS, handleOf, linkFrom } from "@/components/profile/socialLinks";
import { ApiError, meApi, type Dashboard, type FamilyPerson, type LinkKey, type PersonalDetails } from "@/lib/api";

const inputClass =
  "h-12 w-full rounded-xl border border-[#e8ddd0] bg-white px-4 text-sm text-pf-3e1815 placeholder-[#a39a92] shadow-sm transition focus:border-pf-e87722 focus:outline-none focus:ring-4 focus:ring-pf-e87722/15";

const today = () => new Date().toISOString().slice(0, 10);

/** A heading inside the form. */
function Part({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-3 mt-7 first:mt-0">
      <h3 className="font-serif text-lg font-bold text-pf-6b1f1f">{title}</h3>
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

/** A tick box with its words beside it. */
function Tick({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex items-center gap-2 self-start text-[13px] font-semibold text-[#444]">
      <span className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${checked ? "border-pf-e87722 bg-pf-e87722 text-white" : "border-pf-d9cbb9 bg-white"}`}>
        {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />}
      </span>
      {label}
    </button>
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

/** The line about themselves: short, so it fits under their name. */
const BIO_MAX = 150;
export default function EditProfileDialog({
  account,
  onClose,
  onSaved,
  onPhoto,
  cropping,
  uploading,
  photoError,
}: {
  account: Dashboard["account"];
  onPhoto: (file: File) => void;
  cropping: boolean;
  uploading: boolean;
  photoError: string | null;
  onClose: () => void;
  /** `mobileChanged`: a new mobile number was saved, so it needs verifying. */
  onSaved: (change?: { mobileChanged: boolean }) => void;
}) {
  const [name, setName] = useState(account.fullName);
  const [mobile, setMobile] = useState(account.mobile ?? "");
  const [password, setPassword] = useState("");
  const mobileChanged = mobile !== (account.mobile ?? "");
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
  const [hasKids, setHasKids] = useState((had?.children?.length ?? 0) > 0);
  const [waSame, setWaSame] = useState(had?.whatsappSame ?? true);
  const [whatsapp, setWhatsapp] = useState(had?.whatsapp ?? "");
  const married = marital === "married" || marital === "widowed";
  /** Grows or trims the list of children to the number chosen, keeping what was already written. */
  const setKidCount = (n: number) => setChildren((c) => (n <= c.length ? c.slice(0, n) : [...c, ...Array.from({ length: n - c.length }, () => ({ name: "", dateOfBirth: "", gender: null }))]));
  const setKid = (i: number, patch: Partial<FamilyPerson>) => setChildren((c) => c.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const [saving, setSaving] = useState(false);
  // anything changed and not saved yet: the Save button turns green
  const now = JSON.stringify({ name, mobile, password, city, region, address, bio, links, dob, gender, occupation, marital, anniversary, spouse, children, hasKids, waSame, whatsapp });
  const start = useRef(now);
  const dirty = now !== start.current;
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    first.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    if (cropping || saving) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [cropping, saving, onClose]);

  async function save() {
    setError(null);
    setFieldErrors({});
    if (name.trim().length < 2) {
      setError("Please write your name.");
      return;
    }
    if (mobileChanged && !/^[6-9]\d{9}$/.test(mobile)) {
      setFieldErrors({ mobile: "Enter a 10-digit mobile number." });
      setError("Please check the highlighted fields.");
      return;
    }
    if (had && !waSame && !/^\d{10}$/.test(whatsapp)) {
      setFieldErrors({ whatsapp: "Enter your 10-digit WhatsApp number." });
      setError("Please check the highlighted fields.");
      return;
    }
    setSaving(true);
    try {
      // the new mobile number first: if it is taken or the password is wrong, nothing else is saved
      if (mobileChanged) await meApi.changeMobile(mobile, password || undefined);
      await meApi.update({
        fullName: name.trim(),
        location: [city.trim(), region.trim()].filter(Boolean).join(", ") || null,
        ...(account.address !== undefined && { address: address.trim() || null }),
        bio: bio.trim().slice(0, BIO_MAX) || null,
        socialLinks: Object.fromEntries(PLATFORMS.map((p) => [p.key, linkFrom(p, links[p.key])])),
        ...(had && {
          dateOfBirth: dob || null,
          gender,
          occupation: occupation.trim() || null,
          maritalStatus: marital,
          anniversary: married ? anniversary || null : null,
          spouse: married && spouse.name?.trim() ? { name: spouse.name.trim(), dateOfBirth: spouse.dateOfBirth || null, mobile: spouse.mobile?.trim() || null } : null,
          whatsappSame: waSame,
          whatsapp: waSame ? null : whatsapp,
          children: (hasKids ? children : []).filter((c) => c.name.trim()).map((c) => ({ name: c.name.trim(), dateOfBirth: c.dateOfBirth || null, gender: c.gender ?? null })),
        }),
      });
      onSaved({ mobileChanged });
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
            <h2 className="font-serif text-2xl font-bold text-pf-6b1f1f">{"Edit your profile"}</h2>
            <p className="mt-1 text-sm text-[#6b6b6b]">{"Shown on your profile and card."}</p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fdf6ec] text-pf-3e1815 transition-colors hover:bg-pf-f3e3c3">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-8">
          <div className="mb-5">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#e8ddd0] px-4 py-2 text-sm font-semibold text-pf-6b1f1f focus-within:ring-2 focus-within:ring-pf-e87722">
              <Camera className="size-4" aria-hidden />
              {uploading ? "Uploading photo…" : "Change profile photo"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={uploading || cropping || saving}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (file) onPhoto(file);
                }}
              />
            </label>
            {photoError && <p role="alert" className="mt-2 text-sm text-red-800">{photoError}</p>}
          </div>
          <Part title="Basic details" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" optional={false}>
              <input ref={first} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} autoComplete="name" />
            </Field>
            {had && (
              <>
                <Field label="Date of birth">
                  <input type="date" onClick={openPicker} value={dob} max={today()} min="1900-01-01" onChange={(e) => setDob(e.target.value)} className={inputClass} autoComplete="bday" />
                </Field>
                <Field label="Gender">
                  <div className="flex h-12 gap-2">
                    {GENDERS.map(([key, text]) => (
                      <button key={key} type="button" onClick={() => setGender(gender === key ? null : key)} aria-pressed={gender === key} className={`flex-1 rounded-xl border text-sm font-semibold transition-colors ${gender === key ? "border-pf-e87722 bg-pf-fff1e3 text-pf-9a4b06" : "border-[#e8ddd0] text-pf-5b4a40 hover:bg-[#fffaf3]"}`}>
                        {text}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Occupation">
                  <input value={occupation} onChange={(e) => setOccupation(e.target.value)} maxLength={80} placeholder="e.g. Teacher, business, student" className={inputClass} />
                </Field>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-[#444]">{"Mobile number"}</span>
                  <span className={`flex h-12 items-center rounded-xl border bg-white ${fieldErrors.mobile ? "border-red-400" : "border-pf-e8dccb"} focus-within:border-pf-e87722`}>
                    <span className="notranslate pl-4 pr-1 text-sm font-semibold text-pf-5b4a40" translate="no">
                      {"+91"}
                    </span>
                    <input
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      inputMode="numeric"
                      autoComplete="tel-national"
                      aria-label="Mobile number"
                      aria-invalid={Boolean(fieldErrors.mobile)}
                      className="notranslate h-full min-w-0 flex-1 rounded-r-xl bg-transparent pr-4 text-sm text-pf-3e1815 focus:outline-none"
                      translate="no"
                    />
                  </span>
                  {fieldErrors.mobile && <span className="text-xs text-red-600">{fieldErrors.mobile}</span>}
                  {mobileChanged && (
                    <>
                      <span className="text-[11px] text-pf-8a6d3b">{"A new number needs verifying with a code after you save."}</span>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        placeholder="Your current password"
                        aria-label="Your current password"
                        aria-invalid={Boolean(fieldErrors.currentPassword)}
                        className={`${inputClass} ${fieldErrors.currentPassword ? "border-red-400" : ""}`}
                      />
                      {fieldErrors.currentPassword && <span className="text-xs text-red-600">{fieldErrors.currentPassword}</span>}
                    </>
                  )}
                  <Tick checked={waSame} onChange={setWaSame} label="This number is on WhatsApp" />
                </div>
                {!waSame && (
                  <Field label="WhatsApp number" optional={false}>
                    <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, "").slice(0, 10))} inputMode="numeric" placeholder="10-digit number" aria-invalid={Boolean(fieldErrors.whatsapp)} className={`${inputClass} ${fieldErrors.whatsapp ? "border-red-400" : ""}`} />
                    {fieldErrors.whatsapp && <span className="text-xs text-red-600">{fieldErrors.whatsapp}</span>}
                  </Field>
                )}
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
              <span className={`text-xs font-normal ${bio.length > BIO_MAX ? "text-red-600" : "text-[#8c8c8c]"}`}>{`${bio.length}/${BIO_MAX}`}</span>
            </span>
            <textarea value={bio} onChange={(e) => setBio(e.target.value.slice(0, BIO_MAX))} maxLength={BIO_MAX} rows={2} placeholder="For example: Bhajan singer from Jaipur. Seva is my prayer." className="w-full resize-none rounded-xl border border-[#e8ddd0] bg-white p-4 text-sm leading-relaxed text-pf-3e1815 placeholder-[#a39a92] shadow-sm transition focus:border-pf-e87722 focus:outline-none focus:ring-4 focus:ring-pf-e87722/15" />
          </label>

          {had && (
            <>
              <Part title="Family" hint="All optional. We use the dates only to send you our good wishes on the day." />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Are you married?">
                  <div className="flex h-12 gap-2">
                    {([["married", "Yes"], ["single", "No"]] as const).map(([key, text]) => {
                      const on = key === "married" ? married : marital === "single";
                      return (
                        <button key={key} type="button" onClick={() => setMarital(on ? null : key)} aria-pressed={on} className={`flex-1 rounded-xl border text-sm font-semibold transition-colors ${on ? "border-pf-e87722 bg-pf-fff1e3 text-pf-9a4b06" : "border-[#e8ddd0] text-pf-5b4a40 hover:bg-[#fffaf3]"}`}>
                          {text}
                        </button>
                      );
                    })}
                  </div>
                </Field>
                {married && (
                  <>
                    <Field label="Wedding anniversary">
                      <input type="date" onClick={openPicker} value={anniversary} max={today()} min="1900-01-01" onChange={(e) => setAnniversary(e.target.value)} className={inputClass} />
                    </Field>
                    <Field label={gender === "female" ? "Husband's name" : gender === "male" ? "Wife's name" : "Husband's or wife's name"}>
                      <input value={spouse.name} onChange={(e) => setSpouse((v) => ({ ...v, name: e.target.value }))} maxLength={120} className={inputClass} />
                    </Field>
                    <Field label={gender === "female" ? "Husband's date of birth" : gender === "male" ? "Wife's date of birth" : "Their date of birth"}>
                      <input type="date" onClick={openPicker} value={spouse.dateOfBirth ?? ""} max={today()} min="1900-01-01" onChange={(e) => setSpouse((v) => ({ ...v, dateOfBirth: e.target.value }))} className={inputClass} />
                    </Field>
                  </>
                )}
              </div>

              <div className="mt-5 rounded-2xl border border-pf-f0e3cc bg-[#fffaf3] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Tick
                    checked={hasKids}
                    onChange={(v) => {
                      setHasKids(v);
                      if (v && children.length === 0) setKidCount(1);
                    }}
                    label="I have children"
                  />
                  {hasKids && (
                    <label className="flex items-center gap-2 text-[13px] font-semibold text-[#444]">
                      {"How many?"}
                      <select value={children.length} onChange={(e) => setKidCount(Number(e.target.value))} className="h-10 rounded-xl border border-[#e8ddd0] bg-white px-3 text-sm text-pf-3e1815 focus:border-pf-e87722 focus:outline-none">
                        {Array.from({ length: 12 }, (_, i) => (
                          <option key={i + 1} value={i + 1}>
                            {i + 1}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
                {hasKids && children.length > 0 && (
                  <ul className="mt-4 flex flex-col gap-3">
                    {children.map((child, i) => (
                      <li key={i} className="grid gap-2 sm:grid-cols-[auto_1.4fr_1fr_1fr] sm:items-center">
                        <span className="text-xs font-bold uppercase tracking-wide text-pf-9a4b06">{`Child ${i + 1}`}</span>
                        <input value={child.name} onChange={(e) => setKid(i, { name: e.target.value })} maxLength={120} placeholder="Name" aria-label={`Child ${i + 1} name`} className={inputClass} />
                        <input type="date" onClick={openPicker} value={child.dateOfBirth ?? ""} max={today()} min="1900-01-01" onChange={(e) => setKid(i, { dateOfBirth: e.target.value })} aria-label={`Child ${i + 1} date of birth`} className={inputClass} />
                        <select value={child.gender ?? ""} onChange={(e) => setKid(i, { gender: (e.target.value || null) as FamilyPerson["gender"] })} aria-label={`Child ${i + 1}: son or daughter`} className={inputClass}>
                          <option value="">{"Son / daughter"}</option>
                          <option value="male">{"Son"}</option>
                          <option value="female">{"Daughter"}</option>
                        </select>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {fieldErrors._family && <p className="mt-3 text-xs text-red-600">{fieldErrors._family}</p>}
            </>
          )}

          <div className="mt-7">
            <h3 className="font-serif text-lg font-bold text-pf-6b1f1f">{"Your links"}</h3>
            <p className="mb-3 text-sm text-[#6b6b6b]">{"Just write your username. Leave a box empty to skip it."}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {PLATFORMS.map((p) => (
                <label key={p.key} className="flex flex-col gap-1.5">
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-[#444]">
                    <p.icon size={18} color={p.colour} />
                    {p.label}
                  </span>
                  <span className={`flex h-12 items-center overflow-hidden rounded-xl border bg-white shadow-sm transition focus-within:border-pf-e87722 focus-within:ring-4 focus-within:ring-pf-e87722/15 ${fieldErrors[p.key] ? "border-red-400" : "border-[#e8ddd0]"}`}>
                    <span className="notranslate shrink-0 border-r border-[#f0e6d9] bg-[#fdf8f1] px-3 py-3.5 text-[13px] text-pf-8a7d72" translate="no">
                      {p.prefix ? p.prefix : "https://"}
                    </span>
                    <input value={links[p.key]} onChange={(e) => setLinks((l) => ({ ...l, [p.key]: e.target.value.trim() }))} placeholder={p.placeholder} autoCapitalize="none" autoCorrect="off" spellCheck={false} className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-pf-3e1815 placeholder-[#a39a92] focus:outline-none" />
                  </span>
                  {fieldErrors[p.key] && <span className="text-xs text-red-600">{fieldErrors[p.key]}</span>}
                </label>
              ))}
            </div>
          </div>

          {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
        </div>

        <footer className="flex shrink-0 items-center justify-end gap-3 border-t border-[#f0e6d9] px-6 py-4 sm:px-8">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-full px-5 py-3 text-sm font-semibold text-pf-6b1f1f transition-colors hover:bg-[#fdf6ec]">
            {"Cancel"}
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving || !dirty}
            title={dirty ? "Save your changes" : "Nothing changed yet"}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-8 py-3 text-sm font-bold transition-all disabled:cursor-not-allowed",
              dirty || saving ? "bg-[#16a34a] text-white shadow-[0_10px_24px_#16a34a55] ring-4 ring-[#16a34a]/20 hover:scale-[1.03] hover:bg-[#15803d]" : "bg-[#ece8e2] text-[#9a948c]",
            )}
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {saving ? "Saving…" : dirty ? "Save changes" : "No changes yet"}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
