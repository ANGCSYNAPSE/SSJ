"use client";

import { Fragment, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import FieldGrid, {
  buildPayload,
  fileProblem,
  formatErrors,
  missingRequired,
  uploadedFromProfile,
  valuesFromProfile,
  type FieldErrors,
  type FieldValue,
  type FileValues,
  type FormValues,
} from "@/components/auth/signup/FieldInputs";
import type { Category, Field } from "@/components/auth/signup/categories";
import { ApiError, meApi, registrationsApi, uploadsApi, type LinkKey, type SocialLinks } from "@/lib/api";
import { cleanQuestions, questionsProblem } from "@/components/profile/BookingFormEditor";
import { ShowsEditor, WorksEditor, cleanShows, cleanWorks, showsFrom, showsProblem, worksFrom, worksProblem, type ShowRow, type WorkRow } from "@/components/profile/PerformerExtras";
import { bookingQuestions, worksOf, type BookingQuestion } from "@/lib/listings";
import SocialLinksEditor, { linksFrom, rowsFrom, type LinkRows } from "@/components/profile/SocialLinksEditor";
import ArtistPageEditor, { absolute, type PageOwner } from "@/components/profile/ArtistPageEditor";

/**
 * Fills in (or changes) a registration right on the profile page, with the same fields the registration form uses, so the person
 * never has to leave. Every step's fields are shown one under another. Saving sends only what was filled in; new files are
 * uploaded first. Nothing is lost if they cancel.
 */
/** Every field of the category's form, in its steps. */
const fields0 = (c: Category) => c.steps.flatMap((s) => s.fields);

export default function RegistrationEditor({
  category: given,
  data,
  links,
  owner,
  onCancel,
  onSaved,
}: {
  category: Category;
  data: Record<string, unknown>;
  /** the account's links; given, the form has a "Your links" section (saved on the account: the buttons on their page) */
  links?: SocialLinks | null;
  /** their account's name and photo: an artist's form is laid out like their page, which shows them */
  owner?: PageOwner;
  onCancel: () => void;
  onSaved: () => void | Promise<void>;
}) {
  // grouped the way their public page shows the details, where the category has that (artists, musicians, dancers)
  const category = useMemo(() => (given.pageSections ? { ...given, steps: given.pageSections } : given), [given]);
  const [values, setValues] = useState<FormValues>(() => valuesFromProfile(category, data));
  const [files, setFiles] = useState<FileValues>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const [linkRows, setLinkRows] = useState<LinkRows>(() => rowsFrom(links));
  const [linkErrors, setLinkErrors] = useState<Partial<Record<LinkKey, string>>>({});
  const showLinks = links !== undefined;
  // an artist's, dancer's or musician's own events and songs (or performances, work) for their page
  const pageExtras = Boolean(given.pageSections);
  const [showRows, setShowRows] = useState<ShowRow[]>(() => showsFrom(data.shows));
  const [workRows, setWorkRows] = useState<WorkRow[]>(() => worksFrom(data.playlist));
  const [bookingForm, setBookingForm] = useState<BookingQuestion[]>(() => bookingQuestions(data.bookingForm));
  const savedLabel = typeof data.bookingLabel === "string" ? data.bookingLabel.trim() : "";
  const [bookingLabel, setBookingLabel] = useState(savedLabel);
  // what was there when they opened it, to tell whether anything changed
  const [startValues] = useState<FormValues>(() => valuesFromProfile(category, data));
  const works = worksOf(category.key, [typeof values.primarySpecialty === "string" ? values.primarySpecialty : ""]);

  const uploaded = useMemo(() => uploadedFromProfile(category, data), [category, data]);
  // on an artist's page: the saved photos and videos they keep, and whether their account photo is the photo of the page
  const savedLists = useMemo(
    () => Object.fromEntries(fields0(category).filter((f) => f.type === "files").map((f) => [f.key, Array.isArray(uploaded[f.key]) ? (uploaded[f.key] as string[]) : []])),
    [category, uploaded],
  );
  const [kept, setKept] = useState<Record<string, string[]>>(savedLists);
  const [accountPhoto, setAccountPhoto] = useState(false);
  const pagePhoto = accountPhoto && !uploaded.profilePhoto ? absolute(owner?.photo) : null;
  const uploadedNow = useMemo(
    () => (pageExtras ? { ...uploaded, ...kept, ...(pagePhoto ? { profilePhoto: pagePhoto } : {}) } : uploaded),
    [pageExtras, uploaded, kept, pagePhoto],
  );
  // A declaration ("I confirm all this is true") belongs to the first registration, not to a later edit.
  const steps = useMemo(() => category.steps.map((s) => ({ ...s, fields: s.fields.filter((f) => !f.local) })).filter((s) => s.fields.length > 0), [category]);
  const fields = useMemo(() => steps.flatMap((s) => s.fields), [steps]);
  const missing = missingRequired(fields, values, files, uploadedNow);

  // anything changed and not saved yet: the Save button turns green
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const dirty =
    !same(values, startValues) ||
    Object.values(files).some((f) => (f?.length ?? 0) > 0) ||
    (pageExtras &&
      (accountPhoto ||
        Object.keys(savedLists).some((k) => !same(kept[k] ?? [], savedLists[k])) ||
        !same(cleanShows(showRows), cleanShows(showsFrom(data.shows))) ||
        !same(cleanWorks(workRows), cleanWorks(worksFrom(data.playlist))) ||
        !same(cleanQuestions(bookingForm), bookingQuestions(data.bookingForm)) ||
        bookingLabel.trim() !== savedLabel)) ||
    (showLinks && !same(linksFrom(linkRows), linksFrom(rowsFrom(links))));

  function setField(key: string, value: FieldValue) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setFormError([]);
  }

  function setFieldFiles(field: Field, picked: File[]) {
    const accepted: File[] = [];
    let problem: string | undefined;
    for (const file of picked) {
      const p = fileProblem(field, file);
      if (p) problem = problem ?? p;
      else accepted.push(file);
    }
    setFiles((f) => ({ ...f, [field.key]: accepted }));
    setErrors((e) => ({ ...e, [field.key]: problem }));
  }

  async function save() {
    setFormError([]);
    const extrasWrong = pageExtras ? (showsProblem(showRows) ?? worksProblem(workRows, works.item) ?? questionsProblem(bookingForm)) : null;
    if (extrasWrong) {
      setFormError([extrasWrong]);
      return;
    }
    const wrong = formatErrors(fields, values);
    if (Object.keys(wrong).length > 0) {
      setErrors(wrong);
      setFormError(["Please correct the highlighted details."]);
      top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    try {
      // New files go up first; their addresses are saved with the rest.
      const filePatch: Record<string, unknown> = {};
      const fileFields = fields.filter((f) => f.type === "file" || f.type === "files");
      const total = fileFields.reduce((n, f) => n + (files[f.key]?.length ?? 0), 0);
      let done = 0;
      let failed = 0;
      for (const field of fileFields) {
        const urls: string[] = [];
        for (const file of files[field.key] ?? []) {
          setPending(`Uploading files (${done + 1} of ${total})…`);
          try {
            urls.push((await uploadsApi.upload(file, "registrations")).url);
          } catch {
            failed += 1;
          }
          done += 1;
        }
        if (pageExtras && field.type === "files") {
          // the saved ones they kept, then the new ones
          const keep = kept[field.key] ?? [];
          if (urls.length > 0 || JSON.stringify(keep) !== JSON.stringify(savedLists[field.key] ?? [])) filePatch[field.key] = [...keep, ...urls];
        } else if (urls.length > 0) filePatch[field.key] = field.type === "files" ? urls : urls[0];
      }
      if (pagePhoto && !filePatch.profilePhoto) filePatch.profilePhoto = pagePhoto;
      if (failed > 0) {
        setFormError([`${failed} file${failed === 1 ? "" : "s"} could not be uploaded. Please try again.`]);
        setPending(null);
        return;
      }

      setPending("Saving…");
      // their links are on the account: saved first, only when changed
      if (showLinks && JSON.stringify(linksFrom(linkRows)) !== JSON.stringify(linksFrom(rowsFrom(links)))) {
        try {
          await meApi.update({ socialLinks: linksFrom(linkRows) });
        } catch (err) {
          if (err instanceof ApiError && err.errors?.length) {
            const mapped: Partial<Record<LinkKey, string>> = {};
            for (const e of err.errors) mapped[e.field.replace(/^socialLinks\./, "") as LinkKey] = e.message;
            setLinkErrors(mapped);
          }
          throw err;
        }
        setLinkErrors({});
      }
      // events and songs go only when changed, so a save that does not touch them works the same as before
      const extras: Record<string, unknown> = {};
      if (pageExtras) {
        if (JSON.stringify(cleanShows(showRows)) !== JSON.stringify(cleanShows(showsFrom(data.shows)))) extras.shows = cleanShows(showRows);
        if (JSON.stringify(cleanWorks(workRows)) !== JSON.stringify(cleanWorks(worksFrom(data.playlist)))) extras.playlist = cleanWorks(workRows);
        const questions = cleanQuestions(bookingForm);
        if (JSON.stringify(questions) !== JSON.stringify(bookingQuestions(data.bookingForm))) extras.bookingForm = questions;
        if (bookingLabel.trim() !== savedLabel) extras.bookingLabel = bookingLabel.trim();
      }
      await registrationsApi.updateMine(category.key, { ...buildPayload({ ...category, steps } as Category, values), ...filePatch, ...extras });
      await onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.errors?.length) {
        const mapped: FieldErrors = {};
        for (const { field, message } of err.errors) mapped[field.replace(/^profile\./, "")] = message;
        setErrors(mapped);
        setFormError(err.errors.map((e) => e.message));
      } else {
        setFormError([err instanceof ApiError ? err.message : "Something went wrong. Please try again."]);
      }
      top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } finally {
      setPending(null);
    }
  }

  const busy = Boolean(pending);

  if (pageExtras && owner) {
    return (
      <div ref={top} className="scroll-mt-32">
        <ArtistPageEditor
          kind={category.key}
          data={data}
          sections={steps}
          values={values}
          files={files}
          uploaded={uploadedNow}
          errors={errors}
          missing={missing}
          onChange={setField}
          onFiles={setFieldFiles}
          owner={owner}
          accountPhoto={accountPhoto}
          onAccountPhoto={setAccountPhoto}
          kept={kept}
          onKept={(key, urls) => setKept((k) => ({ ...k, [key]: urls }))}
          linkRows={linkRows}
          onLinkRows={(r) => { setLinkRows(r); setFormError([]); }}
          linkErrors={linkErrors}
          showRows={showRows}
          onShowRows={(r) => { setShowRows(r); setFormError([]); }}
          workRows={workRows}
          onWorkRows={(r) => { setWorkRows(r); setFormError([]); }}
          bookingForm={bookingForm}
          onBookingForm={(q) => { setBookingForm(q); setFormError([]); }}
          bookingLabel={bookingLabel}
          onBookingLabel={(l) => { setBookingLabel(l); setFormError([]); }}
          dirty={dirty}
          works={works}
          formError={formError}
          pending={pending}
          onSave={save}
          onCancel={onCancel}
        />
      </div>
    );
  }

  return (
    <div ref={top} className="scroll-mt-32 px-5 py-6 sm:px-6">
      <p className="mb-5 rounded-xl bg-[#fff8ec] px-4 py-3 text-sm text-[#595656]">
        {missing.length > 0
          ? `${missing.length} detail${missing.length === 1 ? "" : "s"} missing. Save now, finish later.`
          : "Everything required is filled in. Change anything you like, then save."}
      </p>

      <div className="flex flex-col gap-8">
        {steps.filter((step) => step.title !== "Private").map((step) => (
          <Fragment key={step.title}>
            <section>
              <h4 className="text-[13px] font-bold uppercase tracking-wide text-pf-e87722">{step.title}</h4>
              {step.blurb && <p className="mt-1 text-xs text-[#8a8580]">{step.blurb}</p>}
              <div className="mt-3" />
              <FieldGrid fields={step.fields} values={values} files={files} uploaded={uploaded} errors={errors} onChange={setField} onFiles={setFieldFiles} />
            </section>
            {/* after About, as on their page: Events, then Latest songs (or performances, work) */}
            {pageExtras && step.title === "About" && (
              <>
                <section>
                  <h4 className="text-[13px] font-bold uppercase tracking-wide text-pf-e87722">{"Events"}</h4>
                  <p className="mt-1 text-xs text-[#8a8580]">{"Your shows. Each is listed under Upcoming or Past on your page, by its date."}</p>
                  <div className="mt-3" />
                  <ShowsEditor rows={showRows} onChange={(r) => { setShowRows(r); setFormError([]); }} />
                </section>
                <section>
                  <h4 className="text-[13px] font-bold uppercase tracking-wide text-pf-e87722">{works.title}</h4>
                  <p className="mt-1 text-xs text-[#8a8580]">{"A title and a link for each, e.g. on YouTube."}</p>
                  <div className="mt-3" />
                  <WorksEditor rows={workRows} onChange={(r) => { setWorkRows(r); setFormError([]); }} add={works.add} placeholder={works.placeholder} />
                </section>
              </>
            )}
          </Fragment>
        ))}
        {showLinks && (
          <section>
            <h4 className="text-[13px] font-bold uppercase tracking-wide text-pf-e87722">{"Your links"}</h4>
            <p className="mt-1 text-xs text-[#8a8580]">{"The round buttons beside your name. Type only your name on each; the rest of the address is filled in."}</p>
            <div className="mt-3" />
            <SocialLinksEditor rows={linkRows} onChange={(r) => { setLinkRows(r); setFormError([]); }} errors={linkErrors} />
          </section>
        )}
        {steps.filter((step) => step.title === "Private").map((step) => (
          <section key={step.title}>
            <h4 className="text-[13px] font-bold uppercase tracking-wide text-pf-e87722">{step.title}</h4>
            {step.blurb && <p className="mt-1 text-xs text-[#8a8580]">{step.blurb}</p>}
            <div className="mt-3" />
            <FieldGrid fields={step.fields} values={values} files={files} uploaded={uploaded} errors={errors} onChange={setField} onFiles={setFieldFiles} />
          </section>
        ))}
      </div>

      {formError.length > 0 && (
        <div role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {formError.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-pf-d4af37/25 pt-5">
        <button type="button" onClick={onCancel} disabled={busy} className="rounded-full px-5 py-2.5 text-sm font-semibold text-pf-6b1f1f transition-colors hover:bg-pf-fff1d8 disabled:opacity-50">
          {"Cancel"}
        </button>
        {dirty && !busy && <span className="mr-auto text-xs font-semibold text-[#15803d]">{"You have unsaved changes"}</span>}
        <button
          type="button"
          onClick={save}
          disabled={busy || !dirty}
          title={dirty ? "Save your changes" : "Nothing changed yet"}
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-7 py-2.5 text-sm font-bold transition-all disabled:cursor-not-allowed",
            dirty || busy ? "bg-[#16a34a] text-white shadow-[0_8px_20px_#16a34a55] ring-4 ring-[#16a34a]/20 hover:-translate-y-0.5 hover:bg-[#15803d]" : "bg-[#ece8e2] text-[#9a948c]",
          )}
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {pending ?? (dirty ? "Save changes" : "Saved")}
        </button>
      </div>
    </div>
  );
}
