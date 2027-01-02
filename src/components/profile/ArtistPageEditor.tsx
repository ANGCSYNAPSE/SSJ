"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight, BadgeCheck, CalendarDays, Camera, Check, CircleAlert, Eye, Facebook, Globe, ImagePlus, Linkedin, Loader2, MapPin, PenLine, Play, RotateCcw, Twitter, X,
} from "lucide-react";
import FieldGrid, { type FieldErrors, type FieldValue, type FileValues, type FormValues, type UploadedFiles } from "@/components/auth/signup/FieldInputs";
import { MAX_FILE_MB, type Field, type Step } from "@/components/auth/signup/categories";
import { BookingForm, Dialog, Profile, bookLabelOf, firstName } from "@/components/artists/ArtistProfile";
import { BrandMark } from "@/components/artists/BrandMark";
import { initialsOf } from "@/components/directory/ListingCard";
import BookingFormEditor, { BOOKING_LABEL_MAX } from "@/components/profile/BookingFormEditor";
import PhotoCropDialog from "@/components/ui/PhotoCropDialog";
import { ShowsEditor, WorksEditor, cleanShows, cleanWorks, type ShowRow, type WorkRow } from "@/components/profile/PerformerExtras";
import SocialLinksEditor, { linksFrom, type LinkRows } from "@/components/profile/SocialLinksEditor";
import { filledLinks } from "@/components/profile/socialLinks";
import { API_URL, type CategoryKey, type LinkKey, type SocialLinks } from "@/lib/api";
import { kindsOf, lookOf, tint, useRoles, type ArtistLook } from "@/lib/artistLook";
import { toListing, type BookingQuestion, type Listing, type ListingKind } from "@/lib/listings";
import { cn } from "@/lib/utils";

/* The public page's pieces (ArtistProfile), so the editor looks like the page it changes. */
const card = "rounded-3xl bg-white px-8 py-6 shadow-[0_3px_12px_#20203308] max-[680px]:p-4";
const heading = "text-[24px] font-bold tracking-[-0.9px] max-[680px]:text-[21px]";
const circle = "flex h-10 w-10 items-center justify-center rounded-full bg-white";
const pill = "inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-2 text-[13px] font-semibold text-[#19191b] shadow-[0_4px_14px_#0000001f] transition-opacity hover:opacity-80";

export type PageOwner = { name: string; photo: string | null };

/** An address the page can show: uploads made absolute. */
export const absolute = (url: string | null | undefined) => (url ? (url.startsWith("/uploads/") ? `${API_URL}${url}` : url) : null);

/**
 * Their page as visitors see it, from their registration's details (and, while they edit, the details not saved yet): the
 * same builder the Artists page uses, so the preview is the page.
 */
export function pageListing(kind: CategoryKey, data: Record<string, unknown>, owner: PageOwner, links: SocialLinks | null | undefined, extra: Record<string, unknown> = {}): Listing {
  return toListing(kind as ListingKind, { id: typeof data.id === "string" ? data.id : "preview", ...data, ...extra, ownerName: owner.name, ownerPhoto: owner.photo, ownerLinks: links ?? {} });
}

/** Their saved page, shown on My roles until they press Edit: the public page itself, in a frame. */
export function SavedPagePreview({ kind, data, owner, links }: { kind: CategoryKey; data: Record<string, unknown>; owner: PageOwner; links?: SocialLinks | null }) {
  const roles = useRoles();
  const item = useMemo(() => pageListing(kind, data, owner, links), [kind, data, owner, links]);
  const look = useMemo(() => lookOf(item, roles), [item, roles]);
  return <PreviewFrame item={item} look={look} />;
}

function PreviewFrame({ item, look }: { item: Listing; look: ArtistLook }) {
  return (
    <div className="overflow-hidden rounded-[26px] border border-[#e3e3e8] bg-[#efeff2]">
      <p className="font-dm flex items-center gap-2 border-b border-[#e3e3e8] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#73747d]">
        <Eye className="h-4 w-4" aria-hidden /> {"How visitors see your page"}
      </p>
      <div className="max-h-[78vh] overflow-y-auto">
        <Profile item={item} look={look} others={[]} preview />
      </div>
    </div>
  );
}

