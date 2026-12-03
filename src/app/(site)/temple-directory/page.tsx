"use client";
import Ornament from "@/components/ui/Ornament";
import Say from "@/components/i18n/Say";

import { useState } from "react";
import { CONTACT, telHref } from "@/lib/constants";
import Image from "next/image";
import Link from "next/link";
import { Building2, Star, ArrowRight } from "lucide-react";
import AdSlot from "@/components/ui/AdSlot";
import ListingBrowser from "@/components/directory/ListingBrowser";

const services = [
  {
    emoji: "🛕",
    title: "Register Your Temple",
    href: "/signup?register=temple",
    desc: "List your temple on our platform — manage profiles, schedules, offerings, and connect with thousands of devotees online.",
  },
  {
    emoji: "📅",
    title: "Book Puja & Seva",
    href: "/contact",
    desc: "Browse available pujas, sevas, and special rituals at registered temples. Book online with instant confirmation.",
  },
  {
    emoji: "📺",
    title: "Live Darshan",
    href: "/aarti/darshan",
    desc: "Watch live aarti and darshan streams from temples across India. Stay connected to your faith from anywhere.",
  },
  {
    emoji: "🎤",
    title: "Book Artists",
    href: "/artists",
    desc: "Find and book bhajan singers, katha speakers, and performers for temple events and celebrations.",
  },
];

const steps = [
  {
    number: "01",
    title: "Create Profile",
    desc: "Fill in your temple's name, location, history, timings, and upload photos to create a stunning temple profile.",
  },
  {
    number: "02",
    title: "Add Services",
    desc: "List the pujas, sevas, darshan slots, and events your temple offers. Set availability and pricing.",
  },
  {
    number: "03",
    title: "Go Live",
    desc: "Once approved, your temple is live on the platform — start receiving bookings and connecting with devotees.",
  },
];

const blogPosts = [
  {
    date: "Jul 2026",
    tag: "Temple News",
    title: "Khatu Shyam Temple Renovations Complete — New Darshan Hall Opens",
    desc: "The newly renovated darshan hall welcomes devotees with improved facilities and shorter wait times.",
    image: "/images/temple-directory/blog-darshan-hall.png",
  },
  {
    date: "Jun 2026",
    tag: "Seva Updates",
    title: "How Shyam Jagat Served 50,000 Meals in Falgun Mela 2026",
    desc: "A record-breaking Annadan seva during this year's Falgun Mela, serving thousands of weary pilgrims.",
    image: "/images/temple-directory/blog-annadan-seva.png",
  },
  {
    date: "Jun 2026",
    tag: "Spiritual Guidance",
    title: "5 Practices for Deepening Your Daily Devotion to Baba Shyam",
    desc: "Simple yet powerful ways to strengthen your spiritual connection and bring peace to your home.",
    image: "/images/temple-directory/blog-daily-devotion.png",
  },
];

const testimonials = [
  {
    quote:
      "Registering on Shyam Jagat brought our temple online. We now receive 3x more bookings and connect with devotees we never could before.",
    name: "Pandit Ramesh Ji",
    place: "Khatu Shyam Temple, Sikar",
  },
  {
    quote:
      "The booking system is smooth and the support team is always helpful. Our temple's visibility has increased tremendously.",
    name: "Mahant Suresh Das",
    place: "Salasar Balaji Temple, Churu",
  },
  {
    quote:
      "The live darshan feature has been a blessing for elderly devotees who can't travel. Technology serving devotion beautifully.",
    name: "Acharya Vinod Ji",
    place: "ISKCON, Delhi",
  },
];

type Faq = { q: string; a?: string };

const faqsLeft: Faq[] = [
  {
    q: "How do I register my temple?",
    a: "Our platform allows full management of temple assets, schedules, darshan timings, online puja bookings, and direct communication channels with thousands of active devotees.",
  },
  { q: "Is temple registration free?" },
  { q: "How long does approval take?" },
  { q: "Can I manage multiple temples?" },
];

const faqsRight: Faq[] = [
  { q: "How do devotees find my temple?" },
  { q: "Can I offer live darshan?" },
  { q: "What payment methods are supported?" },
  { q: "How do I update temple timings?" },
];

