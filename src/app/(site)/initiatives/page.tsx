import { siteImage } from "@/lib/siteImage";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Handshake, HandHeart, HandHelping, Soup } from "lucide-react";
import { DharmaCard, type DharmaPattern } from "@/components/ui/ArtCard";
import AdSlot from "@/components/ui/AdSlot";
import { ActiveSeva, SevaStepNote, UpcomingSeva } from "@/components/initiatives/SevaBoard";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Our Initiatives - Seva we are working towards",
  description:
    "Food seva, night shelter, drinking water, ambulance help, gaushala, education, health care and more: the seva Shyam Jagat Foundation aims to do.",
  path: "/initiatives",
});

const contributions = [
  {
    icon: Soup, tone: "#2f6b3a", pattern: "lotus" as DharmaPattern,
    title: "Share Meals",
    desc: "Help us share simple meals with people who need them.",
    cta: "Share Meals",
    href: "/seva#give-seva",
  },
  {
    icon: HandHelping, tone: "#c2570c", pattern: "mandala" as DharmaPattern,
    title: "Volunteer",
    desc: "Give your time and skills to seva in your own neighbourhood, however much or little you can.",
    cta: "Join as Volunteer",
    href: "/signup?register=volunteer",
  },
  {
    icon: HandHeart, tone: "#b4233a", pattern: "ripples" as DharmaPattern,
    title: "Give Seva",
    desc: "Offer seva for meals, water, shelter and care: choose what you would like to give and where.",
    cta: "Give Seva",
    href: "/seva#give-seva",
  },
  {
    icon: Handshake, tone: "#0f766e", pattern: "rays" as DharmaPattern,
    title: "Partner With Us",
    desc: "Organisations and businesses that would like to help with seva are welcome to get in touch. Together we can take meals, water, shelter and care to many more places.",
    cta: "Partner With Us",
    href: "/contact",
    wide: true,
  },
];

