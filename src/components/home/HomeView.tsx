"use client";
import { siteImage } from "@/lib/siteImage";
import Say from "@/components/i18n/Say";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Heart,
  Users,
  HeartHandshake,
  Building2,
  Map,
  MapPin,
  Eye,
  BadgeCheck,
  Headphones,
  Leaf,
  Check,
  Mail,
  Phone,
  Clock,
  Lock,
  ChevronUp,
  CalendarDays,
  Landmark,
} from "lucide-react";
import { ActiveSeva, SevaStepNote, UpcomingSeva } from "@/components/initiatives/SevaBoard";
import AdSlot from "@/components/ui/AdSlot";
import OwnWishSection from "@/components/seva/OwnWishSection";
import DevoteeSevas from "@/components/seva/DevoteeSevas";
import InitiativesGalleryButton from "@/components/initiatives/InitiativesGalleryButton";
import { Mandala, SEVA_ICONS } from "@/components/seva/DharmaIcons";
import { Eyebrow, HighlightWord, PhotoFrame } from "@/components/ui/Flourish";
import { HOME_HERO, telHref } from "@/lib/constants";
import { useContact } from "@/lib/useContact";
import LatestPosts from "@/components/blog/LatestPosts";
import HeroGateway from "@/components/home/HeroGateway";
import HeroParda from "@/components/home/HeroParda";
import StoriesSoon from "@/components/home/StoriesSoon";
import DarshanPair from "@/components/darshan/DarshanPair";

/** Underline-arrow accent used next to hero and about-section CTAs. */
function CtaArrow({ src, className = "" }: { src: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className={className} aria-hidden />
  );
}

