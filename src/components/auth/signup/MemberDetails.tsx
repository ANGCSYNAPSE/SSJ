"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import PhotoPicker from "./PhotoPicker";
import { AuthField } from "@/components/auth/AuthShell";
import { SubmitButton } from "@/components/auth/TextField";
import { STATES } from "./categories";
import CityField, { selectClass } from "./CityField";

export interface MemberDetailsValue {
  city: string;
  state: string;
  photo: File | null;
}

/**
 * Step 2 of a plain member's sign-up, after the email is verified: their profile photo and where they live. Submitting
 * leads to the payment; the account is created when the payment succeeds.
 */
export default function MemberDetails({
  pending,
  error,
  onSubmit,
  onBack,
  pendingId,
  photoSupported = false,
  photoUrl,
  name,
  onPhoto,
}: {
  pending: boolean;
  error: string | null;
  onSubmit: (value: MemberDetailsValue) => void;
  onBack: () => void;
  pendingId: string;
  photoSupported?: boolean;
  photoUrl?: string | null;
  name?: string;
  /** The photo has been saved on the registration. */
  onPhoto: (url: string) => void;
}) {
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [saved, setSaved] = useState<string | null>(photoUrl ?? null);
  const [errors, setErrors] = useState<{ city?: string; state?: string; photo?: string }>({});

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const found: typeof errors = {};
    if (!state) found.state = "Please choose your state.";
    if (state && !city.trim()) found.city = "Please choose your city.";
    if (!saved && !photo) found.photo = "Please add your profile photo.";
    else if (!saved && photoSupported) found.photo = "Please wait for the photo to finish uploading.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    onSubmit({ city: city.trim(), state, photo: saved ? null : photo });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <button type="button" onClick={onBack} className="flex w-fit items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-maroon">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back
      </button>

      <div className="flex flex-col items-center gap-1 text-center">
        <p className="text-xs font-bold uppercase tracking-wide text-primary">Step 2 of 2 · Email verified</p>
        <h1 className="font-serif text-2xl font-bold leading-tight text-maroon">Tell us about yourself</h1>
        <p className="max-w-[320px] text-sm text-muted-foreground">One more step, then the registration fee, and your account is ready.</p>
      </div>

      <PhotoPicker
        pendingId={pendingId}
        supported={photoSupported}
        url={saved}
        file={photo}
        name={name}
        error={errors.photo}
        onUploaded={(url) => {
          setSaved(url);
          setErrors((e) => ({ ...e, photo: undefined }));
          onPhoto(url);
        }}
        onFile={(file) => {
          setPhoto(file);
          if (file) setErrors((e) => ({ ...e, photo: undefined }));
        }}
      />

      <AuthField label="State *" htmlFor="state" error={errors.state}>
        <select
          id="state"
          value={state}
          onChange={(e) => {
            // A different state has different cities, so the city is chosen again.
            setState(e.target.value);
            setCity("");
          }}
          className={selectClass}
        >
          <option value="">Select your state</option>
          {STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </AuthField>

      <AuthField label="City *" htmlFor="city" error={errors.city}>
        <CityField id="city" state={state} value={city} onChange={setCity} />
      </AuthField>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <SubmitButton pending={pending}>{"Continue to payment →"}</SubmitButton>
    </form>
  );
}
