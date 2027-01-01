"use client";

import { siteImage } from "@/lib/siteImage";
import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import FitLine from "@/components/profile/FitLine";
import { Calendar, Camera, Crown, HandHeart, Loader2, MapPin, PanelLeft, PanelRight, Pencil, QrCode, ShieldCheck } from "lucide-react";
import { Mandala } from "@/components/seva/DharmaIcons";
import { filledLinks, handleOf } from "@/components/profile/socialLinks";
import type { Dashboard } from "@/lib/api";
import { displayPersonName, useHindi, useHindiWords } from "@/lib/hindi";
import { cn } from "@/lib/utils";
import { metalOf, useMyRank } from "@/lib/ranks";
import { RankChip, RankRibbon, rankRing } from "@/components/ranks/RankMedal";

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/** The name on one line, when there is room, with a wrap for unusually long names. */
function FitName({ text, hindi, align = "left" }: { text: string; hindi: boolean; align?: "left" | "right" }) {
  return (
    <h1 className={cn("notranslate mt-1 w-full min-w-0 text-center font-serif text-[26px] font-bold leading-[1.3] sm:text-[38px] xl:text-[46px]", align === "right" ? "lg:text-right" : "lg:text-left")} translate="no" lang={hindi ? "hi" : undefined}>
      <FitLine text={text} min={16} wrap />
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
  role,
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
  /** their approved role from the Role Manager: its icon, colours and the kinds they chose */
  role?: { name: string; nameHi: string | null; Icon: React.ComponentType<{ className?: string }>; accent: string; on: string; kinds: string[] } | null;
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
  const say = useHindiWords([account.location], hindi);
  const joined = new Date(account.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const right = layout === "right";
  // my referral rank: the photo's ring turns its metal, and its medal hangs on a ribbon from the card's top edge
  const rank = useMyRank()?.rank ?? null;
  const ring = rankRing(rank);
  // the banner takes on the rank's colours: its own dark background and its light lines and words (gold with no rank)
  const metal = metalOf(rank?.tier);
  const theme = { "--acc": metal?.glow ?? "255 214 107" } as CSSProperties;

  const round = "flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-white/20 active:scale-95";
  const links = filledLinks(account.socialLinks);
  // more than four links go in two columns beside the name, so the card keeps the height four rows give it
  const many = links.length > 4;

  /** The switch that puts the photo on the left or the right. */
  const toggle = onLayout && (
    <div role="radiogroup" aria-label="Photo side" className="hidden items-center rounded-full lg:flex border border-white/25 bg-black/25 p-1 text-[11px] font-bold backdrop-blur">
      {(["left", "right"] as const).map((side) => (
        <button key={side} type="button" role="radio" aria-checked={layout === side} onClick={() => onLayout(side)} className={cn("flex items-center gap-1 rounded-full px-3 py-1.5 transition-colors", layout === side ? "bg-[color:rgb(var(--acc))] text-pf-4a1414 shadow" : "text-white/80 hover:text-white")}>
          {side === "left" ? <PanelLeft className="h-3.5 w-3.5" aria-hidden /> : <PanelRight className="h-3.5 w-3.5" aria-hidden />}
          {side === "left" ? "Photo left" : "Photo right"}
        </button>
      ))}
    </div>
  );

  return (
    <section style={theme} className="relative isolate overflow-hidden rounded-[28px] border border-[color:rgb(var(--acc)/0.4)] px-4 pb-5 pt-14 sm:pb-7 sm:pt-16 text-white shadow-[0_22px_54px_rgb(var(--pf-3a0f0f,58_15_15)/0.25)] sm:px-9 lg:py-9">
      {/* the background: the temple at dusk, a warm wash, a mandala behind the photo, a fine gold pattern and a double gold frame */}
      <Image src={siteImage("/images/baba-shyam/abode/evening.png")} alt="" fill priority sizes="(min-width: 1024px) 860px, 100vw" className="-z-30 object-cover object-[50%_30%] opacity-45" />
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-gradient-to-br from-pf-2a0b0b/95 via-pf-5a1a14/90 to-pf-2a0b0b/95"
      />
      <div aria-hidden className="absolute inset-0 -z-20 opacity-[0.12] [background-image:radial-gradient(circle_at_1px_1px,rgb(var(--acc))_1px,transparent_0)] [background-size:22px_22px]" />
      <Mandala className={cn("pointer-events-none absolute top-1/2 -z-10 hidden h-[420px] w-[420px] -translate-y-1/2 text-[color:rgb(var(--acc)/0.14)] lg:block", right ? "-left-28" : "-right-28")} />
      <span aria-hidden className="pointer-events-none absolute inset-2.5 -z-10 rounded-[22px] border border-[color:rgb(var(--acc)/0.25)]" />
      <span aria-hidden className="pointer-events-none absolute inset-4 -z-10 rounded-[18px] border border-dashed border-[color:rgb(var(--acc)/0.15)]" />
      <span aria-hidden className="absolute inset-x-16 top-0 h-[2px] bg-gradient-to-r from-transparent via-[color:rgb(var(--acc))] to-transparent" />
      <span aria-hidden className="absolute inset-x-16 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-[color:rgb(var(--acc)/0.7)] to-transparent" />

      {/* in the top left corner, clear of the photo below it, whichever side the photo is on */}
      {rank && (
        <div title={`Rank: ${rank.name}`} className="absolute left-4 top-0 z-10 w-12 sm:w-14">
          <RankRibbon rank={rank} className="h-auto w-full" />
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-4 top-4 z-10 flex items-center justify-end sm:inset-x-6 sm:top-5">
        <div className="pointer-events-auto absolute left-1/2 -translate-x-1/2">{toggle}</div>
        <div className="pointer-events-auto flex shrink-0 gap-2">
          <button type="button" onClick={onCard} aria-label="My digital card" title="My digital card" className={round}>
            <QrCode className="h-[18px] w-[18px]" aria-hidden />
          </button>
          <button type="button" onClick={onEdit} aria-label="Edit profile" title="Edit profile" className={round}>
            <Pencil className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </div>
      </div>

      <div className={cn("relative flex flex-col items-center gap-4 text-center sm:gap-8 lg:items-center lg:pt-6", "lg:flex-row lg:text-left")}>
        {/* Photo right: the name and the links stay as they are, only the photo moves to the far right */}
        {/* the photo */}
        <div className={cn("relative h-28 w-28 shrink-0 sm:h-[180px] sm:w-[180px]", right && "lg:order-3")}>
          <div className="h-full w-full rounded-full bg-gradient-to-br from-pf-ffe08a via-pf-e0b94f to-pf-b8860b p-[4px] shadow-[0_16px_36px_rgba(0,0,0,0.45)]" style={ring ? { background: ring, padding: 6 } : undefined}>
            {account.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={account.avatarUrl} alt={account.fullName} className="h-full w-full rounded-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full bg-pf-fdf0d5 font-serif text-4xl font-bold text-pf-7a1f1f sm:text-5xl">{initialsOf(account.fullName)}</div>
            )}
          </div>
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55">
              <Loader2 className="h-8 w-8 animate-spin" aria-hidden />
            </div>
          )}
          <button type="button" onClick={() => input.current?.click()} disabled={uploading} aria-label="Change profile photo" title="Change photo" className={cn("absolute bottom-0 flex h-9 w-9 sm:bottom-1 sm:h-10 sm:w-10 items-center justify-center rounded-full border-[3px] border-pf-3a0f0f bg-pf-f47700 text-white shadow-lg transition-transform hover:scale-110 active:scale-95 disabled:opacity-60", right ? "right-1 lg:left-1 lg:right-auto" : "right-1")}>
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
          {/* with the photo on the right, the text starts at the card's left edge, where the rank medal hangs: step past it */}
          <p className={cn("text-sm font-semibold tracking-wide text-[color:rgb(var(--acc))]", right && rank && "lg:pl-16")}>{"|| Jai Shri Shyam ||"}</p>
          <FitName text={displayPersonName(account.fullName, hindi)} hindi={hindi} />
          {/* their line, right under the name and lined up with it */}
          {account.bio ? (
            <p className="mt-1.5 w-full max-w-[560px] text-center font-serif text-sm italic leading-relaxed text-white/90 sm:text-lg lg:text-left">
              <FitLine text={`“${account.bio}”`} min={9} />
            </p>
          ) : (
            <button type="button" onClick={onEdit} className="mt-1.5 text-sm font-semibold text-[color:rgb(var(--acc))] underline-offset-4 hover:underline">
              {"+ Write a line about yourself"}
            </button>
          )}

          {/* a soft line between who they are and where they are */}
          <span aria-hidden className="mt-3 h-px w-28 rounded-full bg-gradient-to-r from-transparent via-white/35 to-transparent lg:from-white/35 lg:via-white/15" />
          <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-white/80 lg:justify-start">
            {account.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[color:rgb(var(--acc))]" aria-hidden />
                <span className="notranslate" translate="no">{say(account.location)}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[color:rgb(var(--acc))]" aria-hidden />
              {"Since "}
              {joined}
            </span>
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs font-bold lg:justify-start">
            {(data.posts ?? []).map((p) => (
              <span
                key={`${p.designation}-${p.place}`}
                title={`${p.designation}, ${p.place} (${p.placeType})`}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pf-ffd66b to-pf-f0a030 px-3.5 py-1.5 text-[13px] text-pf-4a1414 shadow-[0_4px_12px_rgb(var(--pf-f0a030,240_160_48)/0.35)]"
              >
                <Crown className="h-4 w-4" aria-hidden />
                {p.designation}
                <span className="notranslate font-semibold text-pf-6b2a12" translate="no">{`· ${p.place}`}</span>
              </span>
            ))}
            {rank && <RankChip rank={rank} hindi={hindi} className="py-1 text-[13px]" />}
            {account.isVerified && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-600/90 px-3.5 py-1.5 text-white">
                <ShieldCheck className="h-4 w-4" aria-hidden /> Verified
              </span>
            )}
            {data.volunteer && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:rgb(var(--acc)/0.6)] bg-white/10 px-3.5 py-1.5 text-[color:rgb(var(--acc))]">
                <HandHeart className="h-4 w-4" aria-hidden /> Volunteer
              </span>
            )}
            {role && (
              <span className="gs-pop inline-flex items-center gap-1.5 rounded-full py-1 pl-1 pr-3.5 font-bold shadow-lg" style={{ background: role.accent, color: role.on }}>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/15">
                  <role.Icon className="h-4 w-4" />
                </span>
                {role.name}
                {role.nameHi && <span className="notranslate font-semibold opacity-75" translate="no">{`· ${role.nameHi}`}</span>}
              </span>
            )}
            {role?.kinds.map((k) => (
              <span key={`kind-${k}`} className="rounded-full border px-3 py-1.5 text-white backdrop-blur" style={{ borderColor: `${role.accent}99`, background: `${role.accent}26` }}>
                {k}
              </span>
            ))}
            {kinds.filter((k) => k !== role?.name).map((k) => (
              <span key={k} className="rounded-full border border-white/30 bg-white/10 px-3.5 py-1.5 text-white">
                {k}
              </span>
            ))}
          </div>

          {photoError && <p className="mt-3 rounded-lg bg-red-500/25 px-3 py-2 text-sm text-white">{photoError}</p>}
        </div>

        {/* the links, after the name (and before the photo when it is on the right): a quiet list set off by a thin gold line */}
        <div className={cn("flex w-full shrink-0 flex-col items-center border-t border-[color:rgb(var(--acc)/0.25)] pt-5 lg:self-center", many ? "lg:w-[380px]" : "lg:w-[270px]", " lg:border-t-0 lg:py-2", "lg:items-start lg:border-l lg:pl-6", right && "lg:order-2 lg:mr-2")}>
          {/* wide letter spacing suits capitals; it pulls Hindi letters and their matras apart, so Hindi keeps its own spacing */}
          <p
            className={cn(
              "mb-3 font-bold uppercase text-[color:rgb(var(--acc)/0.85)]",
              hindi ? "text-xs tracking-normal" : "text-[10.5px] tracking-[0.24em]",
            )}
          >
            {"Find me on"}
          </p>
          {links.length === 0 ? (
            <button type="button" onClick={onEdit} className="text-sm font-semibold text-[color:rgb(var(--acc))] underline-offset-4 hover:underline">
              {"+ Add my links"}
            </button>
          ) : (
            <ul className={cn("flex w-full max-w-[420px] flex-wrap justify-center gap-2 sm:grid sm:grid-cols-2 sm:gap-x-3 sm:gap-y-1.5 lg:max-w-none", many ? "lg:grid-cols-2 lg:gap-x-2" : "lg:grid-cols-1")}>
              {links.map((p) => (
                <li key={p.key}>
                  <a href={p.href} target="_blank" rel="noopener noreferrer nofollow" title={`${p.label}: ${handleOf(p, p.href) || p.href}`} aria-label={p.label} className="group flex min-w-0 items-center gap-3 rounded-2xl p-1 transition-colors hover:bg-white/[0.07] sm:px-2 sm:py-1.5">
                    <span className={cn("flex shrink-0 items-center justify-center rounded-full text-white shadow-[0_2px_6px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.25)] ring-1 ring-white/25 transition-transform group-hover:scale-110", many ? "h-8 w-8" : "h-9 w-9")} style={{ background: p.colour }}>
                      <p.icon size={many ? 14 : 15} />
                    </span>
                    {/* the whole name or address, wrapping onto a second line when it is long (room below keeps the tails of g, p and y) */}
                    <span className="hidden min-w-0 flex-1 sm:block">
                      <span className={cn("block truncate font-semibold uppercase leading-4 text-white/55", hindi ? "text-[11px]" : "text-[10px] tracking-wider")}>{p.label}</span>
                      <span className={cn("notranslate line-clamp-2 block pb-0.5 font-semibold leading-[1.35] text-white [overflow-wrap:anywhere] group-hover:text-[color:rgb(var(--acc))]", many ? "text-[12.5px]" : "text-sm")} translate="no">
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