export default function InitiativesPage() {
  return (
    <>
      {/* HERO SECTION */}
      <section className="relative -mt-[112px] flex min-h-[674px] w-full items-center justify-center overflow-hidden pt-[112px]">
        <Image
          src={siteImage("/images/initiatives-page/hero.png")}
          alt="Volunteers serving the community at a Shyam Jagat Foundation seva event"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1a0505]/80 to-[#1a0505]/0" />
        <div className="relative flex flex-col items-center gap-4 px-6 py-16 text-center">
          <p className="text-2xl text-[#fff8f0]/80">{"|| जय श्री श्याम ||"}</p>
          <div className="flex flex-col items-center gap-4">
            <h1 className="font-serif text-4xl font-bold text-white md:text-7xl lg:text-[90px]">{"Our Initiatives"}</h1>
            <div className="h-1 w-[120px] rounded-sm bg-[#e47105]" />
          </div>
          <p className="text-base font-semibold text-[#ffb266] sm:text-2xl">{"Serving Society Through Compassion & Seva"}</p>
          <p className="max-w-[800px] text-sm leading-8 text-[#fff8f0]/90 md:text-lg">
            {"At Shyam Jagat Foundation, our work is driven by the spirit of selfless service (Seva) and inspired by the teachings of Baba Shyam. Below is the seva we are working towards, step by step, together with our volunteers, members and supporters."}
          </p>
        </div>
      </section>

      {/* AD - LEADERBOARD */}
      <AdSlot size="leaderboard" />

      {/* THE SEVA WE WORK TOWARDS */}
      <section className="bg-[#fdf6ec] px-6 py-16 lg:px-[108px] lg:py-24">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-14">
          <div className="mx-auto flex max-w-[760px] flex-col items-center gap-4 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.96px] text-[#e87722]">{"WHAT WE AIM TO DO"}</p>
            <h2 className="font-serif text-4xl font-bold leading-[1.1] text-[#3e1815] lg:text-[48px]">{"Our Seva"}</h2>
            <p className="text-lg leading-7 text-[#595656]">
              {"Each service begins place by place, as support allows."}
            </p>
          </div>

          <SevaStepNote />
          <ActiveSeva />
          {/* the sevas still to start, as pictures in the same section */}
          <UpcomingSeva />
        </div>
      </section>

      {/* AD - MEDIUM RECTANGLE */}
      <AdSlot size="rectangle" />

      {/* COMMITMENT BANNER */}
      <section className="bg-[#fffbf3] px-6 py-16 lg:py-24">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-10">
          <div className="flex flex-col items-center gap-4">
            <h2 className="font-serif text-4xl font-bold text-[#3e1815] sm:text-[56px]">{"Our Approach"}</h2>
          </div>
          <p className="max-w-[900px] text-center text-lg leading-8 text-[#595656]">
            {"We believe seva grows best when it grows slowly and honestly. We begin with what we can do well, with the help of volunteers, members and supporters, and we share openly where and when each service is available. Thank you for being part of it."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/signup?register=volunteer" className="rounded-lg bg-[#e47105] px-6 py-3 text-base font-semibold text-white transition-opacity hover:opacity-90">
              {"Join as Volunteer"}
            </Link>
            <Link
              href="/seva"
              className="rounded-lg border border-[#e47105] px-6 py-3 text-base font-semibold text-[#e47105] transition-colors hover:bg-[#e47105]/10"
            >
              {"Give Seva"}
            </Link>
          </div>
        </div>
      </section>

      {/* AD - LARGE BANNER */}
      <AdSlot size="banner" cta={"Explore"} />

      {/* HOW YOU CAN CONTRIBUTE */}
      <section className="relative overflow-hidden bg-[#fdf6ec] px-6 py-16 lg:px-[108px] lg:py-24">
        <Image
          src="/images/initiatives-page/flower-1.svg"
          alt=""
          width={320}
          height={320}
          unoptimized
          aria-hidden
          className="pointer-events-none absolute -left-[120px] -top-[120px] hidden opacity-70 lg:block"
        />
        <Image
          src="/images/initiatives-page/atom-1.svg"
          alt=""
          width={220}
          height={220}
          unoptimized
          aria-hidden
          className="pointer-events-none absolute -right-[120px] -top-[120px] hidden opacity-70 lg:block"
        />
        <Image
          src="/images/initiatives-page/flower-2.svg"
          alt=""
          width={280}
          height={280}
          unoptimized
          aria-hidden
          className="pointer-events-none absolute -bottom-[68px] -left-[140px] hidden opacity-70 lg:block"
        />
        <Image
          src="/images/initiatives-page/atom-2.svg"
          alt=""
          width={200}
          height={200}
          unoptimized
          aria-hidden
          className="pointer-events-none absolute -bottom-[68px] -right-[140px] hidden opacity-70 lg:block"
        />

        <div className="relative mx-auto flex max-w-[1440px] flex-col gap-12">
          <div className="mx-auto flex max-w-[760px] flex-col items-center gap-4 text-center">
            <h2 className="font-serif text-4xl font-bold leading-[1.1] text-[#3d1010] lg:text-[48px]">{"How You Can Contribute"}</h2>
            <p className="text-lg leading-7 text-[#666]">{"Every act of giving, big or small, helps."}</p>
          </div>

          <div className="cards-2 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {contributions.map((item) => (
              <DharmaCard
                key={item.title}
                className={"wide" in item && item.wide ? "lg:col-span-3" : ""}
                icon={item.icon}
                title={item.title}
                tone={item.tone}
                pattern={item.pattern}
                footer={
                  <Link
                    href={item.href}
                    className="inline-flex w-fit items-center justify-center rounded-xl px-6 py-3 text-[15px] font-semibold text-white shadow-[0_10px_22px_rgba(0,0,0,0.18)] transition-all hover:-translate-y-0.5 hover:brightness-110"
                    style={{ background: `linear-gradient(135deg, ${item.tone}, color-mix(in srgb, ${item.tone} 60%, #1a0505))` }}
                  >
                    {item.cta}
                  </Link>
                }
              >
                {item.desc}
              </DharmaCard>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
