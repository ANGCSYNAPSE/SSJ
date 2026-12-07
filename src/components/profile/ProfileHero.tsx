"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { ArrowLeftRight, BadgeCheck, Calendar, Camera, HandHeart, Loader2, MapPin, Pencil, QrCode, ShieldCheck } from "lucide-react";
import { SocialIcons } from "@/components/profile/socialLinks";
import type { Dashboard } from "@/lib/api";
import { useHindi, useHindiWords } from "@/lib/hindi";
import { cn } from "@/lib/utils";

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/** The name on one line, however long: the letters get smaller until it fits the space it has. */
function FitName({ text }: { text: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const largest = window.innerWidth >= 640 ? 46 : 32;
      let size = largest;
      el.style.fontSize = `${size}px`;
      while (el.scrollWidth > el.clientWidth && size > 16) {
        size -= 1;
        el.style.fontSize = `${size}px`;
      }
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el.parentElement ?? el);
    return () => watch.disconnect();
  }, [text]);
  return (
    <h1 ref={ref} className="notranslate mt-1 w-full overflow-hidden whitespace-nowrap font-serif font-bold leading-[1.15]" translate="no" title={text}>
      {text}
    </h1>
  );
}

/**
 * The top of the profile: a calm card with the temple at dusk softly behind it. The photo sits on one side with the person's
 * links under it, and the name (always on one line), city, badges and a line about them on the other. The person chooses
 * which side the photo is on (`layout`); on a phone everything is stacked in the middle. Round buttons in the corner open the
 * digital card, the editor, and swap the sides.
 */
