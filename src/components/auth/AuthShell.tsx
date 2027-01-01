"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BadgeCheck } from "lucide-react";
import { SITE } from "@/lib/constants";
import { TypographyVortexCanvas } from "@/shaders/typography-vortex/TypographyVortexCanvas";
import "@/shaders/threeui.css";

/**
 * The Back button at the top: by default it goes to the home page, but a step inside the shell (a role's registration
 * steps) can say where it should go instead, e.g. back to the role picker the person came from.
 */
const BackContext = createContext<((go: (() => void) | null) => void) | null>(null);

/** Makes the shell's top Back button run `go` while this component is shown. */
export function useShellBack(go: (() => void) | null) {
  const set = useContext(BackContext);
  useEffect(() => {
    if (!set) return;
    set(() => go);
    return () => set(null);
  }, [set, go]);
}

/**
 * Two-panel auth layout from the Figma auth screens: an image panel with the
 * devotional quote on the left, and the form card on the right over a cream
 * background with decorative line art.
 */
export default function AuthShell({
  quote,
  quoteSub,
  children,
}: {
  quote: React.ReactNode;
  quoteSub: string;
  children: React.ReactNode;
}) {
  const [back, setBack] = useState<(() => void) | null>(null);
  const backCls =
    "absolute left-4 top-4 z-20 flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-maroon shadow-sm backdrop-blur-sm transition-colors hover:bg-white lg:left-6 lg:top-6";
  return (
    <BackContext.Provider value={setBack}>
    <div className="relative flex min-h-screen items-stretch overflow-hidden bg-cream">
      {back ? (
        <button type="button" onClick={back} className={backCls}>
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {"Back"}
        </button>
      ) : (
        <Link href="/" className={backCls}>
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {"Back"}
        </Link>
      )}

      {/* Left panel — hidden on small screens where the form takes over */}
      <div className="relative hidden w-1/2 shrink-0 overflow-hidden lg:block">
        <TypographyVortexCanvas
          mode="dark"
          speed={1.0}
          ringGrowth={1.22}
          opacity={1.0}
          dissolveRadius={1.0}
          particleAmount={1.0}
          suctionDuration={920}
          className="absolute inset-0 h-full w-full"
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />

        <div className="absolute bottom-[60px] left-[60px] flex w-[600px] max-w-[calc(100%-120px)] flex-col gap-6">
          <div className="flex w-fit items-center gap-2.5 rounded-full border border-white/30 bg-white/15 px-4 py-2.5 backdrop-blur-md">
            <span className="flex h-6 w-6 items-center justify-center rounded-xl bg-primary">
              <BadgeCheck className="h-3.5 w-3.5 text-white" aria-hidden />
            </span>
            <span className="text-[13px] font-semibold text-white">
              {"Trusted by Devotees"}
            </span>
          </div>

          <h2 className="font-serif text-4xl font-bold leading-normal text-white">
            {quote}
          </h2>

          <p className="text-sm text-white/90">{quoteSub}</p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="relative flex w-full items-center justify-center overflow-hidden bg-cream-light px-4 py-4 sm:py-5 lg:w-1/2 lg:py-6">
        {/* Decorative line art. These are SVGs, so they bypass the image
            optimizer — it cannot rasterise them and yields a broken image. */}
        <Image
          src="/images/signup/atom.svg"
          alt=""
          width={200}
          height={200}
          unoptimized
          aria-hidden
          className="pointer-events-none absolute -left-[40px] -top-[40px] select-none sm:-left-[60px] sm:-top-[60px]"
        />
        <Image
          src="/images/signup/flower.svg"
          alt=""
          width={240}
          height={240}
          unoptimized
          aria-hidden
          className="pointer-events-none absolute -right-[20px] top-2 select-none sm:-right-10 sm:top-10"
        />
        <Image
          src="/images/signup/lamp.svg"
          alt=""
          width={120}
          height={120}
          unoptimized
          aria-hidden
          className="pointer-events-none absolute bottom-6 left-6 hidden select-none sm:bottom-10 sm:left-10 lg:block"
        />

        <div className="relative z-10 max-h-[calc(100vh-32px)] w-full max-w-[480px] overflow-y-auto rounded-2xl sm:rounded-[28px] bg-white/95 px-6 py-4 sm:px-8 sm:py-5 [@media(max-height:760px)]:py-3 shadow-[0_20px_60px_0_rgba(107,31,31,0.12)] backdrop-blur-sm">
          <div className="mb-1 flex items-center justify-center gap-2">
            <Image
              src="/images/brand/logo.svg"
              alt=""
              width={120}
              height={120}
              aria-hidden
              // smaller on short screens (laptops), so the forms fit without scrolling
              className="[@media(max-height:760px)]:h-16 [@media(max-height:760px)]:w-16"
            />
            {/* <span className="font-serif text-[22px] font-bold text-maroon">
              {SITE.name}
            </span> */}
          </div>
          {children}
        </div>
      </div>
    </div>
    </BackContext.Provider>
  );
}

/** Cream-filled input row with a leading icon, shared by both auth forms. */
export function AuthField({
  label,
  htmlFor,
  children,
  error,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-[13px] font-bold text-maroon">
        {label}
      </label>
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-border" />
      <span className="whitespace-nowrap text-[13px] text-muted-foreground">
        {label}
      </span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

export function TrustBadges() {
  const badges = ["🔒 100% Secure", "✅ 80G Tax Benefits", "🙏 Free to Join"];
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {badges.map((badge, i) => (
        <span key={badge} className="flex items-center gap-3">
          {i > 0 && <span className="text-xs text-border">•</span>}
          <span className="text-xs text-muted-foreground">{badge}</span>
        </span>
      ))}
    </div>
  );
}

export function AuthSwitchLink({
  prompt,
  href,
  label,
}: {
  prompt: string;
  href: string;
  label: string;
}) {
  return (
    <p className="text-center text-sm text-muted-foreground">
      {prompt}{" "}
      <Link href={href} className="font-bold text-primary hover:underline">
        {label}
      </Link>
    </p>
  );
}