export default function HomeView() {
  const contact = useContact();
  const [openFaq, setOpenFaq] = useState(0);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    mobile: "",
    subject: "",
    message: "",
  });

  const whyChoose = [
    { icon: SEVA_ICONS.diya, title: "Faith Driven", desc: "Our seva is rooted in the teachings of Baba Shyam: service as devotion.", colour: "#c2570c" },
    { icon: Eye, title: "Transparent", desc: "We aim to share openly how donations are used, and to keep honest records of our seva.", colour: "#0f766e" },
    { icon: Users, title: "Community Focused", desc: "Guided by the community, for the community, built on trust and everyone taking part.", colour: "#9b2335" },
    { icon: BadgeCheck, title: "Volunteer Powered", desc: "Seva is carried by volunteers and devotees who give their time with sincerity.", colour: "#2f6b3a" },
    { icon: Headphones, title: "Here to Help", desc: "Write to us or call us any time. We reply as soon as we can.", colour: "#3b4a9e" },
    { icon: Leaf, title: "Lasting Change", desc: "We focus on steady change that lasts, not only short-term relief.", colour: "#a16207" },
  ];

  const stats = [
    { icon: Clock, title: "Requests within 24 hours", sub: "Fast response" },
    { icon: Headphones, title: "Dedicated Support", sub: "Human help" },
    { icon: Users, title: "Community", sub: "Strong network" },
    { icon: Lock, title: "100% Confidential", sub: "Secure" },
  ];

  // Four short answers, each ending in a step the visitor can take.
  const faqs = [
    {
      q: "What is Shyam Jagat Foundation?",
      a: "A faith-based seva family devoted to Baba Shyam. We aim to serve through food, water, care for cows, children's learning and more, as one community.",
      href: "/initiatives",
      cta: "See our seva",
    },
    {
      q: "How do I join Shyam Jagat Foundation?",
      a: "Create your account in a few minutes and choose how you wish to take part: as a volunteer, devotee, artist, temple or more.",
      href: "/signup",
      cta: "Join us",
    },
    {
      q: "How can I volunteer?",
      a: "Volunteering is free. Pick \"Volunteer\" while signing up, tell us your city and what you can help with, and our team will reach out.",
      href: "/signup?register=volunteer",
      cta: "Become a volunteer",
    },
    {
      q: "How can I give seva?",
      a: "Choose a seva you love, give any amount, and add a name or a prayer if you wish. It takes about two minutes, and you get a receipt by email.",
      href: "/seva",
      cta: "Give seva",
    },
  ];

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert("Thank you for your message! We will get back to you soon.");
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      mobile: "",
      subject: "",
      message: "",
    });
  };

  return (
    <>
      {/* HERO SECTION. Which hero shows is HOME_HERO in lib/constants.ts: "parda" (the temple curtain) or "gate" (the carved gateway). Both stay here. */}
      {HOME_HERO === "gate" ? (
        <>
        <section className="relative -mt-[112px] flex min-h-[calc(100svh+112px)] w-full items-center justify-center overflow-hidden bg-[#06183f] lg:min-h-[var(--hero-min,calc(100svh+112px))]">
          <HeroGateway />

          {/* Content sits in the open centre of the gateway, like the SS4 reference. */}
          <div className="relative z-10 mx-auto flex min-h-[calc(100svh+112px)] w-full max-w-[1440px] flex-col items-center justify-start gap-6 lg:min-h-[var(--hero-min,calc(100svh+112px))] px-5 pb-8 pt-[calc(122px+56.3vw)] text-center sm:gap-7 sm:px-8 lg:gap-8 lg:px-16 lg:pb-10 lg:pt-[calc(112px+var(--open-top,40vw)+28px)]">
            <div className="flex w-full max-w-[760px] flex-col items-center">

              <h1 className="flex flex-wrap items-center justify-center gap-x-3 font-serif text-[clamp(2rem,4.2vw,4.25rem)] font-extrabold leading-[1.12] drop-shadow-[0_3px_8px_rgba(0,0,0,0.7)]">
                {/* real spaces between the words, so text readers (and screen readers) read "सहयोग, सेवा और समर्पण" */}
                <span className="text-[#ff9b19]">सहयोग,</span>{" "}
                <span className="text-white">सेवा</span>{" "}
                <span className="text-white/90">और</span>{" "}
                <span className="text-[#ffd04f]">समर्पण</span>
              </h1>

              <p className="mt-3 max-w-[560px] text-sm font-semibold leading-6 text-white [text-shadow:0_2px_5px_rgba(0,0,0,0.9)] sm:text-base">
                Shyam Jagat Foundation is a platform dedicated to spreading devotion and serving humanity
              </p>

              
            </div>

            {/* Stats row */}
            <div className="grid w-full max-w-[820px] grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { icon: Users, label: "Devotees Connected" },
                { icon: HeartHandshake, label: "Seva Initiatives" },
                { icon: Building2, label: "Temples Associated" },
                { icon: Map, label: "States Covered" },
              ].map((s) => (
                <div
                  key={s.label}
                  className="group flex cursor-default items-center gap-3 rounded-xl border border-white/30 bg-[#0b3970]/55 px-4 py-2.5 text-left text-white shadow-[0_5px_18px_rgba(0,0,0,0.16)] backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-[#ffd04f]/70 hover:bg-[#0b3970]/80 hover:shadow-[0_10px_26px_rgba(0,0,0,0.35)]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 transition-colors duration-300 group-hover:bg-[#f47700]">
                    <s.icon className="h-[18px] w-[18px] text-white" aria-hidden />
                  </span>
                  <span className="min-w-0 text-sm font-bold leading-tight sm:text-[15px]">{s.label}</span>
                </div>
              ))}
            </div>

            {/* Mission card */}
            <Link href="/about#mission" className="flex w-full max-w-[430px] items-center gap-4 rounded-[17px] border border-white/30 bg-gradient-to-r from-[#fff1d8] to-[#ffe2ad] px-4 py-3 text-left shadow-[0_10px_28px_rgba(0,0,0,0.25)] transition-transform duration-300 hover:-translate-y-1 sm:px-5 sm:py-3.5">
              <div className="h-9 w-1 shrink-0 rounded-full bg-[#e47105]" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-[#21170b]">Our Mission</p>
                <p className="mt-1 text-[11px] leading-[17px] text-[#4a3800] sm:text-xs sm:leading-[18px]">
                  To create a global community of devotees united by faith, service and compassion.
                </p>
              </div>
              <CtaArrow src="/images/home/feather.svg" className="h-12 w-9 shrink-0" />
            </Link>

            {/* Quick links, over the road at the foot of the gateway */}
            <div className="mt-auto grid w-full max-w-[860px] grid-cols-2 gap-2.5 pt-4 sm:gap-3 lg:grid-cols-4">
              {[
                { icon: Landmark, title: "Find a Temple", text: "Browse temples", href: "/temple-directory" },
                { icon: CalendarDays, title: "Upcoming Events", text: "Join a satsang near you", href: "/events" },
                { icon: HeartHandshake, title: "Seva Initiatives", text: "Serve with devotion", href: "/initiatives" },
                { icon: Heart, title: "Give Seva", text: "Support our mission", href: "/seva" },
              ].map((q) => (
                <Link
                  key={q.href}
                  href={q.href}
                  className="group flex items-center gap-3 rounded-[14px] border border-white/30 bg-[#06183f]/60 px-3.5 py-3 text-left text-white shadow-[0_6px_20px_rgba(0,0,0,0.25)] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-[#ffd04f]/70 hover:bg-[#0b3970]/75"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f47700]">
                    <q.icon className="h-[18px] w-[18px] text-white" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold leading-tight">{q.title}</span>
                    <span className="block text-[11px] leading-tight text-white/85">{q.text}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
        </>
      ) : (
        <HeroParda />
      )}

      {/* A ribbon of our seva, strung across the foot of the hero */}

      {/* AD - LEADERBOARD */}


      <AdSlot size="leaderboard" />

      {/* ABOUT SHYAM JAGAT SECTION */}
      <section className="bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-[88px]">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-16">
            {/* The picture keeps its own proportions (1024 x 880), so nothing is cropped at any screen width. */}
            <PhotoFrame className="order-2 lg:sticky lg:top-32 lg:order-1" side="left">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[24px] sm:rounded-[35px] shadow-[-16px_18px_50px_rgba(0,0,0,0.25)]">
              <Image
                src={siteImage("/images/home/about-seva.png")}
                alt="Volunteers in a temple courtyard teaching children, checking an elder's health, serving food and practising crafts"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover object-[38%_50%]"
              />
            </div>
            </PhotoFrame>
            <div className="order-1 lg:order-2">
              <Eyebrow className="mb-5">{"Who we are"}</Eyebrow>
              <h2 className="font-serif text-4xl font-semibold text-[#583939] lg:text-[52px] lg:leading-[1.1]">
                <Say en={<>{"About "}<HighlightWord>Shyam Jagat Foundation</HighlightWord></>} hi={<><HighlightWord>श्याम जगत फाउंडेशन</HighlightWord>{" के बारे में"}</>} />
              </h2>
              <p className="mt-6 text-lg leading-[37px] text-[#8c8c8c]">
                {"Shyam Jagat Foundation is a spiritual and social organization inspired by the teachings and ideals of Baba Shyam, dedicated to serving humanity through faith, compassion, and selfless service. We work towards community upliftment by providing quality education for children, skill development and employment opportunities, free meals for those in need, safe shelter for the homeless, free healthcare camps, and women’s empowerment programs. Our mission is to build a compassionate, inclusive, and self-reliant society where every individual can live with dignity, hope, and equal opportunities."}
              </p>
              <Link
                href="/about"
                className="mt-8 inline-flex h-[38px] w-[177px] items-center justify-center gap-3 rounded-[14px] bg-[#e47105] text-base font-semibold text-white transition-opacity hover:opacity-90"
              >
                {"Know More"}
                <CtaArrow src="/images/home/arrow-about.svg" className="h-3 w-6" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT BABA SHYAM SECTION */}
      <section className="relative overflow-clip bg-[#fdf6ec] py-16 lg:py-20">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-[87px]">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-16">
            <div>
              <Eyebrow className="mb-5">{"Our inspiration"}</Eyebrow>
              <h2 className="font-serif text-4xl font-semibold text-black lg:text-[52px] lg:leading-[1.1]">
                <Say en={<>{"About "}<HighlightWord>Baba Shyam</HighlightWord></>} hi={<><HighlightWord>बाबा श्याम</HighlightWord>{" के बारे में"}</>} />
              </h2>
              <p className="mt-6 max-w-[504px] text-lg leading-[37px] text-[#8c8c8c]">
                {"Barbarika, the grandson of the great Mahabharata warrior Bhima and the son of Ghatotkacha, was blessed with extraordinary bravery and unparalleled warrior skills. To ensure the victory of Dharma and truth, he made the supreme sacrifice of offering his head. Deeply moved by his selfless devotion, sacrifice, and dedication, Lord Krishna bestowed upon him His own name, ‘Shyam,’ and blessed him to be worshipped as ‘Khatu Shyam’ in Kaliyuga, becoming the ultimate source of hope and support for the defeated and despairing. Since then, he has been revered as “Haare Ka Sahara, Baba Shyam Hamara” — the protector and support of those who have lost hope."}
              </p>
              <Link
                href="/baba-shyam"
                className="mt-8 inline-flex h-[38px] w-[177px] items-center justify-center gap-3 rounded-[14px] bg-[#e47105] text-base font-semibold text-white transition-opacity hover:opacity-90"
              >
                {"Know More"}
                <CtaArrow src="/images/home/arrow-about.svg" className="h-3 w-6" />
              </Link>
            </div>
            <PhotoFrame side="right" className="lg:sticky lg:top-32">
            <div className="relative h-60 overflow-hidden rounded-[24px] sm:h-96 sm:rounded-[35px] lg:h-[550px] shadow-[16px_18px_50px_rgba(0,0,0,0.25)] ">
              <Image
                src={siteImage("/images/home/about-diyas.jpg")}
                alt="An open prayer book between two brass lamps, with marigold petals and a saffron flag"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover object-center"
              />
            </div>
            </PhotoFrame>
          </div>
        </div>
      </section>

      {/* SHYAM BABA DARSHAN: the aarti timetable (winter and summer) and the latest aarti from the temple */}
      <section className="bg-maroon py-10 text-white lg:py-14">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-6 px-6 lg:px-10">
          <div className="flex items-center justify-center gap-3">
            <span className="h-px w-6 bg-[#d4af37]" />
            <p className="text-xs font-bold uppercase tracking-widest text-[#d4af37]">{"Shri Shyam Mandir, Khatushyamji"}</p>
            <span className="h-px w-6 bg-[#d4af37]" />
          </div>

          <DarshanPair compact />
          {/* Hidden for now, along with "All Aarti" in the More menu:
          <Link href="/aarti" className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-[#ffd04f] hover:underline">
            {"All Aarti, Chalisa, Bhajan and Yatra"}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          */}
        </div>
      </section>

      {/* OUR INITIATIVES: three, two and one, then those coming soon */}
      <section className="bg-[#fdf6ec] py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-[120px]">
          <div className="mx-auto flex max-w-[760px] flex-col items-center gap-4 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.96px] text-[#e87722]">
              {"WHAT WE DO"}
            </p>
            <h2 className="font-serif text-4xl font-semibold leading-[1.1] text-[#6b1f1f] lg:text-[52px]">
              <Say en={<>{"Our "}<span className="text-[#e87722]">{"Initiatives"}</span></>} hi={<>{"हमारी "}<span className="text-[#e87722]">{"पहल"}</span></>} />
            </h2>
            <div className="h-0.5 w-[120px] bg-[#e87722] opacity-60" />
            <p className="text-base leading-relaxed text-[#6b4a4a] opacity-85">
              {"Simple acts of seva, guided by faith and compassion."}
            </p>
          </div>

          <div className="mx-auto mt-12 flex max-w-[1200px] flex-col gap-8">
            <SevaStepNote />
            <ActiveSeva />
            <UpcomingSeva />
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-center gap-4 text-center">
            <Link
              href="/initiatives"
              className="inline-flex items-center gap-2 rounded-full bg-[#e87722] px-5 py-3 text-sm font-bold text-white shadow-lg transition-opacity hover:opacity-90"
            >
              {"See all our initiatives"}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <InitiativesGalleryButton />
          </div>
        </div>
      </section>

      {/* SEVA OF OWN WISH: the other sevas are in Our Initiatives above, and open the same form from there */}
      <OwnWishSection />

      {/* AD - LARGE BANNER */}
      <AdSlot size="banner" cta={"Explore"} />

      {/* SUCCESS STORIES */}
      <section className="bg-white px-6 py-16 lg:px-[108px] lg:py-24">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-12">
          <div className="mx-auto flex max-w-[760px] flex-col items-center gap-4 text-center">
            <h2 className="font-serif text-4xl font-bold leading-[1.1] text-[#3e1815] lg:text-[48px]">
              {"Success Stories"}
            </h2>
            <p className="text-lg leading-7 text-[#595656]">
              {"Stories of hope, from the people we serve and the people who serve."}
            </p>
          </div>

          <StoriesSoon />
        </div>
      </section>

      {/* WHY CHOOSE SHYAM JAGAT */}
      <section className="relative overflow-hidden px-6 py-12 lg:px-[108px] lg:py-16">
        {/* The temple behind everything, under a deep maroon wash so the cards and the heading stand out. */}
        <Image src={siteImage("/images/home/hero.png")} alt="" fill sizes="100vw" className="object-cover object-center" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-b from-[#2b0707]/95 via-[#4a0e0e]/90 to-[#2b0707]/95" />
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#e87722] via-[#ffd04f] to-[#e87722]" />

        <div className="relative mx-auto flex max-w-[1120px] flex-col gap-8">
          <div className="mx-auto flex max-w-[760px] flex-col items-center gap-3 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ffd04f]">{"OUR PROMISE TO TRY"}</p>
            <h2 className="font-serif text-3xl font-bold leading-[1.1] text-white lg:text-[40px]">
              {"Why Choose Shyam Jagat Foundation"}
            </h2>
            <div className="h-[3px] w-[100px] rounded bg-gradient-to-r from-[#e87722] to-[#ffd04f]" />
            <p className="text-lg leading-7 text-[#f5d9a0]">
              {"Built on faith, driven by purpose, and working towards lasting change."}
            </p>
          </div>

          <div className="cards-2 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {whyChoose.map((f, i) => {
              const Icon = f.icon as React.ComponentType<{ className?: string; strokeWidth?: number }>;
              const wide = i === 5;
              return (
                <div
                  key={f.title}
                  className={`group relative isolate overflow-hidden rounded-[20px] border border-[#f6dc8c]/25 p-4 text-white shadow-[0_18px_40px_rgba(0,0,0,0.35)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#f6dc8c]/60 hover:shadow-[0_26px_50px_rgba(0,0,0,0.45)] sm:rounded-[22px] sm:p-5 ${i === 0 ? "lg:col-span-2" : ""} ${wide ? "lg:col-span-3" : ""}`}
                  style={{ background: `radial-gradient(120% 120% at 0% 0%, ${f.colour}, color-mix(in srgb, ${f.colour} 45%, #1a0505))` }}
                >
                  {/* a mandala turning slowly behind, and a big faded number */}
                  <Mandala className="gs-spin-slow pointer-events-none absolute -right-12 -top-12 -z-10 h-40 w-40 text-[#f6dc8c]/25 sm:-right-14 sm:-top-14 sm:h-48 sm:w-48" />
                  <span aria-hidden className="pointer-events-none absolute -bottom-3 right-3 -z-10 select-none font-serif text-[64px] font-bold leading-none text-white/[0.08] sm:-bottom-4 sm:right-4 sm:text-[90px]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className={`flex h-full flex-col gap-3 sm:gap-4 ${wide ? "lg:flex-row lg:items-center lg:gap-8" : ""}`}>
                    {/* the symbol, inside a small temple arch */}
                    <span className="flex h-[52px] w-[40px] shrink-0 items-center justify-center rounded-t-[20px] rounded-b-md border border-[#f6dc8c]/60 bg-white/10 shadow-[inset_0_0_18px_rgba(246,220,140,0.15)] transition-transform duration-300 group-hover:scale-105 sm:h-[64px] sm:w-[50px] sm:rounded-t-[26px]">
                      <Icon className="h-5 w-5 text-[#f6dc8c] drop-shadow-[0_0_6px_rgba(255,214,120,0.5)] sm:h-6 sm:w-6" strokeWidth={1.4} />
                    </span>
                    <div className="flex flex-col gap-1.5 sm:gap-2">
                      <p className="font-serif text-[17px] font-bold leading-tight sm:text-[21px]">{f.title}</p>
                      <p className="max-w-[460px] text-[12px] leading-[18px] text-white/90 sm:text-[14px] sm:leading-[22px]">{f.desc}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SEVAS BY OUR DEVOTEES: a small scrolling band of what others have given */}
      <DevoteeSevas />

      {/* AD - MEDIUM RECTANGLE */}
      <AdSlot size="rectangle" />

      {/* TEMPLE REGISTRATION CTA */}
      <section className="bg-white px-6 py-4 lg:px-[108px] lg:py-5">
        <div className="mx-auto max-w-[1180px] overflow-hidden rounded-2xl border border-[#d4af37]/25 shadow-[0_12px_30px_rgba(139,0,0,0.07)]">
          <div className="grid lg:grid-cols-2">
          <div className="relative order-2 min-h-[170px] sm:min-h-[220px] lg:order-1 lg:min-h-[340px]">
            <Image
              src={siteImage("/images/home/temple-cta.png")}
              alt="A temple at sunset"
              fill
              sizes="(min-width: 1024px) 590px, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-black/10" />
          </div>
          <div className="order-1 flex flex-col gap-4 bg-[#fdf6ec] px-5 py-6 sm:px-6 sm:py-8 lg:order-2 lg:justify-center lg:px-12 lg:py-10">
            <div className="flex flex-col gap-2.5">
              <p className="text-xs font-bold uppercase tracking-[0.96px] text-[#e87722]">
                {"FOR TEMPLES"}
              </p>
              <h2 className="font-serif text-[26px] font-semibold leading-[1.15] text-[#3e1815] lg:text-[34px]">
                {"Register Your Temple"}
              </h2>
              <p className="max-w-[520px] text-[15px] leading-6 text-[#595656]">
                {"List your temple on Shyam Jagat Foundation and connect with millions of devotees. Help pilgrims discover your sacred space, darshan timings, and upcoming events."}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {["Reach millions of devotees online", "Manage events & donations digitally", "Free listing with premium options"].map((b) => (
                <div key={b} className="flex items-center gap-3">
                  <Check className="h-[18px] w-[18px] shrink-0 text-[#e87722]" aria-hidden />
                  <p className="text-sm leading-[22px] text-[#3e1815]">{b}</p>
                </div>
              ))}
            </div>
            <Link
              href="/signup?register=temple"
              className="mt-1 inline-flex h-11 w-fit min-w-[180px] items-center justify-center whitespace-nowrap rounded-lg bg-[#e87722] px-6 text-[15px] font-bold text-white transition-opacity hover:opacity-90"
            >
              {"Register as Temple →"}
            </Link>
          </div>
          </div>
        </div>
      </section>

      {/* ARTIST REGISTRATION CTA */}
      <section className="bg-white px-6 py-4 lg:px-[108px] lg:py-5">
        <div className="mx-auto max-w-[1180px] overflow-hidden rounded-2xl border border-[#d4af37]/25 shadow-[0_12px_30px_rgba(139,0,0,0.07)]">
          <div className="grid lg:grid-cols-2">
          <div className="flex flex-col gap-4 bg-[#fdf6ec] px-5 py-6 sm:px-6 sm:py-8 lg:justify-center lg:px-12 lg:py-10">
            <div className="flex flex-col gap-2.5">
              <p className="text-xs font-bold uppercase tracking-[0.96px] text-[#e87722]">
                {"FOR ARTISTS"}
              </p>
              <h2 className="font-serif text-[26px] font-semibold leading-[1.15] text-[#3e1815] lg:text-[34px]">
                {"Share Your Art with the World"}
              </h2>
              <p className="max-w-[520px] text-[15px] leading-6 text-[#595656]">
                {"Join Shyam Jagat Foundation as a devotional artist. Showcase your talent at spiritual events, cultural programs, and sacred gatherings across India."}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {["Get discovered by event organizers", "Perform at prestigious temples & festivals", "Fair compensation & timely payments"].map((b) => (
                <div key={b} className="flex items-center gap-3">
                  <Check className="h-[18px] w-[18px] shrink-0 text-[#e87722]" aria-hidden />
                  <p className="text-sm leading-[22px] text-[#3e1815]">{b}</p>
                </div>
              ))}
            </div>
            <Link
              href="/signup?register=artist"
              className="mt-1 inline-flex h-11 w-fit min-w-[180px] items-center justify-center whitespace-nowrap rounded-lg bg-[#e87722] px-6 text-[15px] font-bold text-white transition-opacity hover:opacity-90"
            >
              {"Register as Artist →"}
            </Link>
          </div>
          <div className="relative min-h-[170px] sm:min-h-[220px] lg:min-h-[340px]">
            <Image
              src={siteImage("/images/home/artist-cta.png")}
              alt="Devotional dancers performing at an evening event"
              fill
              sizes="(min-width: 1024px) 590px, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-black/10" />
          </div>
          </div>
        </div>
      </section>

      {/* STATS BAR */}
      <section className="bg-white px-4 py-6 sm:px-6 sm:py-10">
        <div className="mx-auto grid max-w-[1224px] grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.title} className="group flex items-center gap-2.5 rounded-2xl border border-[#e0b94f]/50 bg-gradient-to-br from-[#fffdf8] to-[#fdf3dc] px-3 py-3 sm:gap-4 sm:px-5 sm:py-4 shadow-[0_6px_16px_rgba(107,31,31,0.05)] transition-all duration-300 hover:-translate-y-1 hover:border-[#e0b94f] hover:shadow-[0_14px_28px_rgba(194,87,12,0.15)]">
              <span className="flex h-[44px] w-[34px] shrink-0 items-center justify-center rounded-t-[17px] rounded-b-md sm:h-[58px] sm:w-[44px] sm:rounded-t-[22px] border border-[#e0b94f] bg-[#fff4d6] text-[#b45309] transition-colors group-hover:bg-[#e47105] group-hover:text-white">
                <s.icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-[12.5px] font-bold leading-snug text-[#4a0e0e] sm:text-sm">{s.title}</span>
                <span className="mt-0.5 block text-[11px] text-[#8a6a4a] sm:text-xs">{s.sub}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* JOIN THE SHYAM FAMILY */}
      <section className="bg-white px-4 py-6 sm:px-6 sm:py-8 lg:px-[90px]">
        <div className="relative isolate mx-auto flex max-w-[1224px] flex-col items-center justify-between gap-5 overflow-hidden rounded-3xl bg-gradient-to-r from-[#ef851f] via-[#e58330] to-[#c2570c] px-5 py-6 text-center text-white sm:px-8 sm:py-9 sm:text-left shadow-[0_20px_44px_rgba(194,87,12,0.3)] sm:flex-row sm:gap-8">
          <Mandala className="gs-spin-slow pointer-events-none absolute -right-16 -top-24 -z-10 h-[360px] w-[360px] text-white/20" />
          <span aria-hidden className="pointer-events-none absolute inset-2.5 -z-10 rounded-[20px] border border-white/35" />
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-6">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white sm:h-24 sm:w-24">
              <CtaArrow src="/images/home/family-icon.svg" className="h-8 w-8 sm:h-12 sm:w-12" />
            </div>
            <div>
              <p className="font-serif text-[22px] font-semibold leading-tight sm:text-[33px]">
                {"Join the Shyam Family"}
              </p>
              <p className="mt-1 max-w-[420px] text-[13.5px] font-light text-white/95 sm:text-lg">
                {"Be a part of our mission and help us create a better society."}
              </p>
            </div>
          </div>
          <Link
            href="/signup"
            className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-[15px] font-bold text-[#e47105] shadow-lg transition-opacity hover:opacity-90 sm:w-auto sm:rounded-2xl sm:px-7 sm:py-3.5 sm:text-lg"
          >
            {"Join as a Devotee"}
            <CtaArrow src="/images/home/arrow-join.svg" className="h-3 w-4" />
          </Link>
        </div>
      </section>

      {/* AD - LEADERBOARD 2 */}
      <AdSlot size="leaderboard" cta={"Learn More"} />

      {/* FAQ */}
      <section className="bg-white px-6 py-16 lg:px-[108px] lg:py-24">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-12">
          <div className="mx-auto flex max-w-[760px] flex-col items-center gap-4 text-center">
            <h2 className="font-serif text-4xl font-bold leading-[1.1] text-[#3e1815] lg:text-[48px]">
              {"Frequently Asked Questions"}
            </h2>
            <p className="text-lg leading-7 text-[#595656]">
              {"Have questions? We have answers."}
            </p>
          </div>

          <div className="mx-auto flex w-full max-w-[860px] flex-col gap-3">
            {faqs.map((item, i) => (
              <FaqItem
                key={item.q}
                q={item.q}
                a={item.a}
                href={item.href}
                cta={item.cta}
                open={openFaq === i}
                onToggle={() => setOpenFaq(openFaq === i ? -1 : i)}
              />
            ))}
          </div>
        </div>
      </section>

      <LatestPosts />

      {/* CONTACT SECTION */}
      <section className="bg-white px-6 py-6 lg:px-[108px] lg:py-8">
        <div className="mx-auto max-w-[1440px] overflow-hidden rounded-2xl border border-[#d4af37]/25 shadow-[0_12px_30px_rgba(139,0,0,0.07)]">
          <div className="grid lg:grid-cols-2">
          <div className="relative flex flex-col gap-8 overflow-hidden bg-[#fdf6ec] px-5 py-8 sm:px-6 sm:py-14 lg:px-24 lg:py-24">
            <div className="absolute inset-0 opacity-20">
              <Image
                src={siteImage("/images/home/contact-bg.png")}
                alt=""
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="relative flex flex-col gap-6">
              <h2 className="font-serif text-4xl font-semibold leading-[1.1] text-[#4a0e0e] lg:text-[56px]">
                {"Need Assistance?"}
                <br />
                {"We're here to help."}
              </h2>
              <p className="max-w-[500px] text-base leading-relaxed text-[#4b5563]">
                {"We are always here to help you. Whether you have a question, want to volunteer, give seva, or need assistance - our helpdesk is here for you."}
              </p>
              <div className="flex flex-col gap-4">
                {[
                  { icon: Mail, text: contact.email, href: `mailto:${contact.email}` },
                  { icon: Phone, text: contact.phone, href: telHref(contact.phone) },
                  { icon: MapPin, text: contact.office, href: undefined },
                  { icon: Clock, text: "Mon-Sat : 9 AM - 6 PM", href: undefined },
                ].map((row) => (
                  <div key={row.text} className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e87722]">
                      <row.icon className="h-[18px] w-[18px] text-white" aria-hidden />
                    </div>
                    {row.href ? (
                      <a href={row.href} className="text-base text-[#4b5563] transition-colors hover:text-[#e47105] hover:underline">
                        {row.text}
                      </a>
                    ) : (
                      <p className="text-base text-[#4b5563]">{row.text}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 bg-white px-5 py-8 sm:px-6 sm:py-14 lg:px-12 lg:py-16">
            <p className="text-xs font-bold uppercase tracking-[0.96px] text-[#e87722]">
              {"GET IN TOUCH"}
            </p>
            <h2 className="font-serif text-[32px] font-semibold leading-[1.2] text-[#4a0e0e] lg:text-[40px]">
              {"Send Us Your Query"}
            </h2>
            <form onSubmit={handleSubmit} className="mt-2 flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label htmlFor="home-contact-firstName" className="text-xs font-semibold text-[#4b5563]">{"First Name"}</label>
                  <input
                    id="home-contact-firstName"
                    autoComplete="given-name"
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    placeholder={"First Name"}
                    className="h-12 rounded-lg border border-[#e5e7eb] px-3.5 text-sm text-[#4a0e0e] placeholder-[#9ca3af] focus:border-[#e87722] focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="home-contact-lastName" className="text-xs font-semibold text-[#4b5563]">{"Last Name"}</label>
                  <input
                    id="home-contact-lastName"
                    autoComplete="family-name"
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    placeholder={"Last Name"}
                    className="h-12 rounded-lg border border-[#e5e7eb] px-3.5 text-sm text-[#4a0e0e] placeholder-[#9ca3af] focus:border-[#e87722] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label htmlFor="home-contact-email" className="text-xs font-semibold text-[#4b5563]">{"Email Address"}</label>
                  <input
                    id="home-contact-email"
                    autoComplete="email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder={"Email Address"}
                    className="h-12 rounded-lg border border-[#e5e7eb] px-3.5 text-sm text-[#4a0e0e] placeholder-[#9ca3af] focus:border-[#e87722] focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="home-contact-mobile" className="text-xs font-semibold text-[#4b5563]">{"Mobile Number"}</label>
                  <input
                    id="home-contact-mobile"
                    autoComplete="tel"
                    type="tel"
                    name="mobile"
                    value={formData.mobile}
                    onChange={handleInputChange}
                    placeholder={"Mobile Number"}
                    className="h-12 rounded-lg border border-[#e5e7eb] px-3.5 text-sm text-[#4a0e0e] placeholder-[#9ca3af] focus:border-[#e87722] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="home-contact-subject" className="text-xs font-semibold text-[#4b5563]">{"Subject"}</label>
                <input
                  id="home-contact-subject"
                  autoComplete="off"
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleInputChange}
                  placeholder={"Subject"}
                  className="h-12 rounded-lg border border-[#e5e7eb] px-3.5 text-sm text-[#4a0e0e] placeholder-[#9ca3af] focus:border-[#e87722] focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="home-contact-message" className="text-xs font-semibold text-[#4b5563]">{"Message"}</label>
                <textarea
                  id="home-contact-message"
                  autoComplete="off"
                  name="message"
                  value={formData.message}
                  onChange={handleInputChange}
                  placeholder={"Write your message here..."}
                  rows={4}
                  className="resize-none rounded-lg border border-[#e5e7eb] p-3.5 text-sm text-[#4a0e0e] placeholder-[#9ca3af] focus:border-[#e87722] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="mt-2 flex h-12 items-center justify-center rounded-lg bg-[#e87722] text-base font-bold sm:h-14 text-white transition-opacity hover:opacity-90"
              >
                {"Send Message →"}
              </button>
            </form>
          </div>
          </div>
        </div>
      </section>
    </>
  );
}

function FaqItem({
  q,
  a,
  href,
  cta,
  open,
  onToggle,
}: {
  q: string;
  a?: string;
  href?: string;
  cta?: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="rounded-xl border border-[#d4af37]/25 bg-white p-4 sm:p-5">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 text-left"
      >
        <span className="text-[14px] font-bold text-[#3e1815] sm:text-base">{q}</span>
        {open ? (
          <ChevronUp className="h-5 w-5 shrink-0 text-[#7b2d2d]" aria-hidden />
        ) : (
          <span className="shrink-0 text-xl text-[#7b2d2d]">›</span>
        )}
      </button>
      {open && a && (
        <div className="mt-3 flex flex-col gap-3">
          <p className="text-sm leading-[22px] text-[#595656]">{a}</p>
          {href && cta && (
            <Link href={href} className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#e47105] px-4 py-2 text-[13px] font-bold text-white transition-opacity hover:opacity-90">
              {cta}
              <span aria-hidden>→</span>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
