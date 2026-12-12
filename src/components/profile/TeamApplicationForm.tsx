"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, MapPin, Pencil, Send } from "lucide-react";
import Combobox from "@/components/ui/Combobox";
import { ApiError, upgradesApi, type DesignationSeat, type MyUpgrades, type SeatHolder } from "@/lib/api";
import { PersonCard } from "@/components/team/PlacePeople";
import { Avatar } from "@/components/team/MemberCard";
import type { PlacePerson } from "@/lib/teams";
import { useDistrictPlaces } from "@/lib/placeData";
import {
  LIMITS,
  OCCUPATIONS,
  OTHER,
  TEAM_LEVELS,
  answersAsNote,
  countryOptions,
  designationsFor,
  districtOptions,
  matchOccupation,
  stateOptions,
  townOptions,
  villageOptions,
  type Answers,
  type LocationField,
  type TeamLevel,
  type TeamLevelKey,
} from "@/lib/teamApplication";
import { COMING_SOON } from "@/lib/teams";
import { cn } from "@/lib/utils";

/** What the account already knows about the member, so they are not asked again. */
export interface ApplicantDetails {
  name: string;
  mobile: string;
  email: string;
  occupation?: string | null;
  bio?: string | null;
}

interface Form {
  level: TeamLevelKey | "";
  country: string;
  state: string;
  district: string;
  town: string;
  sector: string;
  village: string;
  designation: string;
  otherDesignation: string;
  occupation: string;
  otherOccupation: string;
  organisation: string;
  experience: string;
  about: string;
  why: string;
}
type Errors = Partial<Record<keyof Form, string>>;

const STEPS = ["Team", "Location", "Designation", "About you", "Review"];
const REVIEW = 4;
const LOCATION: Record<LocationField, { label: string; placeholder: string; error: string }> = {
  country: { label: "Country", placeholder: "Choose your country", error: "Choose your country." },
  state: { label: "State / Union Territory", placeholder: "Choose your state", error: "Choose your state." },
  district: { label: "District", placeholder: "Choose your district", error: "Choose your district." },
  town: { label: "City / Town", placeholder: "Choose your city or town", error: "Choose your city or town." },
  sector: { label: "Sector / Colony", placeholder: "e.g. Sector 21 or Shyam Colony", error: "Write your sector or colony." },
  village: { label: "Village", placeholder: "Choose your village", error: "Choose your village." },
};
/** Choosing a bigger place clears everything chosen inside it. */
const INSIDE: Record<LocationField, LocationField[]> = {
  country: [],
  state: ["district", "town", "sector", "village"],
  district: ["town", "sector", "village"],
  town: ["sector"],
  sector: [],
  village: [],
};
const NONE: Record<LocationField, string> = { country: "", state: "", district: "", town: "", sector: "", village: "" };
/** The fewest letters that make an answer. */
const MIN = 10;

const tidy = (s: string) => s.replace(/›/g, " ").trim().replace(/\s+/g, " ");
const inputClass =
  "w-full rounded-xl border bg-white px-3.5 py-3 text-[15px] text-[#3e1815] shadow-sm transition placeholder:text-[#8a8580] focus:border-[#e87722] focus:outline-none focus:ring-2 focus:ring-[#e87722]/20";
const border = (error?: string) => (error ? "border-red-400" : "border-[#e8d7bf]");

/**
 * "Apply for Team Membership", one question at a time: the team, the place in it, the post they would like, a little about
 * them, then everything on one page to check before it is sent. It is only a request: the team looks at it later.
 */
