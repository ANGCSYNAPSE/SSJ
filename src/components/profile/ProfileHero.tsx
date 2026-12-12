"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { BadgeCheck, Calendar, Camera, Crown, HandHeart, Loader2, MapPin, PanelLeft, PanelRight, Pencil, QrCode, ShieldCheck } from "lucide-react";
import { Mandala } from "@/components/seva/DharmaIcons";
import { filledLinks, handleOf } from "@/components/profile/socialLinks";
import type { Dashboard } from "@/lib/api";
import { useHindi, useHindiWords } from "@/lib/hindi";
import { cn } from "@/lib/utils";
import { useMyRank } from "@/lib/ranks";
import RankMedal, { RankChip, rankRing } from "@/components/ranks/RankMedal";

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/** The name on one line, however long: the letters get smaller until it fits the space it has. */
function FitName({ text, align = "left" }: { text: string; align?: "left" | "right" }) {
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
    <h1 ref={ref} className={cn("notranslate mt-1 w-full overflow-hidden whitespace-nowrap text-center font-serif font-bold leading-[1.15]", align === "right" ? "lg:text-right" : "lg:text-left")} translate="no" title={text}>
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
  const hindi = useHindi();
  const say = useHindiWords([account.fullName, account.location], hindi);
  const joined = new Date(account.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const right = layout === "right";
  // my referral rank: the photo's ring turns its metal and its medal is pinned on
  const rank = useMyRank()?.rank ?? null;
  const ring = rankRing(rank);

  const round = "flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-white/20 active:scale-95";
  const links = filledLinks(account.socialLinks);
  // more than four links go in two columns beside the name, so the card keeps the height four rows give it
  const many = links.length > 4;

  /** The switch that puts the photo on the left or the right. */
  const toggle = onLayout && (
    <div role="radiogroup" aria-label="Photo side" className="hidden items-center rounded-full lg:flex border border-white/25 bg-black/25 p-1 text-[11px] font-bold backdrop-blur">
      {(["left", "right"] as const).map((side) => (
        <button key={side} type="button" role="radio" aria-checked={layout === side} onClick={() => onLayout(side)} className={cn("flex items-center gap-1 rounded-full px-3 py-1.5 transition-colors", layout === side ? "bg-[#ffd66b] text-[#4a1414] shadow" : "text-white/80 hover:text-white")}>
          {side === "left" ? <PanelLeft className="h-3.5 w-3.5" aria-hidden /> : <PanelRight className="h-3.5 w-3.5" aria-hidden />}
          {side === "left" ? "Photo left" : "Photo right"}
        </button>
      ))}
    </div>
  );

  return (
    <section className="relative isolate overflow-hidden rounded-[28px] border border-[#e0b94f]/40 px-5 pb-7 pt-16 text-white shadow-[0_22px_54px_rgba(58,15,15,0.25)] sm:px-9 lg:py-9">
      {/* the background: the temple at dusk, a warm wash, a mandala behind the photo, a fine gold pattern and a double gold frame */}
      <Image src="/images/baba-shyam/abode/evening.png" alt="" fill priority sizes="(min-width: 1024px) 860px, 100vw" className="-z-30 object-cover object-[50%_30%] opacity-45" />
      <div aria-hidden className="absolute inset-0 -z-20 bg-gradient-to-br from-[#2a0b0b]/95 via-[#5a1a14]/90 to-[#2a0b0b]/95" />
      <div aria-hidden className="absolute inset-0 -z-20 opacity-[0.12] [background-image:radial-gradient(circle_at_1px_1px,#ffd66b_1px,transparent_0)] [background-size:22px_22px]" />
      <Mandala className={cn("pointer-events-none absolute top-1/2 -z-10 hidden h-[420px] w-[420px] -translate-y-1/2 text-[#ffd66b]/[0.14] lg:block", right ? "-left-28" : "-right-28")} />
      <span aria-hidden className="pointer-events-none absolute inset-2.5 -z-10 rounded-[22px] border border-[#ffd66b]/25" />
      <span aria-hidden className="pointer-events-none absolute inset-4 -z-10 rounded-[18px] border border-dashed border-[#ffd66b]/15" />
      <span aria-hidden className="absolute inset-x-16 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#ffd66b] to-transparent" />
      <span aria-hidden className="absolute inset-x-16 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-[#ffd66b]/70 to-transparent" />

      {/* the switch and the round buttons, across the top */}
      <div className={cn("absolute inset-x-4 top-4 z-10 flex items-center justify-between gap-2 sm:inset-x-6 sm:top-5", right && "flex-row-reverse")}>
        <div className="hidden lg:block" />
        {toggle ?? <span />}
        <div className="ml-auto flex gap-2 lg:ml-0">
          <button type="button" onClick={onCard} aria-label="My digital card" title="My digital card" className={round}>
            <QrCode className="h-[18px] w-[18px]" aria-hidden />
          </button>
          <button type="button" onClick={onEdit} aria-label="Edit profile" title="Edit profile" className={round}>
            <Pencil className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </div>
      </div>

      <div className={cn("relative flex flex-col items-center gap-6 text-center sm:gap-8 lg:items-center lg:pt-6", "lg:flex-row lg:text-left")}>
        {/* Photo right: the name and the links stay as they are, only the photo moves to the far right */}
        {/* the photo */}
        <div className={cn("relative h-[150px] w-[150px] shrink-0 sm:h-[180px] sm:w-[180px]", right && "lg:order-3")}>
          <div className="h-full w-full rounded-full bg-gradient-to-br from-[#ffe08a] via-[#e0b94f] to-[#b8860b] p-[4px] shadow-[0_16px_36px_rgba(0,0,0,0.45)]" style={ring ? { background: ring, padding: 6 } : undefined}>
            {account.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={account.avatarUrl} alt={account.fullName} className="h-full w-full rounded-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full bg-[#fdf0d5] font-serif text-5xl font-bold text-[#7a1f1f]">{initialsOf(account.fullName)}</div>
            )}
          </div>
          {rank && (
            <span className={cn("absolute -bottom-3", right ? "-right-3" : "-left-3")} title={`Rank: ${rank.name}`}>
              <RankMedal rank={rank} size={56} />
            </span>
          )}
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55">
              <Loader2 className="h-8 w-8 animate-spin" aria-hidden />
            </div>
          )}
          <button type="button" onClick={() => input.current?.click()} disabled={uploading} aria-label="Change profile photo" title="Change photo" className={cn("absolute bottom-1 flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-[#3a0f0f] bg-[#f47700] text-white shadow-lg transition-transform hover:scale-110 active:scale-95 disabled:opacity-60", right ? "left-1" : "right-1")}>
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

        {/* the name and the rest */}
        <div className="flex w-full min-w-0 flex-1 flex-col items-center lg:items-start">
          <p className="text-sm font-semibold tracking-wide text-[#ffd66b]">{"|| Jai Shri Shyam ||"}</p>
          <FitName text={say(account.fullName)} />
          <span aria-hidden className="mt-2 h-[3px] w-24 rounded-full bg-gradient-to-r from-[#ffd66b] to-transparent" />
          <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-white/80 lg:justify-start">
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

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs font-bold lg:justify-start">
            {(data.posts ?? []).map((p) => (
              <span
                key={`${p.designation}-${p.place}`}
                title={`${p.designation}, ${p.place} (${p.placeType})`}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ffd66b] to-[#f0a030] px-3.5 py-1.5 text-[13px] text-[#4a1414] shadow-[0_4px_12px_rgba(240,160,48,0.35)]"
              >
                <Crown className="h-4 w-4" aria-hidden />
                {p.designation}
                <span className="notranslate font-semibold text-[#6b2a12]" translate="no">{`· ${p.place}`}</span>
              </span>
            ))}
            {rank && <RankChip rank={rank} hindi={hindi} className="py-1 text-[13px]" />}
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

        {/* the links, after the name (and before the photo when it is on the right): a quiet list set off by a thin gold line */}
        <div className={cn("flex w-full shrink-0 flex-col items-center border-t border-[#ffd66b]/25 pt-5 lg:self-center", many ? "lg:w-[330px]" : "lg:w-[210px]", " lg:border-t-0 lg:py-2", "lg:items-start lg:border-l lg:pl-6", right && "lg:order-2 lg:mr-2")}>
          {/* wide letter spacing suits capitals; it pulls Hindi letters and their matras apart, so Hindi keeps its own spacing */}
          <p
            className={cn(
              "mb-3 font-bold uppercase text-[#ffd66b]/85",
              hindi ? "text-xs tracking-normal" : "text-[10.5px] tracking-[0.24em]",
            )}
          >
            {"Find me on"}
          </p>
          {links.length === 0 ? (
            <button type="button" onClick={onEdit} className="text-sm font-semibold text-[#ffd66b] underline-offset-4 hover:underline">
              {"+ Add my links"}
            </button>
          ) : (
            <ul className={cn("grid w-full max-w-[420px] grid-cols-2 gap-x-3 gap-y-1 lg:max-w-none", many ? "lg:grid-cols-2 lg:gap-x-2" : "lg:grid-cols-1")}>
              {links.map((p) => (
                <li key={p.key}>
                  <a href={p.href} target="_blank" rel="noopener noreferrer nofollow" title={`${p.label}: ${handleOf(p, p.href) || p.href}`} className="group flex min-w-0 items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-white/[0.08]">
                    <span className={cn("flex shrink-0 items-center justify-center rounded-full text-white shadow-[0_4px_12px_rgba(0,0,0,0.3)] ring-2 ring-white/15 transition-transform group-hover:scale-110", many ? "h-7 w-7" : "h-8 w-8")} style={{ background: p.colour }}>
                      <p.icon size={many ? 14 : 15} />
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className={cn("block truncate font-semibold uppercase text-white/50", hindi ? "text-[11px]" : "text-[10px] tracking-wider")}>{p.label}</span>
                      <span className={cn("notranslate block truncate font-semibold text-white/95 group-hover:text-[#ffd66b]", many ? "text-[12.5px]" : "text-[13.5px]")} translate="no">
                        {handleOf(p, p.href) || p.label}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