/** A picture to show now: the file just chosen, else the one saved. */
function useObjectUrls(files: File[]) {
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return urls;
}

const isVideoFile = (f: File) => f.type.startsWith("video/");
const isAudioFile = (f: File) => f.type.startsWith("audio/");
const isVideoUrl = (u: string) => /\.(mp4|webm|mov)(\?|#|$)/i.test(u);
const isAudioUrl = (u: string) => /\.(mp3|wav|m4a|ogg)(\?|#|$)/i.test(u);

/** One picker button, for a single picture (cover, photo). */
function PickButton({ field, onPick, className, children, label }: { field: Field; onPick: (files: File[]) => void; className: string; children: React.ReactNode; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" onClick={() => input.current?.click()} className={className} aria-label={label} title={label}>
        {children}
      </button>
      <input
        ref={input}
        type="file"
        hidden
        accept={field.accept?.join(",")}
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (picked.length) onPick(picked.slice(0, 1));
        }}
      />
    </>
  );
}

function Section({ id, title, hint, children, className }: { id: string; title: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={cn(card, "scroll-mt-40", className)}>
      <header className="mb-4">
        <h2 className={heading}>{title}</h2>
        {hint && <p className="mt-1 text-[14px] text-[#73747d]">{hint}</p>}
      </header>
      {children}
    </section>
  );
}

const LINK_MARK: Partial<Record<LinkKey, typeof Globe>> = { facebook: Facebook, x: Twitter, linkedin: Linkedin, website: Globe };

export interface ArtistPageEditorProps {
  kind: CategoryKey;
  data: Record<string, unknown>;
  sections: Step[];
  values: FormValues;
  files: FileValues;
  uploaded: UploadedFiles;
  errors: FieldErrors;
  missing: Field[];
  onChange: (key: string, value: FieldValue) => void;
  onFiles: (field: Field, files: File[]) => void;
  owner: PageOwner;
  /** they use their account photo as the photo of their page */
  accountPhoto: boolean;
  onAccountPhoto: (on: boolean) => void;
  /** the saved files of each list (videos and photos, card photos) they keep: they can take any off */
  kept: Record<string, string[]>;
  onKept: (key: string, urls: string[]) => void;
  linkRows: LinkRows;
  onLinkRows: (rows: LinkRows) => void;
  linkErrors: Partial<Record<LinkKey, string>>;
  showRows: ShowRow[];
  onShowRows: (rows: ShowRow[]) => void;
  workRows: WorkRow[];
  onWorkRows: (rows: WorkRow[]) => void;
  /** their own questions on their Book form */
  bookingForm: BookingQuestion[];
  onBookingForm: (q: BookingQuestion[]) => void;
  /** the words on their Book button; empty means "Book <first name>" */
  bookingLabel: string;
  onBookingLabel: (label: string) => void;
  /** something was changed and is not saved yet: the Save button turns green */
  dirty: boolean;
  works: { title: string; add: string; placeholder: string };
  formError: string[];
  pending: string | null;
  onSave: () => void;
  onCancel: () => void;
}

/**
 * An artist's, dancer's or musician's registration, edited the way their page looks: the cover, their photo, name and place,
 * what they perform at beside Book, then About, Events, songs, videos and photos. "Preview" shows the page itself with the
 * changes not saved yet.
 */
