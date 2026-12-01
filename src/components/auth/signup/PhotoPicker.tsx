"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, CheckCircle2, ImagePlus, Loader2, UserRound } from "lucide-react";
import { ApiError, authApi, type SignupStart } from "@/lib/api";
import { cn } from "@/lib/utils";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const LARGEST = 4 * 1024 * 1024;

/** True when a registration should still be asked for its photo before it is paid for and made into an account. */
export const needsPhoto = (s: Pick<SignupStart, "photoSupported" | "photoUrl"> | null | undefined) => Boolean(s?.photoSupported && !s.photoUrl);

/** What is wrong with a chosen file, or null when it can be used. */
export function photoProblem(file: File): string | null {
  if (!TYPES.includes(file.type)) return "Please choose a JPG, PNG or WebP picture.";
  if (file.size > LARGEST) return "The photo must be under 4 MB.";
  return null;
}

/**
 * The profile photo, asked for while the account is made. Where it can, it goes straight up and waits on the unfinished
 * registration (so it is not lost if the page is closed); the account takes it when it is created. Before the server can
 * keep it (`supported` false), the chosen file is handed back to be sent once the account exists.
 */
export default function PhotoPicker({
  pendingId,
  supported,
  url,
  file,
  name,
  error,
  onUploaded,
  onFile,
}: {
  pendingId: string | null | undefined;
  supported: boolean;
  /** The photo already saved on the registration. */
  url: string | null | undefined;
  /** A photo held here to be sent after the account exists. */
  file: File | null;
  name?: string;
  error?: string | null;
  onUploaded: (url: string) => void;
  onFile: (file: File | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [local, setLocal] = useState<string | null>(null);

  // A preview of the file being sent, or held for later.
  useEffect(() => {
    if (!file) return setLocal(null);
    const preview = URL.createObjectURL(file);
    setLocal(preview);
    return () => URL.revokeObjectURL(preview);
  }, [file]);

  async function choose(picked: File | undefined) {
    if (input.current) input.current.value = "";
    if (!picked) return;
    const wrong = photoProblem(picked);
    if (wrong) return setProblem(wrong);
    setProblem(null);
    if (!supported || !pendingId) return onFile(picked);

    setBusy(true);
    onFile(picked); // shown at once while it goes up
    try {
      const saved = await authApi.signupPhoto(pendingId, picked);
      if (saved.photoUrl) {
        onUploaded(saved.photoUrl);
        onFile(null);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 503) {
        // The server cannot keep it yet: it is sent once the account exists.
        return;
      }
      onFile(null);
      setProblem(err instanceof ApiError ? err.message : "The photo could not be sent. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const shown = local ?? url ?? null;
  const done = Boolean(url) && !file && !busy;
  const message = problem ?? error ?? null;
  const initials = (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <div className="flex flex-col gap-1.5">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void choose(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex items-center gap-4 rounded-2xl border-[1.5px] bg-cream-light p-3.5 transition-colors",
          message ? "border-red-300" : done ? "border-green-300" : "border-dashed border-primary/50",
        )}
      >
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          aria-label={shown ? "Change your profile photo" : "Add your profile photo"}
          className="group relative h-[84px] w-[84px] shrink-0 rounded-full bg-gradient-to-br from-[#ffe08a] via-[#e0b94f] to-[#b8860b] p-[3px] shadow-md"
        >
          <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#fff8ec]">
            {shown ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shown} alt="Your profile photo" className={cn("h-full w-full object-cover", busy && "opacity-50")} />
            ) : initials ? (
              <span className="font-serif text-2xl font-bold text-maroon">{initials}</span>
            ) : (
              <UserRound className="h-9 w-9 text-primary/70" aria-hidden />
            )}
          </span>
          <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-primary text-white shadow">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Camera className="h-3.5 w-3.5" aria-hidden />}
          </span>
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="text-[13px] font-bold text-maroon">{"Profile photo *"}</p>
          <p className="text-[11.5px] leading-snug text-muted-foreground">{"A clear photo of your face. It goes on your profile and membership card. JPG, PNG or WebP, up to 4 MB."}</p>
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            className="flex w-fit items-center gap-1.5 rounded-full border border-primary/50 bg-white px-3 py-1 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-white disabled:opacity-60"
          >
            <ImagePlus className="h-3.5 w-3.5" aria-hidden />
            <span key={busy ? "busy" : shown ? "change" : "add"}>{busy ? "Uploading…" : shown ? "Change photo" : "Choose photo"}</span>
          </button>
          {done && (
            <p className="flex items-center gap-1 text-[11px] font-semibold text-green-700">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> {"Photo saved"}
            </p>
          )}
        </div>
        <input ref={input} type="file" accept={TYPES.join(",")} className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void choose(e.target.files?.[0])} />
      </div>
      {message && (
        <p role="alert" className="text-xs text-red-600">
          {message}
        </p>
      )}
    </div>
  );
}

/**
 * A step of its own, for a registration that reached payment without a photo (one begun before the photo was asked for).
 */
export function PhotoStep({ start, name, onDone, onBack }: { start: SignupStart; name?: string; onDone: (url: string) => void; onBack: () => void }) {
  const [url, setUrl] = useState<string | null>(start.photoUrl ?? null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (url) onDone(url);
        else setError(file ? "Please wait for the photo to finish uploading." : "Please add your profile photo.");
      }}
    >
      <button type="button" onClick={onBack} className="flex w-fit items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-maroon">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> {"Back"}
      </button>
      <div className="flex flex-col items-center gap-1 text-center">
        <p className="text-xs font-bold uppercase tracking-wide text-primary">{"One more thing"}</p>
        <h1 className="font-serif text-2xl font-bold leading-tight text-maroon">{"Add your profile photo"}</h1>
        <p className="max-w-[320px] text-sm text-muted-foreground">{"Every account has a photo, for your profile and your membership card."}</p>
      </div>
      <PhotoPicker
        pendingId={start.pendingId}
        supported
        url={url}
        file={file}
        name={name}
        error={error}
        onUploaded={(next) => {
          setUrl(next);
          setError(null);
        }}
        onFile={setFile}
      />
      <button
        type="submit"
        disabled={!url}
        className="w-full rounded-[14px] bg-gradient-to-r from-primary to-primary-dark py-2 text-base font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {"Continue →"}
      </button>
    </form>
  );
}