export default function ProfileHero({
  data,
  kinds,
  onEdit,
  onCard,
  onPhoto,
  uploading,
  photoError,
  layout = "left",
  onLayout,
}: {
  data: Dashboard;
  kinds: string[];
  onEdit: () => void;
  onCard: () => void;
  onPhoto: (file: File) => void;
  uploading: boolean;
  photoError: string | null;
  layout?: "left" | "right";
  onLayout?: (next: "left" | "right") => void;
}) {
  const { account } = data;
  const input = useRef<HTMLInputElement>(null);
  const say = useHindiWords([account.fullName, account.location], useHindi());
  const joined = new Date(account.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const right = layout === "right";

  const round = "flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-white/20 active:scale-95";

  return (
    <section className="relative isolate overflow-hidden rounded-[28px] border border-[#e0b94f]/30 px-5 pb-7 pt-14 text-white shadow-[0_20px_50px_rgba(58,15,15,0.22)] sm:px-9 sm:pt-9 lg:py-9">
      {/* the temple at dusk, quiet behind a warm wash so the words stay clear */}
      <Image src="/images/baba-shyam/abode/evening.png" alt="" fill priority sizes="(min-width: 1024px) 860px, 100vw" className="-z-20 object-cover object-[50%_30%] opacity-60" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-br from-[#2a0c0c]/95 via-[#4a1616]/88 to-[#2a0c0c]/95" />
      <span aria-hidden className="absolute inset-x-10 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-[#ffd66b]/60 to-transparent" />

      {/* the round buttons in the corner (on the side away from the photo) */}
      <div className={cn("absolute top-4 z-10 flex gap-2 sm:top-5", right ? "left-4 sm:left-5" : "right-4 sm:right-5")}>
        {onLayout && (
          <button type="button" onClick={() => onLayout(right ? "left" : "right")} aria-label={right ? "Put my photo on the left" : "Put my photo on the right"} title={right ? "Photo on the left" : "Photo on the right"} className={round}>
            <ArrowLeftRight className="h-[18px] w-[18px]" aria-hidden />
          </button>
        )}
        <button type="button" onClick={onCard} aria-label="My digital card" title="My digital card" className={round}>
          <QrCode className="h-[18px] w-[18px]" aria-hidden />
        </button>
        <button type="button" onClick={onEdit} aria-label="Edit profile" title="Edit profile" className={round}>
          <Pencil className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </div>

      <div className={cn("relative flex flex-col items-center gap-6 text-center sm:gap-8 lg:items-center", right ? "lg:flex-row-reverse lg:text-right" : "lg:flex-row lg:text-left")}>
        {/* the photo, and the person's links under it */}
        <div className="flex shrink-0 flex-col items-center gap-5">
          <div className="relative h-[150px] w-[150px] sm:h-[180px] sm:w-[180px]">
            <div className="h-full w-full rounded-full bg-gradient-to-br from-[#ffe08a] via-[#e0b94f] to-[#b8860b] p-[4px] shadow-[0_16px_36px_rgba(0,0,0,0.45)]">
              {account.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={account.avatarUrl} alt={account.fullName} className="h-full w-full rounded-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-full bg-[#fdf0d5] font-serif text-5xl font-bold text-[#7a1f1f]">{initialsOf(account.fullName)}</div>
              )}
            </div>
            {uploading && (
              <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55">
                <Loader2 className="h-8 w-8 animate-spin" aria-hidden />
              </div>
            )}
            <button type="button" onClick={() => input.current?.click()} disabled={uploading} aria-label="Change profile photo" title="Change photo" className="absolute bottom-1 right-1 flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-[#3a0f0f] bg-[#f47700] text-white shadow-lg transition-transform hover:scale-110 active:scale-95 disabled:opacity-60">
              <Camera className="h-[18px] w-[18px]" aria-hidden />
            </button>
            <input
              ref={input}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) onPhoto(file);
              }}
            />
          </div>
          <SocialIcons links={account.socialLinks} plain size={30} className="justify-center gap-4" />
        </div>

        <div className={cn("flex w-full min-w-0 flex-1 flex-col items-center", right ? "lg:items-end" : "lg:items-start")}>
          <p className="text-sm font-semibold tracking-wide text-[#ffd66b]">{"|| Jai Shri Shyam ||"}</p>
          <FitName text={say(account.fullName)} />
          <p className={cn("mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-white/80", right ? "lg:justify-end" : "lg:justify-start")}>
            {account.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#ffd66b]" aria-hidden />
                <span className="notranslate" translate="no">{say(account.location)}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[#ffd66b]" aria-hidden />
              {"Since "}
              {joined}
            </span>
          </p>

          <div className={cn("mt-4 flex flex-wrap items-center justify-center gap-2 text-xs font-bold", right ? "lg:justify-end" : "lg:justify-start")}>
            {account.isMember && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd66b] px-3.5 py-1.5 text-[#4a1414]">
                <BadgeCheck className="h-4 w-4" aria-hidden /> Member
              </span>
            )}
            {account.isVerified && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-600/90 px-3.5 py-1.5 text-white">
                <ShieldCheck className="h-4 w-4" aria-hidden /> Verified
              </span>
            )}
            {data.volunteer && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffd66b]/60 bg-white/10 px-3.5 py-1.5 text-[#ffe9b0]">
                <HandHeart className="h-4 w-4" aria-hidden /> Volunteer
              </span>
            )}
            {kinds.map((k) => (
              <span key={k} className="rounded-full border border-white/30 bg-white/10 px-3.5 py-1.5 text-white">
                {k}
              </span>
            ))}
          </div>

          {account.bio ? (
            <p className="mt-4 max-w-[560px] font-serif text-lg italic leading-relaxed text-white/90">&ldquo;{account.bio}&rdquo;</p>
          ) : (
            <button type="button" onClick={onEdit} className="mt-4 text-sm font-semibold text-[#ffd66b] underline-offset-4 hover:underline">
              {"+ Write a line about yourself"}
            </button>
          )}
          {photoError && <p className="mt-3 rounded-lg bg-red-500/25 px-3 py-2 text-sm text-white">{photoError}</p>}
        </div>
      </div>
    </section>
  );
}