export default function ArtistPageEditor(p: ArtistPageEditorProps) {
  const { values, files, uploaded, errors, onChange, onFiles, owner } = p;
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [linksOpen, setLinksOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  // a picture just chosen, opened to be framed before it is used
  const [framing, setFraming] = useState<{ field: Field; file: File; wide: boolean } | null>(null);
  const roles = useRoles();
  const busy = Boolean(p.pending);

  const byTitle = (title: string) => p.sections.find((s) => s.title === title)?.fields ?? [];
  const topFields = byTitle("Top of your page");
  const coverField = topFields.find((f) => f.key === "coverPhoto");
  const photoField = topFields.find((f) => f.key === "profilePhoto");
  const placeFields = topFields.filter((f) => f.type !== "file" && f.type !== "files");
  const besideFields = byTitle("Beside the Book button");
  const aboutFields = byTitle("About");
  const workField = byTitle("Videos & photos").find((f) => f.key === "workFiles");
  const cardField = byTitle("Your card").find((f) => f.key === "cardPhotos");
  const keptWork = useMemo(() => p.kept.workFiles ?? [], [p.kept.workFiles]);
  const keptCard = useMemo(() => p.kept.cardPhotos ?? [], [p.kept.cardPhotos]);
  const newCardFiles = useMemo(() => files.cardPhotos ?? [], [files.cardPhotos]);
  const newCard = useObjectUrls(newCardFiles);
  // date of birth, gender and consent were asked when they registered: not asked again on their page
  const privateFields = byTitle("Private");
  const missing = p.missing.filter((f) => !privateFields.some((x) => x.key === f.key));

  const newCover = useObjectUrls(useMemo(() => files.coverPhoto ?? [], [files.coverPhoto]))[0];
  const newPhoto = useObjectUrls(useMemo(() => files.profilePhoto ?? [], [files.profilePhoto]))[0];
  const newWorkFiles = useMemo(() => files.workFiles ?? [], [files.workFiles]);
  const newWork = useObjectUrls(newWorkFiles);

  const savedCover = absolute(uploaded.coverPhoto as string | null);
  const savedPhoto = absolute(uploaded.profilePhoto as string | null);
  const accountPhoto = absolute(owner.photo);
  const photo = newPhoto ?? savedPhoto ?? (p.accountPhoto || !savedPhoto ? accountPhoto : null);

  // the page as it will be once saved
  const item = useMemo(() => {
    const listing = pageListing(p.kind, p.data, owner, linksFrom(p.linkRows) as SocialLinks, {
      ...values,
      profilePhoto: uploaded.profilePhoto ?? (p.accountPhoto ? owner.photo : undefined),
      coverPhoto: uploaded.coverPhoto,
      workFiles: keptWork,
      cardPhotos: keptCard,
      bookingForm: p.bookingForm,
      bookingLabel: p.bookingLabel,
      shows: cleanShows(p.showRows),
      playlist: cleanWorks(p.workRows),
    });
    // files chosen but not uploaded yet: shown from the browser (a video's address says it is one)
    const pictures = newWork.filter((_, i) => !isVideoFile(newWorkFiles[i]) && !isAudioFile(newWorkFiles[i]));
    const videos = newWork.filter((_, i) => isVideoFile(newWorkFiles[i])).map((u) => `${u}#file.mp4`);
    return {
      ...listing,
      image: newPhoto ?? listing.image,
      cover: newCover ?? listing.cover,
      gallery: [...listing.gallery, ...pictures],
      videos: [...listing.videos, ...videos],
      cardPhotos: [...(listing.cardPhotos ?? []), ...newCard],
    };
  }, [p.kind, p.data, owner, p.linkRows, values, uploaded, p.accountPhoto, keptWork, keptCard, p.showRows, p.workRows, p.bookingForm, p.bookingLabel, newWork, newWorkFiles, newPhoto, newCover, newCard]);
  const look = useMemo(() => lookOf(item, roles), [item, roles]);
  const { theme } = look;
  const [c1, c2, c3] = theme.wash;
  const cover = item.cover ?? item.gallery.find((g) => g !== item.image) ?? null;
  const links = filledLinks(item.links);
  const first = firstName(owner.name);
  const bookLabel = bookLabelOf(item);
  const tagline = (typeof values.primarySpecialty === "string" && values.primarySpecialty) || look.name;

  // which card holds each field still needed, to take them there
  const where = (key: string) =>
    topFields.some((f) => f.key === key) ? "page-top" : besideFields.some((f) => f.key === key) ? "page-beside" : aboutFields.some((f) => f.key === key) ? "page-about" : privateFields.some((f) => f.key === key) ? "page-private" : key === "cardPhotos" ? "page-card" : "page-media";
  const goTo = (key: string) => {
    setMode("edit");
    window.setTimeout(() => document.getElementById(where(key))?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const maxWork = workField?.maxFiles ?? 5;
  const workCount = keptWork.length + newWorkFiles.length;
  const workInput = useRef<HTMLInputElement>(null);
  const maxCard = cardField?.maxFiles ?? 6;
  const cardCount = keptCard.length + newCardFiles.length;
  const cardInput = useRef<HTMLInputElement>(null);

  return (
    <div className="font-dm bg-[#efeff2] text-[15px] text-[#19191b]">
      {/* the bar: edit or preview, and save */}
      <div className="sticky top-[72px] z-20 flex flex-wrap items-center gap-2 border-b border-[#e3e3e8] bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
        <div role="tablist" aria-label="Edit or preview" className="flex items-center rounded-full bg-[#f4f4f6] p-1">
          {([["edit", "Edit page", PenLine], ["preview", "Preview", Eye]] as const).map(([key, label, Icon]) => (
            <button key={key} type="button" role="tab" aria-selected={mode === key} onClick={() => setMode(key)} className={cn("flex items-center gap-1.5 rounded-full px-4 py-[7px] text-[13px] font-semibold transition-colors", mode === key ? "bg-[#19191b] text-white" : "text-[#4b4c55] hover:text-[#19191b]")}>
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </button>
          ))}
        </div>
        {typeof p.data.id === "string" && (
          <a href={`/artists/${p.data.id}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full px-3 py-2 text-[13px] font-semibold text-[#4b4c55] hover:text-[#19191b]">
            {"My live page"} <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        )}
        <span className="flex-1" />
        <button type="button" onClick={p.onCancel} disabled={busy} className="rounded-full px-4 py-2 text-[14px] font-semibold text-[#4b4c55] hover:bg-[#f4f4f6] disabled:opacity-50">
          {"Cancel"}
        </button>
        {p.dirty && !busy && (
          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[#15803d] max-[520px]:hidden">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#16a34a]" aria-hidden /> {"Unsaved changes"}
          </span>
        )}
        <button
          type="button"
          onClick={p.onSave}
          disabled={busy || !p.dirty}
          title={p.dirty ? "Save your changes" : "Nothing changed yet"}
          className={cn(
            "flex items-center gap-2 rounded-full px-6 py-2.5 text-[14px] font-semibold transition-all disabled:cursor-not-allowed",
            p.dirty || busy
              ? "bg-[#16a34a] text-white shadow-[0_6px_18px_#16a34a55] ring-4 ring-[#16a34a]/20 hover:bg-[#15803d] disabled:opacity-80"
              : "bg-[#e6e6ea] text-[#8a8b94]",
          )}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
          {p.pending ?? (p.dirty ? "Save changes" : "Saved")}
        </button>
      </div>

      <div className="flex flex-col gap-6 px-3 py-6 sm:px-6">
        {/* what is still needed, each a link to its place */}
        {missing.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#fff4e5] px-4 py-3 text-[14px] text-[#8a4b00]">
            <CircleAlert className="h-4 w-4 shrink-0" aria-hidden />
            <span className="font-semibold">{"Still needed:"}</span>
            {missing.map((f) => (
              <button key={f.key} type="button" onClick={() => goTo(f.key)} className="rounded-full bg-white px-3 py-1 text-[13px] font-semibold text-[#8a4b00] shadow-sm hover:bg-[#fffaf2]">
                {f.label.replace(" (Optional)", "")}
              </button>
            ))}
            <span className="text-[13px] text-[#a0672a]">{"You can save now and finish later."}</span>
          </div>
        ) : (
          <p className="flex items-center gap-2 rounded-2xl bg-[#eaf8ef] px-4 py-3 text-[14px] font-semibold text-[#17683a]">
            <Check className="h-4 w-4" aria-hidden /> {"Everything required is filled in. Change anything, check the preview, then save."}
          </p>
        )}

        {p.formError.length > 0 && (
          <div role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-[14px] font-medium text-red-700">
            {p.formError.map((m) => (
              <p key={m}>{m}</p>
            ))}
          </div>
        )}

        {mode === "preview" ? (
          <PreviewFrame item={item} look={look} />
        ) : (
          <>
            {/* the top of the page, edited in place */}
            <section id="page-top" className="relative scroll-mt-40 rounded-[28px] bg-white p-1 shadow-[0_3px_12px_#20203308]">
              <div
                className="relative h-[clamp(200px,22vw,240px)] rounded-3xl bg-cover bg-center max-[680px]:h-44"
                style={{
                  backgroundImage: cover
                    ? `linear-gradient(transparent 34%, #ffffff50 58%, white 99%), url("${cover}")`
                    : `linear-gradient(transparent 34%, #ffffff50 58%, white 99%), radial-gradient(ellipse at 30% 62%, ${tint(c3, 235)} 0 9%, transparent 26%), linear-gradient(180deg, ${c2} 0%, ${c1} 48%, ${c3} 72%, ${tint(c2, 150)} 100%)`,
                }}
              >
                {coverField && (
                  <div className="absolute right-4 top-4 flex flex-wrap justify-end gap-2">
                    <PickButton field={coverField} onPick={(f) => setFraming({ field: coverField, file: f[0], wide: true })} className={pill} label={savedCover || newCover ? "Change cover" : "Add a cover"}>
                      <ImagePlus className="h-4 w-4" aria-hidden /> {savedCover || newCover ? "Change cover" : "Add a cover"}
                    </PickButton>
                    {newCover && (
                      <button type="button" onClick={() => onFiles(coverField, [])} className={pill}>
                        <RotateCcw className="h-4 w-4" aria-hidden /> {"Undo"}
                      </button>
                    )}
                  </div>
                )}
                {!savedCover && !newCover && (
                  <p className="absolute bottom-10 left-1/2 w-[90%] -translate-x-1/2 text-center text-[13px] font-semibold text-[#19191b]/70">
                    {cover ? "Showing one of your photos. Add a wide cover, e.g. you on stage." : "Your role’s colours. Add a wide cover, e.g. you on stage."}
                  </p>
                )}
              </div>

              <div className="relative mx-8 -mt-24 max-[680px]:mx-4 max-[680px]:-mt-[72px]">
                <div className="relative w-fit">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt="" className="block h-[120px] w-[120px] rounded-full border-4 border-white object-cover max-[680px]:h-[88px] max-[680px]:w-[88px]" />
                  ) : (
                    <span className="flex h-[120px] w-[120px] items-center justify-center rounded-full border-4 border-white text-[36px] font-bold max-[680px]:h-[88px] max-[680px]:w-[88px]" style={{ background: tint(c1, 90), color: theme.deep }}>
                      {initialsOf(owner.name)}
                    </span>
                  )}
                  {photoField && (
                    <PickButton field={photoField} onPick={(f) => setFraming({ field: photoField, file: f[0], wide: false })} className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#19191b] text-white shadow-md transition-opacity hover:opacity-80" label="Change your photo">
                      <Camera className="h-4 w-4" aria-hidden />
                    </PickButton>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-[13px]">
                  {newPhoto && photoField && (
                    <button type="button" onClick={() => onFiles(photoField, [])} className="flex items-center gap-1 rounded-full bg-[#f4f4f6] px-3 py-1 font-semibold">
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden /> {"Undo photo"}
                    </button>
                  )}
                  {!newPhoto && !savedPhoto && accountPhoto && (
                    p.accountPhoto ? (
                      <span className="flex items-center gap-1 rounded-full bg-[#eaf8ef] px-3 py-1 font-semibold text-[#17683a]">
                        <Check className="h-3.5 w-3.5" aria-hidden /> {"Using your account photo"}
                      </span>
                    ) : (
                      <button type="button" onClick={() => p.onAccountPhoto(true)} className="rounded-full bg-[#f4f4f6] px-3 py-1 font-semibold hover:bg-[#ebebef]">
                        {"Use my account photo"}
                      </button>
                    )
                  )}
                </div>
                {(errors.profilePhoto || errors.coverPhoto) && <p className="mt-2 text-[13px] text-red-600">{errors.profilePhoto ?? errors.coverPhoto}</p>}

                <div className="flex items-end justify-between gap-4 max-[680px]:flex-col max-[680px]:items-start">
                  <div className="min-w-0">
                    <h1 className="notranslate mt-2 flex items-center gap-2 text-[36px] font-bold leading-tight tracking-[-1.6px] max-[680px]:text-[29px]" translate="no">
                      {owner.name}
                      <BadgeCheck className="h-[26px] w-[26px] shrink-0" fill="#3487fa" color="white" strokeWidth={1.8} aria-hidden />
                    </h1>
                    <p className="text-[17px]">{tagline}</p>
                    <p className="mt-1 text-[12px] text-[#8a8b94]">{"Your name comes from My details; the line under it is your speciality (in About)."}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 max-[680px]:items-start">
                    <div className="flex flex-wrap items-center gap-2">
                      {links.map((l) => {
                        const Mark = LINK_MARK[l.key as LinkKey];
                        return (
                          <span key={l.key} title={l.label} className={cn(circle, "border border-[#e6e6ea]")} style={{ color: l.key === "youtube" ? "#ff0000" : "#19191b" }}>
                            {l.key === "youtube" || l.key === "instagram" ? <BrandMark name={l.key} className="h-[21px] w-[21px]" /> : Mark ? <Mark className="h-[21px] w-[21px]" strokeWidth={1.8} /> : <Globe className="h-[21px] w-[21px]" strokeWidth={1.8} />}
                          </span>
                        );
                      })}
                      <button type="button" onClick={() => setLinksOpen((o) => !o)} aria-expanded={linksOpen} className="flex h-10 items-center gap-1.5 rounded-full border border-dashed border-[#c9c9d1] px-4 text-[13px] font-semibold hover:bg-[#f7f7f9]">
                        {linksOpen ? <X className="h-4 w-4" aria-hidden /> : <PenLine className="h-4 w-4" aria-hidden />} {links.length ? "Edit links" : "Add your links"}
                      </button>
                    </div>
                  </div>
                </div>

                {linksOpen && (
                  <div className="mt-4 rounded-2xl bg-[#f7f7f9] p-4">
                    <p className="mb-3 text-[13px] text-[#73747d]">{"The round buttons beside your name. Type only your name on each; the rest of the address is filled in."}</p>
                    <SocialLinksEditor rows={p.linkRows} onChange={p.onLinkRows} errors={p.linkErrors} />
                  </div>
                )}

                {placeFields.length > 0 && (
                  <div className="mt-4 max-w-[560px]">
                    <p className="mb-2 flex items-center gap-1 text-[14px] text-[#73747d]">
                      <MapPin className="h-4 w-4" aria-hidden /> {item.location || "Where you live"}
                    </p>
                    <FieldGrid fields={placeFields} values={values} files={files} uploaded={uploaded} errors={errors} onChange={onChange} onFiles={onFiles} />
                  </div>
                )}

                <div id="page-beside" className="mt-6 flex scroll-mt-40 items-end justify-between gap-6 border-t border-[#eee] py-6 max-[680px]:flex-col max-[680px]:items-stretch">
                  <div className="min-w-0 flex-1">
                    <FieldGrid fields={besideFields} values={values} files={files} uploaded={uploaded} errors={errors} onChange={onChange} onFiles={onFiles} />
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5 max-[680px]:items-stretch">
                    <button type="button" onClick={() => setBookOpen(true)} aria-haspopup="dialog" title="Set up your Book button and form" className="flex items-center justify-center gap-2 rounded-full bg-[#19191b] px-8 py-4 text-[16px] font-semibold text-white transition-opacity hover:opacity-85">
                      <CalendarDays className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden /> {bookLabel}
                      <PenLine className="h-4 w-4 opacity-70" aria-hidden />
                    </button>
                    <button type="button" onClick={() => setBookOpen(true)} className="flex items-center justify-center gap-1 text-[13px] font-semibold text-[#4b4c55] hover:text-[#19191b]">
                      <PenLine className="h-3.5 w-3.5" aria-hidden />
                      {p.bookingForm.length ? `Edit your Book form · ${p.bookingForm.length} question${p.bookingForm.length === 1 ? "" : "s"} of your own` : "Set up your Book form"}
                    </button>
                  </div>
                </div>

              </div>
            </section>

            <Section id="page-about" title="About" hint="Your story, and the facts shown under it.">
              <FieldGrid fields={aboutFields} values={values} files={files} uploaded={uploaded} errors={errors} onChange={onChange} onFiles={onFiles} />
            </Section>

            <div className="grid grid-cols-[1.12fr_1fr] gap-6 max-[880px]:grid-cols-1">
              <Section id="page-events" title="Events" hint="Each is listed under Upcoming or Past on your page, by its date.">
                <ShowsEditor rows={p.showRows} onChange={p.onShowRows} />
              </Section>
              <Section id="page-songs" title={p.works.title} hint="A title and a link for each, e.g. on YouTube.">
                <WorksEditor rows={p.workRows} onChange={p.onWorkRows} add={p.works.add} placeholder={p.works.placeholder} />
              </Section>
            </div>

            {cardField && (
              <Section id="page-card" title="Your card on the Artists page" hint={`The photos people swipe through on your card, before they open your page. Up to ${maxCard}; the first shows first. With none, your photo and gallery are used.`}>
                <div className="grid grid-cols-6 gap-3 max-[880px]:grid-cols-3 max-[520px]:grid-cols-2">
                  {keptCard.map((u, i) => (
                    <Tile key={u} url={absolute(u)!} video={false} audio={false} first={i === 0} onRemove={() => p.onKept("cardPhotos", keptCard.filter((k) => k !== u))} />
                  ))}
                  {newCard.map((u, i) => (
                    <Tile key={u} url={u} video={false} audio={false} fresh first={keptCard.length === 0 && i === 0} onRemove={() => onFiles(cardField, newCardFiles.filter((_, j) => j !== i))} />
                  ))}
                  {cardCount < maxCard && (
                    <button type="button" onClick={() => cardInput.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-[15px] border-2 border-dashed border-[#d3d3da] text-[13px] font-semibold text-[#4b4c55] transition-colors hover:border-[#19191b] hover:text-[#19191b]">
                      <ImagePlus className="h-6 w-6" aria-hidden /> {"Add photos"}
                    </button>
                  )}
                </div>
                <input
                  ref={cardInput}
                  type="file"
                  hidden
                  multiple
                  accept={cardField.accept?.join(",")}
                  onChange={(e) => {
                    const picked = Array.from(e.target.files ?? []).slice(0, Math.max(0, maxCard - cardCount));
                    e.target.value = "";
                    if (picked.length) onFiles(cardField, [...newCardFiles, ...picked]);
                  }}
                />
                {errors.cardPhotos && <p className="mt-2 text-[13px] text-red-600">{errors.cardPhotos}</p>}
              </Section>
            )}

            {workField && (
              <Section id="page-media" title="Videos & live gallery" hint={`Photos go in Live gallery and videos in Videos on your page. Up to ${maxWork} files, ${MAX_FILE_MB}MB each.`}>
                <div className="grid grid-cols-5 gap-3 max-[880px]:grid-cols-3 max-[520px]:grid-cols-2">
                  {keptWork.map((u) => (
                    <Tile key={u} url={absolute(u)!} video={isVideoUrl(u)} audio={isAudioUrl(u)} onRemove={() => p.onKept("workFiles", keptWork.filter((k) => k !== u))} />
                  ))}
                  {newWork.map((u, i) => (
                    <Tile key={u} url={u} video={isVideoFile(newWorkFiles[i])} audio={isAudioFile(newWorkFiles[i])} fresh onRemove={() => onFiles(workField, newWorkFiles.filter((_, j) => j !== i))} />
                  ))}
                  {workCount < maxWork && (
                    <button type="button" onClick={() => workInput.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-[15px] border-2 border-dashed border-[#d3d3da] text-[13px] font-semibold text-[#4b4c55] transition-colors hover:border-[#19191b] hover:text-[#19191b]">
                      <ImagePlus className="h-6 w-6" aria-hidden /> {"Add photo or video"}
                    </button>
                  )}
                </div>
                <input
                  ref={workInput}
                  type="file"
                  hidden
                  multiple
                  accept={workField.accept?.join(",")}
                  onChange={(e) => {
                    const picked = Array.from(e.target.files ?? []).slice(0, Math.max(0, maxWork - workCount));
                    e.target.value = "";
                    if (picked.length) onFiles(workField, [...newWorkFiles, ...picked]);
                  }}
                />
                {errors.workFiles && <p className="mt-2 text-[13px] text-red-600">{errors.workFiles}</p>}
              </Section>
            )}

          </>
        )}
      </div>

      <Dialog open={bookOpen} onClose={() => setBookOpen(false)} wide="xl">
        <div className="max-h-[88vh] overflow-y-auto px-6 pb-6 pt-7 max-[680px]:px-3">
          <h2 className={heading}>{"Your Book button and form"}</h2>
          <p className="mt-1 text-[14px] text-[#73747d]">{"What visitors see when they press Book. Their request comes to your profile under Bookings, with a notification, and the team sees it too."}</p>
          <div className="mt-5 grid grid-cols-[1.05fr_1fr] gap-6 max-[820px]:grid-cols-1">
            <div className="flex flex-col gap-5">
              <label className="block">
                <span className="text-[13px] font-semibold text-[#73747d]">{"Words on your button"}</span>
                <input
                  value={p.bookingLabel}
                  onChange={(e) => p.onBookingLabel(e.target.value.slice(0, BOOKING_LABEL_MAX))}
                  maxLength={BOOKING_LABEL_MAX}
                  placeholder={bookLabelOf({ name: owner.name, bookingLabel: "" })}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#e3e3e8] bg-white px-3.5 text-[14px] outline-none focus:border-[#19191b]"
                />
                <span className="mt-1 block text-[12px] text-[#8a8b94]">{`Left empty, it says “${bookLabelOf({ name: owner.name, bookingLabel: "" })}”. ${p.bookingLabel.length}/${BOOKING_LABEL_MAX}`}</span>
              </label>
              <BookingFormEditor questions={p.bookingForm} onChange={p.onBookingForm} role={look.name} category={p.kind} kinds={kindsOf(item)} events={Array.isArray(values.availableEvents) ? values.availableEvents : []} />
            </div>
            <div className="rounded-[22px] bg-[#efeff2] p-4">
              <p className="mb-3 flex items-center gap-1.5 text-[13px] font-semibold text-[#73747d]">
                <Eye className="h-4 w-4" aria-hidden /> {"What visitors see"}
              </p>
              <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#19191b] px-6 py-3 text-[15px] font-semibold text-white">
                <CalendarDays className="h-[17px] w-[17px]" strokeWidth={1.8} aria-hidden /> {bookLabel}
              </span>
              <div className="pointer-events-none select-none rounded-[20px] bg-white px-5 py-5 text-[15px]" aria-hidden>
                <BookingForm title={bookLabel} first={first} questions={p.bookingForm} />
              </div>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#eee] pt-4">
            <p className="mr-auto text-[13px] text-[#73747d]">{"Changes here are kept with your page: press Save changes at the top to put them live."}</p>
            <button type="button" onClick={() => setBookOpen(false)} className="flex items-center gap-2 rounded-full bg-[#19191b] px-6 py-2.5 text-[14px] font-semibold text-white hover:opacity-85">
              <Check className="h-4 w-4" aria-hidden /> {"Done"}
            </button>
          </div>
        </div>
      </Dialog>

      {framing && (
        <PhotoCropDialog
          file={framing.file}
          aspect={framing.wide ? 4 : undefined}
          title={framing.wide ? "Adjust your cover" : "Adjust your photo"}
          onCancel={() => setFraming(null)}
          onDone={(cropped) => {
            onFiles(framing.field, [cropped]);
            if (!framing.wide) p.onAccountPhoto(false);
            setFraming(null);
          }}
        />
      )}
    </div>
  );
}

function Tile({ url, video, audio, fresh, first, onRemove }: { url: string; video: boolean; audio: boolean; fresh?: boolean; first?: boolean; onRemove: () => void }) {
  return (
    <div className="group relative aspect-square overflow-hidden rounded-[15px] bg-[#f5f5f7]">
      {video ? (
        <>
          <video src={url} muted preload="metadata" className="h-full w-full object-cover" />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white">
              <Play className="h-4 w-4" fill="white" aria-hidden />
            </span>
          </span>
        </>
      ) : audio ? (
        <span className="flex h-full w-full items-center justify-center p-3 text-center text-[12px] font-semibold text-[#4b4c55]">{"Audio file"}</span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-full w-full object-cover" />
      )}
      {(fresh || first) && <span className="absolute left-2 top-2 rounded-full bg-[#19191b] px-2 py-0.5 text-[11px] font-semibold text-white">{first ? "First" : "New"}</span>}
      <button type="button" onClick={onRemove} aria-label="Take this off" title="Take this off" className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#19191b] shadow transition-opacity hover:opacity-80">
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