export default function TempleDirectoryPage() {
  const [openFaq, setOpenFaq] = useState<string | null>("left-0");

  return (
    <>
      {/* Hero */}
      <section className="bg-cream px-6 py-16 lg:px-20 lg:py-20">
        <div className="relative mx-auto max-w-[1280px]">
          <div
            aria-hidden
            className="pointer-events-none absolute right-0 top-1/2 hidden size-[300px] -translate-y-1/2 opacity-[0.08] lg:block"
          >
            <Building2 className="size-full text-maroon" strokeWidth={0.5} />
          </div>

          <div className="flex max-w-[800px] flex-col items-start gap-5">
            <p className="text-sm font-semibold tracking-[2px] text-primary">
              TEMPLE DIRECTORY
            </p>
            <h1 className="font-serif text-4xl font-bold leading-[1.1] text-maroon sm:text-5xl lg:text-[56px] lg:leading-[62px]">
              <Say en={<>Find &amp; Register a <span className="text-primary">Temple</span></>} hi={<><span className="text-primary">{"मंदिर"}</span>{" खोजें और पंजीकृत करें"}</>} />
            </h1>
            <p className="text-base text-[#595656] sm:text-lg">
              Discover the perfect temple for darshan, book pujas, or register your
              temple on our growing spiritual platform.
            </p>
          </div>

        </div>
      </section>

      <ListingBrowser
        kinds={["temple"]}
        words={{
          plural: "Temples",
          searchPlaceholder: "Search by temple, deity or city...",
          emptyTitle: "Be the first temple listed",
          emptyText: "A temple registered on Shyam Jagat appears here, with its own page, once our team has approved the registration.",
          register: { href: "/signup?register=temple", label: "Register Your Temple" },
        }}
      />

      <AdSlot size="leaderboard" />

      {/* Temple Services */}
      <section className="bg-cream px-6 py-16 lg:px-20 lg:py-20">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center gap-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <p className="text-sm font-semibold uppercase tracking-[2px] text-primary">
              SUPPORTING DEVOTION
            </p>
            <h2 className="font-serif text-3xl font-semibold text-maroon sm:text-4xl">
              Temple Services
            </h2>
            <Ornament />
            <p className="max-w-[760px] text-base text-[#595656]">
              Everything you need to manage, discover, and connect with temples.
            </p>
          </div>

          <div className="cards-2 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => (
              <div
                key={service.title}
                className="flex flex-col items-center gap-5 rounded-[20px] bg-white p-8 text-center shadow-[0px_8px_10px_rgba(0,0,0,0.04)]"
              >
                <div className="flex size-[72px] items-center justify-center rounded-full bg-cream text-[32px]">
                  {service.emoji}
                </div>
                <h3 className="font-serif text-2xl font-semibold text-maroon">
                  {service.title}
                </h3>
                <p className="text-sm leading-[22px] text-[#595656]">{service.desc}</p>
                <Link href={service.href} className="flex items-center gap-1.5 text-sm font-semibold text-primary">
                  Learn More <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <AdSlot size="rectangle" />

      {/* How It Works */}
      <section className="bg-white px-6 py-16 lg:px-20 lg:py-20">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center gap-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <p className="text-sm font-semibold uppercase tracking-[2px] text-primary">
              SIMPLE PROCESS
            </p>
            <h2 className="font-serif text-3xl font-semibold text-maroon sm:text-4xl">
              Register Your Temple in 3 Steps
            </h2>
            <Ornament />
            <p className="text-base text-[#595656]">
              Simple, free, and takes less than 5 minutes.
            </p>
          </div>

          <div className="flex w-full flex-col items-stretch gap-4 lg:flex-row lg:items-center">
            {steps.map((step, i) => (
              <div key={step.number} className="flex flex-1 items-center gap-4">
                <div className="flex flex-1 flex-col items-center gap-4 rounded-[20px] bg-cream p-8 text-center">
                  <div className="flex size-14 items-center justify-center rounded-full bg-maroon text-lg font-bold text-white">
                    {step.number}
                  </div>
                  <h3 className="font-serif text-[22px] font-semibold text-maroon">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-5 text-[#595656]">{step.desc}</p>
                </div>
                {i < steps.length - 1 && (
                  <ArrowRight className="hidden h-5 w-10 shrink-0 text-primary lg:block" />
                )}
              </div>
            ))}
          </div>

          <Link
            href="/signup?register=temple"
            className="flex items-center gap-2 rounded-full bg-primary px-8 py-4 text-base font-bold text-white shadow-[0px_10px_10px_rgba(232,119,34,0.2)] transition hover:bg-primary-dark"
          >
            Register Your Temple Now <ArrowRight className="h-[18px] w-[18px]" />
          </Link>
        </div>
      </section>

      {/* Blog */}
      <section className="bg-cream px-6 py-16 lg:px-20 lg:py-20">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[2px] text-primary">
                UPDATES &amp; BLOG
              </p>
              <h2 className="mt-4 font-serif text-3xl font-semibold text-maroon sm:text-4xl">
                Latest from the Community
              </h2>
              <Ornament className="mt-4" />
            </div>
            <Link href="/blog" className="flex shrink-0 items-center gap-1.5 text-base font-semibold text-primary">
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="cards-2 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {blogPosts.map((post) => (
              <div
                key={post.title}
                className="overflow-hidden rounded-2xl bg-white shadow-[0px_8px_16px_rgba(0,0,0,0.03)]"
              >
                <div className="relative h-[200px] w-full">
                  <Image
                    src={post.image}
                    alt={post.title}
                    fill
                    className="object-cover"
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  />
                  <span className="absolute left-4 top-4 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white">
                    {post.date}
                  </span>
                </div>
                <div className="flex flex-col gap-3 p-6">
                  <p className="text-xs font-semibold uppercase text-primary">{post.tag}</p>
                  <h3 className="font-serif text-xl font-bold text-maroon">{post.title}</h3>
                  <p className="text-sm leading-[22px] text-[#595656]">{post.desc}</p>
                  <Link href="/blog" className="flex items-center gap-1.5 pt-2 text-sm font-semibold text-primary">
                    Read More <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-white px-6 py-16 lg:px-20 lg:py-20">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center gap-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <p className="text-sm font-semibold uppercase tracking-[2px] text-primary">
              REVIEWS
            </p>
            <h2 className="font-serif text-3xl font-semibold text-maroon sm:text-4xl">
              What Temple Administrators Say
            </h2>
            <Ornament />
          </div>

          <div className="cards-2 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((t) => (
              <div key={t.name} className="flex flex-col gap-4 rounded-[20px] bg-cream p-8">
                <p className="font-serif text-5xl font-bold leading-5 text-primary/30">&ldquo;</p>
                <p className="text-[15px] italic leading-6 text-[#595656]">{t.quote}</p>
                <div className="flex gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-primary text-primary" />
                  ))}
                </div>
                <div>
                  <p className="font-serif text-lg font-bold text-maroon">{t.name}</p>
                  <p className="text-[13px] text-[#8c8c8c]">{t.place}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-cream px-6 py-16 lg:px-20 lg:py-20">
        <div className="mx-auto flex max-w-[1000px] flex-col items-center gap-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <p className="text-sm font-semibold uppercase tracking-[2px] text-primary">
              HAVE QUESTIONS?
            </p>
            <h2 className="font-serif text-3xl font-semibold text-maroon sm:text-4xl">
              Frequently Asked Questions
            </h2>
            <Ornament />
          </div>

          <div className="grid w-full gap-6 sm:grid-cols-2">
            {[faqsLeft, faqsRight].map((column, colIdx) => (
              <div key={colIdx} className="flex flex-col gap-4">
                {column.map((faq, i) => {
                  const key = `${colIdx === 0 ? "left" : "right"}-${i}`;
                  const isOpen = openFaq === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : key)}
                      className="flex flex-col gap-3 rounded-xl border border-[rgba(212,175,55,0.25)] bg-white p-5 text-left"
                    >
                      <div className="flex w-full items-center justify-between gap-4">
                        <p className="text-[16px] font-bold text-maroon">{faq.q}</p>
                        <span className="shrink-0 text-xl font-bold text-maroon">
                          {isOpen ? "−" : "›"}
                        </span>
                      </div>
                      {isOpen && faq.a && (
                        <p className="text-sm leading-[22px] text-[#595656]">{faq.a}</p>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      <AdSlot size="banner" />

      {/* CTA */}
      <section className="relative overflow-hidden bg-cream-light px-6 py-16 lg:px-20 lg:py-20">
        
        <div className="relative mx-auto flex max-w-[850px] flex-col items-center gap-8 text-center">
          <div className="flex flex-col  items-center gap-4">
            <h2 className="font-serif text-[32px] font-bold text-maroon sm:text-[44px]">
              Ready to Bring Your Temple Online?
            </h2>
            <p className="text-base text-[#595656]">
              Join the temples connecting with devotees through Shyam Jagat.
            </p>
          </div>
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <Link
              href="/signup?register=temple"
              className="rounded-lg bg-primary px-7 py-3.5 text-base font-semibold text-white transition hover:bg-primary-dark"
            >
              Register Your Temple
            </Link>
            <Link
              href="/contact"
              className="rounded-lg border border-maroon px-7 py-3.5 text-base font-semibold text-maroon transition hover:bg-maroon hover:text-white"
            >
              Contact Our Team
            </Link>
          </div>
          <p className="text-[13px] text-[#8c8c8c]">
            {"Questions? Call "}
            <a href={telHref(CONTACT.phone)} className="hover:text-[#e47105] hover:underline">{CONTACT.phone}</a>
            {" • "}
            <a href={`mailto:${CONTACT.email}`} className="hover:text-[#e47105] hover:underline">{CONTACT.email}</a>
          </p>
        </div>
      </section>
    </>
  );
}