export default function TeamApplicationForm({ data, applicant, onSent }: { data: MyUpgrades; applicant: ApplicantDetails; onSent: () => void }) {
  const limits = data.applicationForm ? LIMITS.full : LIMITS.short;

  const [form, setForm] = useState<Form>(() => {
    // what they wrote last time, or what their profile says
    const last = data.requests.find((r) => r.application)?.application;
    const work = matchOccupation(last?.occupation ?? applicant.occupation);
    return {
      level: "",
      ...NONE,
      designation: "",
      otherDesignation: "",
      occupation: work.occupation,
      otherOccupation: work.other,
      organisation: (last?.organisation ?? "").slice(0, limits.organisation),
      experience: (last?.experience ?? "").slice(0, limits.experience),
      about: (last?.about ?? applicant.bio ?? "").slice(0, limits.about),
      why: (last?.why ?? "").slice(0, limits.why),
    };
  });
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  /** they have seen the review, so after changing one part they go straight back to it */
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const sending = useRef(false);
  const top = useRef<HTMLDivElement>(null);
  const shownStep = useRef(0);

  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    top.current?.focus({ preventScroll: true });
  }, [step]);

  const level = TEAM_LEVELS.find((l) => l.key === form.level);
  const fields = level?.fields ?? [];
  const designations = form.level ? designationsFor(form.level, data) : [];
  const isOpen = (key: TeamLevelKey) => !COMING_SOON.includes(key) && data.levels.some((l) => l.key === key && l.enabled !== false);

  function set(patch: Partial<Form>) {
    setForm((f) => ({ ...f, ...patch }));
    setErrors((e) => {
      const rest = { ...e };
      for (const k of Object.keys(patch) as (keyof Form)[]) delete rest[k];
      return rest;
    });
    setFailure(null);
  }

  function chooseLevel(next: TeamLevel) {
    // the places the new team also asks for stay; the rest start again
    const places = { ...NONE };
    for (const f of next.fields) places[f] = form[f];
    const stays = designationsFor(next.key, data).includes(form.designation);
    set({ level: next.key, ...places, ...(stays ? {} : { designation: "", otherDesignation: "" }) });
  }

  function choosePlace(field: LocationField, value: string) {
    const cleared = value === form[field] ? {} : Object.fromEntries(INSIDE[field].map((f) => [f, ""]));
    set({ ...cleared, [field]: value });
  }

  /** What is still missing on a step. */
  function check(s: number): Errors {
    const e: Errors = {};
    if (s === 0 && (!level || !isOpen(level.key))) e.level = "Choose the team you would like to join.";
    if (s === 1) for (const f of fields) if (!tidy(form[f])) e[f] = LOCATION[f].error;
    if (s === 2) {
      if (!designations.includes(form.designation)) e.designation = "Choose a designation.";
      else if (seatOf(form.designation)?.full) e.designation = `${form.designation} is already filled here. Please choose another designation.`;
      else if (form.designation === OTHER && tidy(form.otherDesignation).length < 2) e.otherDesignation = "Write the designation you would like.";
    }
    if (s === 3) {
      if (!form.occupation) e.occupation = "Choose your occupation.";
      else if (form.occupation === OTHER && form.otherOccupation.trim().length < 2) e.otherOccupation = "Write what you do.";
      if (form.about.trim().length < MIN) e.about = "Please write a line or two about yourself.";
      if (form.why.trim().length < MIN) e.why = "Please tell us why you would like to join.";
    }
    return e;
  }

  /** The National and Management teams have no place to choose, so that step is passed over. */
  const skips = (s: number) => s === 1 && !!level && fields.length === 0;
  /** The first step before `until` that still needs something, or `until`. */
  function reach(until: number) {
    for (let s = 0; s < until; s++) if (Object.keys(check(s)).length) return s;
    return until;
  }

  function goTo(s: number, found: Errors = {}) {
    setErrors(found);
    if (s === REVIEW) setReviewed(true);
    setStep(s);
  }
  function next() {
    const found = check(step);
    if (Object.keys(found).length) return setErrors(found);
    if (reviewed) return goTo(reach(REVIEW));
    goTo(skips(step + 1) ? step + 2 : step + 1);
  }
  const back = () => goTo(skips(step - 1) ? step - 2 : step - 1);

  // a village already carries its tehsil ("Danta Ramgarh › Aloda")
  const place = fields.length === 0 ? (form.level === "national" ? "India" : "") : fields.map((f) => (f === "village" ? form.village : tidy(form[f]))).join(" › ");
  const post = form.designation === OTHER ? tidy(form.otherDesignation) : form.designation;

  // who already holds each post at the chosen place, and which are full (an older server cannot say: then none is)
  const [seats, setSeats] = useState<{ key: string; list: DesignationSeat[] } | null>(null);
  const [holder, setHolder] = useState<SeatHolder | null>(null);
  const seatsKey = `${form.level}|${place}`;
  useEffect(() => {
    if (step !== 2 || !form.level || seats?.key === seatsKey) return;
    let live = true;
    upgradesApi
      .seats(form.level, place)
      .then((list) => live && setSeats({ key: seatsKey, list }))
      .catch(() => live && setSeats({ key: seatsKey, list: [] }));
    return () => {
      live = false;
    };
  }, [step, form.level, place, seatsKey, seats?.key]);
  function seatOf(name: string) {
    return seats?.key === seatsKey ? seats.list.find((d) => d.name === name) : undefined;
  }
  // a post that turns out to be full is not kept chosen
  useEffect(() => {
    if (form.designation && seatOf(form.designation)?.full) setForm((f) => ({ ...f, designation: "" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seats]);
  const answers: Answers = {
    occupation: form.occupation === OTHER ? form.otherOccupation.trim() : form.occupation,
    organisation: form.organisation.trim() || undefined,
    experience: form.experience.trim() || undefined,
    about: form.about.trim(),
    why: form.why.trim(),
  };

  async function submit() {
    // one at a time, even when the button is pressed twice before it goes grey
    if (sending.current || !level) return;
    const s = reach(REVIEW);
    if (s !== REVIEW) return goTo(s, check(s));
    sending.current = true;
    setBusy(true);
    setFailure(null);
    try {
      await upgradesApi.request({
        level: level.key,
        area: place.slice(0, 160) || undefined,
        designation: form.designation,
        ...(form.designation === OTHER ? { otherDesignation: post } : {}),
        ...(data.applicationForm ? { application: answers } : { note: answersAsNote(answers) }),
      });
      onSent(); // the button stays off: the sent request takes this form's place
    } catch (err) {
      sending.current = false;
      setBusy(false);
      setFailure(err instanceof ApiError || err instanceof Error ? err.message : "Could not send your application. Please try again.");
    }
  }

  return (
    <div ref={top} tabIndex={-1} className="mt-6 flex scroll-mt-32 flex-col gap-6 focus:outline-none">
      {holder && <PersonCard person={asPerson(holder)} onClose={() => setHolder(null)} />}
      <Stepper step={step} canOpen={(s) => s !== step && !busy && reach(s) === s && !skips(s)} onOpen={goTo} />

      <div key={step} className="gs-rise relative z-10">
        {step === 0 && (
          <>
            <Heading title="Which team would you like to join?" text="Choose one. It decides how big an area you will serve." />
            <div role="radiogroup" aria-label="Team" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {TEAM_LEVELS.filter((l) => !l.apart).map((l) => (
                <TeamCard key={l.key} level={l} on={form.level === l.key} open={isOpen(l.key)} onChoose={() => chooseLevel(l)} />
              ))}
              {/* the two other teams, across the whole width below */}
              <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2 xl:col-span-3">
                {TEAM_LEVELS.filter((l) => l.apart).map((l) => (
                  <TeamCard key={l.key} level={l} on={form.level === l.key} open={isOpen(l.key)} onChoose={() => chooseLevel(l)} />
                ))}
              </div>
            </div>
            <Problem>{errors.level}</Problem>
          </>
        )}

        {step === 1 && level && (
          <>
            <Heading title="Where would you like to serve?" text={fields.length > 1 ? "Choose each place in order. You can type to find it." : "You can type to find it."} />
            <LocationFields fields={fields} form={form} errors={errors} onChoose={choosePlace} />
          </>
        )}

        {step === 2 && (
          <>
            <Heading title="Which designation would you like to apply for?" text="This is only your request. The team will decide the final designation." />
            {/* every card the height of the tallest (one with its holders' names), so they all look alike */}
            <div role="radiogroup" aria-label="Designation" className="grid auto-rows-fr gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {designations.map((d) => {
                const seat = seatOf(d);
                const full = Boolean(seat?.full);
                return (
                  <label key={d} className={cn(optionClass(form.designation === d, full), "py-3")}>
                    <input type="radio" name="team-designation" className="sr-only" disabled={full} checked={form.designation === d} onChange={() => set({ designation: d })} />
                    <Dot on={form.designation === d} />
                    <span className="min-w-0 flex-1">
                      {/* the name, and beside it whether it is filled or how many places are left */}
                      <span className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-[15px] font-semibold leading-snug text-[#3e1815]">{d}</span>
                        {full ? (
                          <span className="text-[11px] font-semibold text-[#b91c1c]">{"Filled"}</span>
                        ) : seat?.seatsLeft != null && seat.holders.length > 0 ? (
                          <span className="text-[11px] font-semibold text-[#1e7b3a]">{`${seat.seatsLeft} ${seat.seatsLeft === 1 ? "place" : "places"} left`}</span>
                        ) : null}
                      </span>
                      {/* who holds it, inside the card: each name opens their profile card, as on the team page */}
                      {seat && seat.holders.length > 0 && (
                        <span className="mt-1 flex flex-wrap items-center gap-1">
                          {seat.holders.slice(0, 3).map((h) => (
                            <button
                              key={h.id}
                              type="button"
                              onClick={(e) => {
                                // only the card opens: the post is not chosen
                                e.preventDefault();
                                e.stopPropagation();
                                setHolder(h);
                              }}
                              title={`See ${h.name}'s profile`}
                              className="pointer-events-auto flex max-w-full cursor-pointer items-center gap-1 rounded-full border border-[#e8d7bf] bg-white py-px pl-px pr-2 text-[11px] font-semibold text-[#6b1f1f] opacity-100 transition hover:border-[#e87722] hover:text-[#e87722]"
                            >
                              <Avatar name={h.name} photoUrl={h.photoUrl} size={16} />
                              <span translate="no" className="notranslate truncate">
                                {h.name}
                              </span>
                            </button>
                          ))}
                          {seat.holders.length > 3 && <span className="text-[11px] font-semibold text-[#8a7560]">{`+${seat.holders.length - 3} more`}</span>}
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
            <Problem>{errors.designation}</Problem>
            {form.designation === OTHER && (
              <div className="mt-4 max-w-md">
                <Field label="Your desired designation" required error={errors.otherDesignation}>
                  {(p) => <input {...p} value={form.otherDesignation} maxLength={40} onChange={(e) => set({ otherDesignation: e.target.value })} placeholder="e.g. Media Coordinator" className={cn(inputClass, border(errors.otherDesignation))} />}
                </Field>
              </div>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <Heading title="Tell us about yourself" text="We already have your name and contact details, so there are only a few questions." />
            <Applicant applicant={applicant} />
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field label="Current occupation" required error={errors.occupation}>
                {(p) => (
                  <select {...p} value={form.occupation} onChange={(e) => set({ occupation: e.target.value })} className={cn(inputClass, border(errors.occupation), !form.occupation && "text-[#8a8580]")}>
                    <option value="">Choose your occupation</option>
                    {OCCUPATIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              {form.occupation === OTHER && (
                <Field label="What do you do?" required error={errors.otherOccupation}>
                  {(p) => <input {...p} value={form.otherOccupation} maxLength={80} onChange={(e) => set({ otherOccupation: e.target.value })} placeholder="e.g. Farmer, homemaker, retired" className={cn(inputClass, border(errors.otherOccupation))} />}
                </Field>
              )}
              <Field label="Organisation / business name" wide={form.occupation === OTHER}>
                {(p) => <input {...p} value={form.organisation} maxLength={limits.organisation} onChange={(e) => set({ organisation: e.target.value })} placeholder="Where you work or study" className={cn(inputClass, border())} />}
              </Field>
              <Field wide label="Previous social work experience" count={[form.experience.length, limits.experience]}>
                {(p) => <textarea {...p} rows={2} value={form.experience} maxLength={limits.experience} onChange={(e) => set({ experience: e.target.value })} placeholder="e.g. Helped at langar seva, blood donation camps or a temple trust" className={cn(inputClass, border(), "resize-y")} />}
              </Field>
              <Field wide label="Tell us about yourself" required error={errors.about} count={[form.about.length, limits.about]}>
                {(p) => <textarea {...p} rows={3} value={form.about} maxLength={limits.about} onChange={(e) => set({ about: e.target.value })} placeholder="e.g. Your family, your interests and your connection with Baba Shyam" className={cn(inputClass, border(errors.about), "resize-y")} />}
              </Field>
              <Field wide label="Why would you like to join Shyam Jagat?" required error={errors.why} count={[form.why.length, limits.why]}>
                {(p) => <textarea {...p} rows={3} value={form.why} maxLength={limits.why} onChange={(e) => set({ why: e.target.value })} placeholder="e.g. What you would like to do for devotees in your area" className={cn(inputClass, border(errors.why), "resize-y")} />}
              </Field>
            </div>
          </>
        )}

        {step === REVIEW && level && (
          <>
            <Heading title="Check your application" text="Please read it once. You can change anything before you send it." />
            <div className="flex flex-col gap-3">
              <div className="grid gap-3 lg:grid-cols-3">
                <Summary title="Selected team" onEdit={() => goTo(0)} disabled={busy}>
                  <p className="font-serif text-lg font-bold text-[#3e1815]">{level.name}</p>
                </Summary>
                <Summary title="Selected location" onEdit={fields.length ? () => goTo(1) : undefined} disabled={busy}>
                  <p className="flex items-start gap-1.5 font-semibold text-[#3e1815]">
                    <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#e87722]" aria-hidden />
                    <span translate={fields.length ? "no" : undefined} className={cn("min-w-0 break-words", fields.length > 0 && "notranslate")}>
                      {fields.length ? place : level.wherever}
                    </span>
                  </p>
                </Summary>
                <Summary title="Requested designation" onEdit={() => goTo(2)} disabled={busy}>
                  <p className="break-words font-semibold text-[#3e1815]">{post}</p>
                </Summary>
              </div>
              <Summary title="Personal details" onEdit={() => goTo(3)} disabled={busy}>
                <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                  <Detail label="Full name" value={applicant.name} asIs />
                  <Detail label="Mobile number" value={applicant.mobile} asIs />
                  <Detail label="Email address" value={applicant.email} asIs />
                  <Detail label="Current occupation" value={answers.occupation} />
                  <Detail label="Organisation / business" value={answers.organisation} />
                  <Detail wide label="Previous social work" value={answers.experience} />
                  <Detail wide label="About yourself" value={answers.about} />
                  <Detail wide label="Why you would like to join" value={answers.why} />
                </dl>
              </Summary>
            </div>
          </>
        )}
      </div>

      {failure && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {failure}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-[#f0e2cc] pt-5 sm:flex-row sm:items-center">
        {step > 0 && (
          <button type="button" onClick={back} disabled={busy} className="flex items-center justify-center gap-2 rounded-xl border border-[#e0c9a6] bg-white px-5 py-3 text-sm font-bold text-[#6b1f1f] transition hover:bg-[#fff8ec] disabled:opacity-60">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>Back</span>
          </button>
        )}
        {step === REVIEW && <p className="text-center text-xs text-[#6b6b6b] sm:ml-auto sm:text-right">Nothing to pay now. The team will review your request first.</p>}
        <button
          type="button"
          onClick={() => (step === REVIEW ? void submit() : next())}
          disabled={busy}
          className={cn(
            "flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f47700] to-[#ff9417] px-7 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-105 disabled:opacity-60",
            step !== REVIEW && "sm:ml-auto",
          )}
        >
          {step === REVIEW ? (
            <>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
              <span>{busy ? "Sending…" : "Submit Application"}</span>
            </>
          ) : (
            <>
              <span>{reviewed ? "Save and review" : "Next"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </>
          )}
        </button>
      </div>
    </div>
  );
}

/* ───────── The places ───────── */

function LocationFields({ fields, form, errors, onChoose }: { fields: LocationField[]; form: Form; errors: Errors; onChoose: (field: LocationField, value: string) => void }) {
  const needsPlaces = fields.includes("town") || fields.includes("village");
  const places = useDistrictPlaces(needsPlaces && form.district ? form.state : null, form.district);
  // undefined only while a district's list is on its way
  const loading = needsPlaces && !!form.district && places === undefined;

  const options = useMemo(
    () => ({
      country: fields.includes("country") ? countryOptions() : [],
      state: stateOptions(),
      district: districtOptions(form.state),
      town: fields.includes("town") ? townOptions(form.state, form.district, places) : [],
      village: fields.includes("village") ? villageOptions(places) : [],
    }),
    [fields, form.state, form.district, places],
  );

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {fields.map((f) => {
        const { label, placeholder } = LOCATION[f];
        if (f === "sector") {
          return (
            <Field key={f} label={label} required error={errors.sector} hint={form.town ? undefined : "Choose your city or town first."}>
              {(p) => <input {...p} value={form.sector} maxLength={60} disabled={!form.town} onChange={(e) => onChoose("sector", e.target.value)} placeholder={placeholder} className={cn(inputClass, border(errors.sector), "disabled:cursor-not-allowed disabled:bg-[#f6f2ec] disabled:opacity-70")} />}
            </Field>
          );
        }
        const local = f === "town" || f === "village";
        const waitsFor = f === "district" && !form.state ? "Choose your state first." : local && !form.district ? "Choose your district first." : undefined;
        const hint = waitsFor ?? (local && !loading ? "Not in the list? Type the name, then choose it." : undefined);
        return (
          <Field key={f} label={label} required error={errors[f]} hint={hint}>
            {(p) => (
              <Combobox
                // a new one when the place above it changes
                key={f === "state" || f === "country" ? f : f === "district" ? form.state : `${form.state}/${form.district}`}
                id={p.id}
                describedBy={p["aria-describedby"]}
                value={form[f]}
                onChange={(v) => onChoose(f, v)}
                options={options[f]}
                placeholder={placeholder}
                disabled={!!waitsFor}
                loading={local && loading}
                invalid={!!errors[f]}
                allowCustom={local}
              />
            )}
          </Field>
        );
      })}
    </div>
  );
}

/* ───────── Small parts ───────── */

function Stepper({ step, canOpen, onOpen }: { step: number; canOpen: (s: number) => boolean; onOpen: (s: number) => void }) {
  return (
    <nav aria-label="Application steps">
      {/* on a phone: the step's name and a bar */}
      <div className="sm:hidden">
        <p className="flex items-baseline justify-between gap-3 text-[13px]">
          <span className="font-bold text-maroon">{STEPS[step]}</span>
          <span className="text-[#8a6a4a]">{`Step ${step + 1} of ${STEPS.length}`}</span>
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#f3e3c3]">
          <div className="h-full rounded-full bg-gradient-to-r from-[#f47700] to-[#ffb347] transition-all duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>
      <ol className="hidden items-center sm:flex">
        {STEPS.map((name, s) => {
          const done = s < step;
          return (
            <li key={name} className={cn("flex items-center", s < STEPS.length - 1 && "flex-1")}>
              <button type="button" onClick={() => onOpen(s)} disabled={!canOpen(s)} aria-label={`Step ${s + 1}: ${name}`} aria-current={s === step ? "step" : undefined} className="flex items-center gap-2 rounded-lg text-left enabled:hover:opacity-80">
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold transition-colors",
                    s === step ? "bg-[#e87722] text-white ring-4 ring-[#e87722]/20" : done ? "bg-maroon text-white" : "border border-[#e0cdae] bg-white text-[#8a6a4a]",
                  )}
                >
                  {done ? <Check className="h-4 w-4" aria-hidden /> : s + 1}
                </span>
                <span className={cn("hidden text-[13px] font-semibold lg:block", s === step ? "text-[#3e1815]" : "text-[#8a6a4a]")}>{name}</span>
              </button>
              {s < STEPS.length - 1 && <span aria-hidden className={cn("mx-2 h-0.5 min-w-3 flex-1 rounded-full", done ? "bg-maroon" : "bg-[#f0e2cc]")} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const optionClass = (on: boolean, shut = false, dark = false) =>
  cn(
    "relative flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#e87722]/50 has-[:focus-visible]:ring-offset-2",
    shut ? cn("cursor-not-allowed opacity-60", dark ? "border-[#e0c193] bg-[#f7e2c0]" : "border-[#eee7dd] bg-[#faf7f3]") : "cursor-pointer",
    !shut && (on ? "border-[#e87722] bg-gradient-to-br from-[#fff3e0] to-[#ffe7c2] shadow-sm" : dark ? "border-[#e0c193] bg-[#f7e2c0] hover:border-[#d9a55c] hover:shadow-sm" : "border-[#eadfd2] bg-white hover:border-[#e8b678] hover:shadow-sm"),
  );

function TeamCard({ level, on, open, onChoose }: { level: TeamLevel; on: boolean; open: boolean; onChoose: () => void }) {
  const Icon = level.icon;
  const soon = COMING_SOON.includes(level.key);
  return (
    <label className={cn(optionClass(on, !open, level.apart), "items-start")}>
      <input type="radio" name="team-level" className="sr-only" checked={on} disabled={!open} onChange={onChoose} />
      <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors", on ? "bg-gradient-to-br from-[#f47700] to-[#d4af37] text-white" : level.apart ? "bg-[#7a1f1f] text-[#ffe0a3]" : "bg-[#fdf1df] text-[#c2560c]")}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-serif text-[17px] font-bold leading-tight text-[#3e1815]">{level.name}</span>
        <span className="mt-1 block text-[13px] leading-snug text-[#5c4a42]">{open || soon ? level.description : "Not open for applications just now."}</span>
      </span>
      {soon ? <span className="shrink-0 rounded-full bg-[#7a1f1f] px-2.5 py-1 text-[11px] font-bold text-[#ffe0a3]">{"Coming soon"}</span> : <Dot on={on} />}
    </label>
  );
}

/** A post holder as the team page's profile card takes them. */
function asPerson(h: SeatHolder): PlacePerson {
  const p = h.person;
  return {
    id: h.id,
    name: h.name,
    photoUrl: h.photoUrl,
    city: p?.city ?? null,
    place: null,
    placeId: null,
    kind: p?.kind,
    tags: p?.tags,
    verified: p?.verified,
    phone: p?.phone ?? null,
    since: p?.joined ?? "",
    bio: p?.about ?? null,
    links: p?.links,
    referralCode: p?.referralCode ?? null,
    cardCode: p?.cardCode ?? null,
    rank: p?.rank ?? null,
  };
}

function Dot({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors", on ? "border-[#e87722] bg-[#e87722] text-white" : "border-[#d9c8b0] bg-white")}>
      {on && <Check className="h-3 w-3" strokeWidth={3.5} />}
    </span>
  );
}

function Heading({ title, text }: { title: string; text: string }) {
  return (
    <div className="mb-4">
      <h3 className="font-serif text-lg font-bold text-maroon sm:text-xl">{title}</h3>
      <p className="mt-0.5 text-[13.5px] text-[#6b6b6b]">{text}</p>
    </div>
  );
}

function Problem({ children }: { children?: string }) {
  return children ? (
    <p role="alert" className="mt-2 text-[13px] font-medium text-red-600">
      {children}
    </p>
  ) : null;
}

function Field({
  label,
  required,
  error,
  hint,
  wide,
  count,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  wide?: boolean;
  /** [letters written, the most allowed]: shown when it is nearly full */
  count?: [number, number];
  children: (props: { id: string; "aria-invalid"?: true; "aria-required"?: true; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", wide && "sm:col-span-2")}>
      <label htmlFor={id} className="flex flex-wrap items-baseline gap-x-1.5 text-[13.5px] font-semibold text-[#3e1815]">
        <span>{label}</span>
        {required ? (
          <span aria-hidden className="text-red-600">
            *
          </span>
        ) : (
          <span className="text-xs font-normal text-[#757575]">(optional)</span>
        )}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-required": required || undefined, "aria-describedby": note ? `${id}-note` : undefined })}
      <div className="flex items-start justify-between gap-3 empty:hidden">
        {note && (
          <p id={`${id}-note`} role={error ? "alert" : undefined} className={cn("text-xs", error ? "font-medium text-red-600" : "text-[#757575]")}>
            {note}
          </p>
        )}
        {count && count[0] > count[1] * 0.8 && <p className="ml-auto text-xs tabular-nums text-[#757575]">{`${count[0]} / ${count[1]}`}</p>}
      </div>
    </div>
  );
}

/** Who is applying, from their account. */
function Applicant({ applicant }: { applicant: ApplicantDetails }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50/60 px-4 py-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-700 text-white">
        <Check className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm text-[#3e1815]">
          <span>Applying as</span>
          <b translate="no" className="notranslate">
            {applicant.name}
          </b>
        </p>
        <p translate="no" className="notranslate break-words text-xs text-[#6b5a52]">
          {[applicant.mobile, applicant.email].filter(Boolean).join(" · ")}
        </p>
      </div>
    </div>
  );
}

function Summary({ title, onEdit, disabled, children }: { title: string; onEdit?: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-[#eadfd2] bg-[#fffdf9] p-4 sm:p-5">
      <div className="mb-2 flex min-h-[28px] items-center justify-between gap-3">
        <h4 className="text-[13px] font-bold text-[#8a6a3f]">{title}</h4>
        {onEdit && (
          <button type="button" onClick={onEdit} disabled={disabled} aria-label={`Edit ${title.toLowerCase()}`} className="flex items-center gap-1 rounded-lg px-2 py-1 text-[13px] font-bold text-[#c2560c] transition hover:bg-[#fff1dc] disabled:opacity-60">
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            <span>Edit</span>
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

/** One answer on the review. Left out when they gave none. */
function Detail({ label, value, wide, asIs }: { label: string; value?: string; wide?: boolean; asIs?: boolean }) {
  if (!value) return null;
  return (
    <div className={cn("min-w-0", wide && "sm:col-span-2")}>
      <dt className="text-xs text-[#8a6a4a]">{label}</dt>
      <dd translate={asIs ? "no" : undefined} className={cn("whitespace-pre-line break-words text-[15px] text-[#3e1815]", asIs && "notranslate")}>
        {value}
      </dd>
    </div>
  );
}
