"use client";
import Ornament from "@/components/ui/Ornament";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  MapPin,
  Clock,
  Car,
  Building2,
  Target, Flame, Flower2, HeartHandshake, HandHeart, Sun, Scale, HandHelping } from "lucide-react";
import { NumberTile } from "@/components/ui/ArtCard";
import AdSlot from "@/components/ui/AdSlot";
import SourceNote from "@/components/ui/SourceNote";
import BhajanPlayer, { type Bhajan } from "@/components/baba-shyam/BhajanPlayer";
import WisdomCarousel, { type Wisdom } from "@/components/baba-shyam/WisdomCarousel";
import RitualsTimeline from "@/components/baba-shyam/RitualsTimeline";
import { KHATU } from "@/lib/data/khatuReference";

const wisdomQuotes = [
  "जो सच्चे मन से बाबा श्याम को याद करता है, बाबा उसकी पुकार सुनते हैं।",
  "जो शरण में आया, उसे मेरा आसरा मिला।",
];

/** The sayings that turn by themselves in "Words of Divine Wisdom". */
const WISDOM: Wisdom[] = [
  { text: "Where devotion resides, blessings follow.", by: "Devotional saying" },
  { text: "जो सच्चे मन से बाबा श्याम को याद करता है, बाबा उसकी पुकार सुनते हैं।", by: "Devotional saying", hindi: true },
  { text: "हारे का सहारा, बाबा श्याम हमारा।", by: "The devotees' cry", hindi: true },
  { text: "जो शरण में आया, उसे मेरा आसरा मिला।", by: "Devotional saying", hindi: true },
  { text: "True devotion is shown in selfless service.", by: "Teaching of Baba Shyam" },
];

/** Each bhajan plays from the artist's own (or the label's) channel on YouTube. */
const BHAJANS: Bhajan[] = [
  { title: "Gajab Mere Khatu Wale", hindi: "ग़ज़ब मेरे खाटू वाले", artist: "Kanhiya Mittal", youtubeId: "2RgwkOoG3R8", channel: "Kanhiya Mittal Entertainments" },
  { title: "Kuch To Hai Sarkar Teri", hindi: "कुछ तो है सरकार तेरी सरकारी में", artist: "Sanjay Mittal", youtubeId: "mnxbQAym4G8", channel: "Saawariya" },
  { title: "Shyam Charno Mein De Do Thikana", hindi: "श्याम चरणों में दे दो ठिकाना", artist: "Lakhbir Singh Lakkha", youtubeId: "hYQ1kM9LJbg", channel: "JMD Bhakti Sagar" },
];

export default function BabaShyamPage() {
  const [activeFilter, setActiveFilter] = useState("all");

  const journey = [
    {
      title: "Birth and Childhood",
      image: "/images/baba-shyam/timeline/1-birth.png", width: 1344, height: 768,
      desc: "Barbarik was the son of Ghatotkacha and Mother Maurvi (Morvi) and the grandson of the mighty Bhima. From childhood, he possessed extraordinary courage, valour, and remarkable martial skills. He received his education in warfare and Dharma from his mother.",
    },
    {
      title: "Penance and Divine Grace",
      image: "/images/baba-shyam/timeline/2-training-shiva.png", width: 1344, height: 768,
      desc: "Barbarik worshipped the deities with immense faith and devotion. According to the Skanda Purana, he performed spiritual penance at Gupta Kshetra, located at the Mahisagar Sangam in Gujarat, where he attained divine powers.",
    },
    {
      title: "The Three Infallible Arrows",
      image: "/images/baba-shyam/timeline/3-three-arrows.png", width: 1344, height: 768,
      desc: "According to popular religious beliefs, Barbarik received three infallible arrows through the grace of Lord Shiva, with which he was capable of ending an entire war single-handedly. For this reason, he became renowned as ‘Teen Baandhari’ (the bearer of three arrows).",
    },
    {
      title: "Journey Towards Kurukshetra",
      image: "/images/baba-shyam/timeline/4-meeting-krishna.png", width: 1344, height: 768,
      desc: "Upon receiving news of the Mahabharata war, Barbarik set out towards Kurukshetra, riding his blue horse. He promised his mother that he would always support the losing side in the war.",
    },
    {
      title: "Meeting Lord Krishna and the Sacred Sacrifice",
      image: "/images/baba-shyam/timeline/5-supreme-sacrifice.png", width: 1024, height: 1024,
      desc: "Near the battlefield of Kurukshetra, Lord Krishna disguised himself as a Brahmin and tested Barbarik’s strength and determination. According to local religious beliefs, Barbarik willingly offered his head in the present-day Sisla village of Kaithal district, Haryana. This supreme sacrifice earned him the name ‘Sheesh Ke Dani’ (the giver of his head).",
    },
    {
      title: "Witness of the Mahabharata War",
      image: "/images/baba-shyam/timeline/6-witness-mahabharata.png", width: 1024, height: 1024,
      desc: "To fulfil Barbarik’s wish, Lord Krishna placed his head at an elevated location near the battlefield. According to local beliefs, this sacred place is Chakra Tirth, located in Serhada village of Kaithal district, Haryana, from where he witnessed the entire 18-day Mahabharata war.",
    },
    {
      title: "Baba Shyam – The Revered Deity of Kaliyuga",
      image: "/images/baba-shyam/timeline/7-blessed-baba-shyam.png", width: 1024, height: 1024,
      desc: "Pleased by Barbarik’s unparalleled selflessness, supreme sacrifice, and unwavering devotion, Lord Krishna blessed him to be worshipped in his own name, ‘Shyam’, in Kaliyuga. According to religious beliefs, his sacred head later manifested in Khatu village, in the Sikar district of Rajasthan, where he is worshipped today as Baba Khatu Shyam.",
    },
  ];

  const teachings = [
    { icon: Flame, tone: "#c2570c", title: "Faith", desc: "Unwavering belief in the divine, even in the darkest of times." },
    { icon: Flower2, tone: "#9b2335", title: "Humility", desc: "True greatness lies in surrender and humbleness before the divine." },
    { icon: HeartHandshake, tone: "#a16207", title: "Sacrifice", desc: "The highest form of devotion is selfless sacrifice for a greater good." },
    { icon: HandHeart, tone: "#0f766e", title: "Compassion", desc: "Baba Shyam teaches us to show kindness to all beings, regardless of status." },
    { icon: Sun, tone: "#3b4a9e", title: "Truth", desc: "Standing for what is right, even when it is the harder path to take." },
    { icon: Scale, tone: "#2f6b3a", title: "Equality", desc: "He blesses the poor and rich alike, seeing no difference among true devotees." },
    { icon: HandHelping, tone: "#8b1d2c", title: "Seva", desc: "Selfless service to others is the truest form of worship." },
  ];

  const testimonials = [
    { quote: "“When all hope seemed lost, I turned to Baba Shyam. My prayers were answered in ways I never imagined possible. His blessings changed my life forever.”", name: "Meera Devi, Jaipur" },
    { quote: "“I have witnessed countless miracles through my devotion to Baba Shyam. He truly is the saviour of the hopeless and the answerer of every true prayer.”", name: "Rajesh Sharma, Delhi" },
    { quote: "“Baba Shyam's grace helped my family through our darkest hour. Our faith in him has only grown stronger with each passing year.”", name: "Anita Singh, Mumbai" },
  ];

  const miracleStats = [
    { value: "Millions", label: "Devotees every year" },
    { value: `${KHATU.history.firstTempleYear} CE`, label: "First temple, by tradition" },
    { value: `${KHATU.distances.ringas} km`, label: "Nishan Yatra walk from Ringas" },
    { value: String(KHATU.aartiCount), label: "Aartis every day" },
  ];

  const festivals = [
    { image: "/images/baba-shyam/festivals/falgun-mela.png", title: "Falgun Mela", when: "February – March (Phalguna)", desc: "The grandest celebration: millions of devotees come, many of them walking the Nishan Yatra from Ringas, over several days." },
    { image: "/images/baba-shyam/festivals/janmashtami.png", title: "Janmashtami", when: "August – September", desc: "Celebrating Lord Krishna's birth with festivities and prayers, for the one who carries Krishna's own name." },
    { image: "/images/baba-shyam/festivals/ekadashi.png", title: "Ekadashi", when: "Twice every month", desc: "A special day for Baba Shyam: devotees fast, pray and travel to Khatushyamji, seeking his blessings." },
    { image: "/images/baba-shyam/festivals/bhajan-sandhya.png", title: "Bhajan Sandhya", when: "At satsang and jagran", desc: "Evenings and all-night gatherings of devotional music, filled with soulful hymns and prayers." },
    { image: "/images/baba-shyam/festivals/shyam-katha.png", title: "Shyam Katha", when: "As devotees gather", desc: "Storytelling sessions narrating the divine tales and teachings of Baba Shyam." },
  ];


  const galleryFilters = [
    { key: "all", label: "All" },
    { key: "Temple", label: "Temple" },
    { key: "Devotees", label: "Devotees" },
    { key: "Aarti", label: "Aarti" },
    { key: "Decorations", label: "Decorations" },
    { key: "Festivals", label: "Festivals" },
    { key: "Annadan", label: "Annadan" },
  ];

  const galleryItems = [
    { image: "/images/baba-shyam/gallery/aarti-hall.png", category: "Aarti", height: "h-[140px] sm:h-[260px]" },
    { image: "/images/baba-shyam/gallery/family-blessing.png", category: "Devotees", height: "h-[220px] sm:h-[400px]" },
    { image: "/images/baba-shyam/gallery/annadan-queue.png", category: "Annadan", height: "h-[220px] sm:h-[400px]" },
    { image: "/images/baba-shyam/gallery/temple-courtyard.png", category: "Temple", height: "h-[140px] sm:h-[260px]" },
    { image: "/images/baba-shyam/gallery/diya-evening.png", category: "Festivals", height: "h-[140px] sm:h-[260px]" },
    { image: "/images/baba-shyam/gallery/decorations.png", category: "Decorations", height: "h-[220px] sm:h-[400px]" },
  ];

  const visitFacts = [
    { icon: MapPin, label: "Location", value: KHATU.place },
    { icon: Clock, label: "Timings", value: "Darshan follows the aarti timetable, which differs in winter and summer (see Daily Temple Rituals)" },
    { icon: Car, label: "Getting there", value: `About ${KHATU.distances.jaipur} km from Jaipur and ${KHATU.distances.sikar} km from Sikar. Nearest station: ${KHATU.nearest.railway} (about ${KHATU.distances.ringas} km); nearest airport: ${KHATU.nearest.airport}` },
    { icon: Building2, label: "Where to stay", value: "Dharamshalas and hotels near the temple (see our Dharamshala directory)" },
    { icon: Target, label: "Nearby", value: "Shyam Kund, the sacred pond beside the temple" },
  ];

  const visibleGallery =
    activeFilter === "all"
      ? galleryItems
      : galleryItems.filter((item) => item.category === activeFilter);

  return (
    <>
      {/* HERO */}
      <section className="relative -mt-[112px] flex min-h-[678px] w-full items-center overflow-hidden pt-[112px]">
        {/* On a computer the whole temple front is seen on the right, from "जय श्री श्याम" down to the sanctum door, fading into
            a light, warm cream behind the words. On a phone it sits softly behind them. */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#fffaf2] via-[#fdf0dc] to-[#f7dcb6]" />
        <div aria-hidden className="pointer-events-none absolute -left-32 top-24 h-[420px] w-[420px] rounded-full bg-[#ffcf8a]/35 blur-3xl" />
        <div className="absolute inset-0 lg:inset-auto lg:bottom-0 lg:right-0 lg:top-[112px] lg:aspect-[1200/896] lg:[mask-image:linear-gradient(90deg,transparent,#000_30%)] lg:[-webkit-mask-image:linear-gradient(90deg,transparent,#000_30%)]">
          <Image
            src="/images/baba-shyam/hero-temple.webp"
            alt="The silver front of the Khatu Shyam temple, with Jai Shri Shyam in flowers above the sanctum door"
            fill
            priority
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="object-cover object-[50%_30%] lg:object-contain"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#fffaf2]/90 via-[#fdf0dc]/85 to-[#fdf0dc]/70 lg:hidden" />
        <div className="relative w-full max-w-[1440px] mx-auto flex flex-col gap-8 px-6 py-16 lg:px-[100px]">
          <h1 className="max-w-xl font-serif text-4xl text-balance font-bold leading-[1.05] text-[#4a0e0e] lg:text-[72px]">
            {"The Divine Legacy of Baba Shyam"}
          </h1>
          <p className="max-w-xl text-balance md:text-xl italic leading-relaxed text-[#7a3b1d]">
            {"“Sachche dil se jo yaad kare, Baba Shyam uski sunte hain.”"}
          </p>
          <div className="flex flex-wrap gap-5">
            <Link
              href="#journey"
              className="rounded-lg bg-[#e87722] p-4 md:px-8 md:py-3.5 text-sm md:text-base font-semibold text-white shadow-[0_10px_24px_rgba(232,119,34,0.3)] transition-opacity hover:opacity-90"
            >
              {"Explore His Journey"}
            </Link>
            <Link
              href="/temple-directory"
              className="rounded-lg border border-[#6b1f1f]/60 bg-white/60 p-4 md:px-8 md:py-3.5 text-sm md:text-base font-semibold text-[#6b1f1f] transition-colors hover:bg-white"
            >
              {"Visit Khatu Temple"}
            </Link>
          </div>
        </div>
      </section>

      {/* AD - LEADERBOARD */}
      <AdSlot size="leaderboard" />

      {/* THE DIVINE STORY */}
      <section className="bg-[#fdf6ec] px-6 py-16 lg:px-[100px] lg:py-[120px]">
        <div className="mx-auto grid max-w-[1200px] gap-8 sm:gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:items-start lg:gap-16">
          {/* the painting keeps its shape, starts level with the heading and stays beside the text while it is read */}
          <div className="mx-auto w-full max-w-[480px] rounded-3xl border-[6px] border-[#d4a017] bg-white p-2.5 sm:border-8 sm:p-3 lg:sticky lg:top-32 lg:max-w-none">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl">
              <Image
                src="/images/baba-shyam/divine-story.png"
                alt="Traditional painting of Khatu Shyam Ji"
                fill
                sizes="(min-width: 1024px) 520px, 480px"
                className="object-cover"
              />
            </div>
          </div>
          <div className="flex min-w-0 flex-col items-start gap-6 sm:gap-8">
            <span className="text-4xl">⚛</span>
            <div className="flex flex-col gap-4">
              <h2 className="font-serif text-4xl font-bold leading-[1.1] text-[#6b1f1f] lg:text-[48px]">
                {"The Divine Story of Khatu Shyam Ji"}
              </h2>
              <Ornament />
            </div>
            <div className="flex flex-col gap-5 text-base leading-[1.8] text-[#6b4f4f]">
              <p>{"Khatu Shyam Ji, reverently worshipped as Baba Shyam, is the divine form of Barbarik, the grandson of Bhima, the great warrior of the Mahabharata, and the son of Ghatotkacha. Pleased by Barbarik’s unparalleled sacrifice and selflessness, Lord Krishna blessed him to be worshipped in his own name, ‘Shyam’, in Kaliyuga. Revered as ‘Haare Ka Sahara’ (the support of the defeated), Baba Shyam is a symbol of hope and faith for those who are suffering, helpless, and disheartened."}</p>
              <p>{"His sacred temple, located in Khatu Dham in the Sikar district of Rajasthan, becomes a centre of faith for millions of devotees every year. Devotees visit with deep faith and devotion to seek the divine darshan and blessings of Baba Shyam. It is believed that Baba Shyam listens to every sincere prayer and provides strength and support to his devotees during difficult times."}</p>
              <p>{"The divine story of Baba Shyam is a symbol of supreme selflessness, unparalleled sacrifice, unwavering faith, and boundless compassion. It continues to inspire generations of devotees across the world to follow the path of devotion, love, and humanity"}</p>
            </div>
            {/* <div className="grid w-full grid-cols-3 gap-2 text-center text-white sm:gap-6">
              {[
                { value: "Millions", label: "Devotees every year" },
                { value: `${KHATU.history.firstTempleYear} CE`, label: "First temple, by tradition" },
                { value: String(KHATU.aartiCount), label: "Aartis every day" },
              ].map((stat) => (
                <div key={stat.label} className="flex min-w-0 flex-col gap-1 rounded-xl bg-[#e47105] px-2 py-4 sm:p-5">
                  <p className="break-words font-serif text-lg font-bold sm:text-[28px]">{stat.value}</p>
                  <p className="break-words text-[11px] font-medium uppercase sm:text-xs">{stat.label}</p>
                </div>
              ))}
            </div> */}
            <SourceNote />
          </div>
        </div>
      </section>

      {/* THE SACRED HISTORY */}
      <section className="bg-maroon px-6 py-16 lg:px-[100px] lg:py-[120px]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-16">
          <div className="flex flex-col items-center gap-4">
            <h2 className="font-serif text-4xl font-bold leading-[1.1] text-white lg:text-[48px]">
              {"The Sacred History"}
            </h2>
            <Ornament />
          </div>
          <div className="mx-auto grid w-full max-w-[720px] gap-8 sm:gap-10 lg:max-w-[1200px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start lg:gap-14">
            {/* the painting keeps its shape on every screen, and stays beside the text while it is read on a computer */}
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border-4 border-[#d4a017]/40 shadow-[0_20px_50px_rgba(0,0,0,0.35)] lg:sticky lg:top-32 lg:aspect-[4/5]">
              <Image
                src="/images/baba-shyam/sacred-history.png"
                alt="Painting of Lord Krishna blessing Barbarika"
                fill
                sizes="(min-width: 1024px) 560px, (min-width: 640px) 720px, 100vw"
                className="object-cover"
              />
            </div>
            <div className="flex min-w-0 flex-col gap-6">
              <div className="flex flex-col gap-4 text-[15px] leading-[1.75] text-[#f5f1e8] sm:text-base">
                <p>{"Barbarika was the son of Ghatotkacha and Maurvi (Morvi), and the grandson of Bhima, one of the five Pandavas. From a young age he showed extraordinary courage. He learnt the art of war from his mother and prayed to Lord Shiva with deep devotion."}</p>
                <p>{"By tradition he held three infallible arrows, a divine boon, with which a single warrior could end a whole war. With this power, Barbarika vowed to fight for the weaker side in any battle, so that fairness would be kept."}</p>
                <p>{"When the Mahabharata war approached, Lord Krishna tested Barbarika's resolve. Understanding that Barbarika's power alone could end the war in a single day, Krishna asked for his head as alms, disguised as a Brahmin."}</p>
                <p>{"Barbarika recognised Krishna's true form and offered his head willingly, asking only that he might see the war. His head was placed on a hill, from where he watched the whole battle. Pleased with his devotion, Krishna blessed him to be worshipped in Kalyug under the name Shyam."}</p>
              </div>
              <div className="rounded-xl border border-[#d4a017] bg-white/[0.04] p-5 sm:p-8">
                <p className="font-serif text-lg italic sm:text-xl leading-relaxed text-[#d4a017]">
                  {"“In Kalyug you will be worshipped by my own name, Shyam, and you will be the support of those who have lost.”"} — Lord Krishna, as the tradition tells it
                </p>
              </div>
              <SourceNote tone="dark" />
            </div>
          </div>
        </div>
      </section>

      {/* AD - MEDIUM RECTANGLE */}
      <AdSlot size="rectangle" />

      {/* THE DIVINE JOURNEY TIMELINE */}
      <section id="journey" className="flex scroll-mt-[112px] flex-col items-center bg-[#fdf6ec] pt-20">
        <div className="flex flex-col items-center gap-3 px-6 pb-16 text-center lg:px-[100px]">
          <h2 className="font-serif text-4xl font-bold leading-[1.1] text-[#6b1f1f] lg:text-[52px]">
            {"The Divine Journey of Barbarik"}
          </h2>
          <div className="h-2 w-36 rounded-full bg-[#e47105]" />
          <p className="max-w-[700px] text-base leading-relaxed text-[#7a5c3a]">
            {"A sacred journey from a mighty warrior to Baba Shyam, the revered deity of Kaliyuga."}
          </p>
        </div>

        <ol className="relative w-full max-w-[1000px] px-4 pb-14 sm:px-6 lg:px-0 lg:pb-20">
          {/* the thread that joins the stages: down the left on a phone, down the middle on a computer */}
          <span aria-hidden className="absolute bottom-14 left-[35px] top-2 w-0.5 bg-gradient-to-b from-[#d4a017]/70 via-[#d4a017]/50 to-[#d4a017]/10 sm:left-[51px] lg:bottom-20 lg:left-1/2 lg:-translate-x-1/2" />
          {journey.map((item, i) => {
            const left = i % 2 === 0;
            const step = String(i + 1).padStart(2, "0");
            return (
              <li key={item.title} className="relative flex gap-4 pb-5 last:pb-0 sm:gap-6 sm:pb-7 lg:grid lg:grid-cols-[1fr_88px_1fr] lg:gap-0 lg:pb-8">
                <div className={`hidden lg:block ${left ? "lg:order-3" : "lg:order-1"}`} />
                <div className="relative z-10 flex shrink-0 justify-center lg:order-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-[#d4a017] bg-maroon font-serif text-[15px] font-bold text-[#f6dc8c] shadow-[0_0_0_5px_#fdf6ec] sm:h-14 sm:w-14 sm:text-lg">
                    {step}
                  </span>
                </div>
                <div
                  className={`relative min-w-0 flex-1 overflow-hidden rounded-2xl border border-[#d4a017]/30 bg-white p-4 shadow-[0_10px_24px_rgba(107,31,31,0.07)] sm:p-6 ${
                    left ? "lg:order-1 lg:mr-2 lg:text-right" : "lg:order-3 lg:ml-2"
                  }`}
                >
                  {/* each picture at its own shape (some are wide, some square), so nothing is cut off */}
                  <div className="-mx-4 -mt-4 mb-4 overflow-hidden rounded-t-2xl bg-[#fdf6ec] sm:-mx-6 sm:-mt-6 sm:mb-5">
                    <Image
                      src={item.image}
                      alt={item.title}
                      width={item.width}
                      height={item.height}
                      sizes="(min-width: 1024px) 456px, (min-width: 640px) 560px, 90vw"
                      className="block h-auto w-full"
                    />
                  </div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#e47105]">{`Stage ${step}`}</p>
                  <h3 className="mt-1 font-serif text-[17px] font-bold leading-snug text-[#6b1f1f] sm:text-[22px]">{item.title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#6b4f4f] sm:text-[15px]">{item.desc}</p>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="flex w-full flex-col items-center gap-4 bg-maroon px-6 py-16 lg:px-[100px]">
          <div className="h-1.5 w-[190px] rounded-full bg-[#d4a017]/50" />
          <p className="text-center font-serif text-3xl font-bold text-[#d4a017]">
            {"Faith. Devotion. Sacrifice. Blessings."}
          </p>
          <p className="text-center font-serif text-2xl font-bold tracking-[2px] text-[#f5edd8]">
            {"Jai Shree Shyam!"}
          </p>
          <div className="h-1.5 w-[190px] rounded-full bg-[#d4a017]/50" />
        </div>
      </section>

      {/* TEACHINGS */}
      <section className="bg-[#fdf6ec] px-6 py-16 lg:px-[100px] lg:py-[120px]">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-16">
          <div className="flex flex-col items-center gap-4 text-center">
            <h2 className="font-serif text-4xl font-bold leading-[1.1] text-[#6b1f1f] lg:text-[48px]">
              {"Teachings of Baba Shyam"}
            </h2>
            <Ornament />
            <p className="max-w-[600px] text-lg text-[#6b4f4f]">
              {"Timeless wisdom for a devoted life"}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 sm:gap-6">
            {teachings.map((item, i) => (
              <NumberTile key={item.title} n={i + 1} icon={item.icon} tone={item.tone} title={item.title} className="w-[calc(50%-6px)] sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)]">
                {item.desc}
              </NumberTile>
            ))}
          </div>
        </div>
      </section>

      {/* THE DIVINE ABODE */}
      <section className="bg-white px-6 py-16 lg:px-[100px] lg:py-[120px]">
        <div className="mx-auto grid max-w-[1200px] gap-8 sm:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-16">
          <div className="mx-auto flex w-full max-w-[640px] flex-col gap-3 sm:gap-6 lg:sticky lg:top-32 lg:max-w-none">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl">
              <Image
                src="/images/baba-shyam/abode/main.png"
                alt="Khatu Shyam temple at sunset"
                fill
                sizes="(min-width: 1024px) 580px, 100vw"
                className="object-cover"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-6">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                <Image
                  src="/images/baba-shyam/abode/mela.png"
                  alt="Falgun Mela crowd"
                  fill
                  sizes="(min-width: 1024px) 290px, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                <Image
                  src="/images/baba-shyam/abode/evening.png"
                  alt="Temple illuminated in the evening"
                  fill
                  sizes="(min-width: 1024px) 290px, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-6 sm:gap-8">
            <span className="w-fit rounded border border-[#e87722] px-4 py-2 text-xs font-bold uppercase text-[#e87722]">
              {"Sacred Pilgrimage"}
            </span>
            <div className="flex flex-col gap-4">
              <h2 className="font-serif text-4xl font-bold leading-[1.1] text-[#6b1f1f] lg:text-[48px]">
                {"The Divine Abode of Khatu Shyam Ji"}
              </h2>
              <Ornament />
            </div>
            <div className="flex flex-col gap-5 text-base leading-[1.8] text-[#6b4f4f]">
              <p>{"The Khatu Shyam Ji temple, in the small town of Khatu in Sikar district, Rajasthan, is one of the most revered pilgrimage sites in India, drawing devotees from every corner of the country and beyond. By tradition the first temple was built in 1027 CE, at the place where Baba Shyam's head is said to have been found, near what is now Shyam Kund."}</p>
              <p>{"The temple complex, with its intricate architecture and serene atmosphere, offers a spiritual sanctuary where devotees come to seek blessings, fulfill vows, and experience the divine presence of Baba Shyam."}</p>
              <p>{"Every year, especially during the Falgun Mela, the temple witnesses an extraordinary gathering of devotees, each carrying their own story of faith, hope, and gratitude toward Baba Shyam."}</p>
            </div>
            <div className="flex flex-col gap-3">
              {["📍 Khatushyamji, Sikar, Rajasthan", "🕐 Darshan follows the aarti timetable", "🎪 Falgun Mela, every Phalguna"].map((chip) => (
                <span key={chip} className="w-fit rounded-lg bg-[#fdf6ec] px-5 py-3 text-[15px] font-semibold text-[#6b1f1f]">
                  {chip}
                </span>
              ))}
            </div>
            <SourceNote />
          </div>
        </div>
      </section>

      {/* AD - LARGE BANNER */}
      <AdSlot size="banner" cta={"Explore"} />

      {/* MIRACLES & DIVINE BLESSINGS */}
      <section className="bg-maroon px-6 py-16 lg:px-[100px] lg:py-[120px]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-16">
          <div className="flex flex-col items-center gap-4 text-center">
            <h2 className="font-serif text-4xl font-bold leading-[1.1] text-white lg:text-[48px]">
              {"Miracles & Divine Blessings"}
            </h2>
            <Ornament />
            <p className="text-lg italic text-[#f5f1e8]">{"Stories of faith from devotees whose prayers were answered"}</p>
          </div>
          <div className="grid gap-8 lg:grid-cols-3">
            {testimonials.map((item) => (
              <div
                key={item.name}
                className="flex flex-col gap-6 rounded-3xl border border-[#d4af37]/25 bg-white/5 p-10"
              >
                <p className="text-[80px] leading-[0.1] text-[#d4a017] opacity-30">&ldquo;</p>
                <p className="text-lg italic leading-relaxed text-white">&ldquo;{item.quote}&rdquo;</p>
                <div className="flex items-center gap-3">
                  <span className="h-px w-5 bg-[#d4a017]" />
                  <p className="text-sm font-semibold uppercase text-[#d4a017]">{item.name}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-5 rounded-3xl bg-white/[0.03] p-5 sm:gap-8 sm:p-10 lg:grid-cols-4">
            {miracleStats.map((s) => (
              <div key={s.label} className="flex flex-col items-center gap-2 text-center">
                <p className="font-serif text-4xl font-bold text-[#d4a017]">{s.value}</p>
                <p className="text-[13px] uppercase text-[#f5f1e8]/70">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FESTIVALS & CELEBRATIONS */}
      <section className="bg-white px-6 py-16 lg:px-[100px] lg:py-[120px]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-16">
          <div className="flex flex-col items-center gap-4 text-center">
            <h2 className="font-serif text-4xl font-bold leading-[1.1] text-[#6b1f1f] lg:text-[48px]">
              {"Festivals & Celebrations"}
            </h2>
            <Ornament />
          </div>
          <div className="cards-2 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {festivals.map((f) => (
              <div
                key={f.title}
                className="flex flex-col gap-4 rounded-xl border-t-4 border-[#d4af37]/25 bg-[#fdf6ec] p-6"
              >
                <div className="relative h-40 w-full overflow-hidden rounded-lg">
                  <Image
                    src={f.image}
                    alt={f.title}
                    fill
                    sizes="(min-width: 1024px) 20vw, 50vw"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <p className="font-serif text-2xl font-bold text-[#6b1f1f]">{f.title}</p>
                  <p className="text-xs font-semibold uppercase text-[#e87722]">{f.when}</p>
                  <p className="text-sm leading-relaxed text-[#6b4f4f]">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DAILY TEMPLE RITUALS */}
      <section className="bg-[#fdf6ec] px-6 py-16 lg:px-[100px] lg:py-[120px]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-20">
          <div className="flex flex-col items-center gap-4 text-center">
            <h2 className="font-serif text-4xl font-bold leading-[1.1] text-[#6b1f1f] lg:text-[48px]">
              {"Daily Temple Rituals"}
            </h2>
            <Ornament />
            <p className="max-w-[600px] text-lg text-[#6b4f4f]">
              {"The five aartis of every day at Shri Shyam Mandir, Khatushyamji, with their winter and summer times"}
            </p>
          </div>
          <RitualsTimeline />
          <SourceNote className="text-center" />
        </div>
      </section>

      {/* AD - MEDIUM RECTANGLE */}
      <AdSlot size="rectangle" />

      {/* BHAJANS & SPIRITUAL WISDOM */}
      <section className="bg-maroon px-6 py-16 lg:px-[100px] lg:py-[120px]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-16">
          <div className="flex flex-col items-center gap-4 text-center">
            <h2 className="font-serif text-4xl font-bold leading-[1.1] text-white lg:text-[48px]">
              {"Bhajans & Spiritual Wisdom"}
            </h2>
            <Ornament />
          </div>
          <BhajanPlayer bhajans={BHAJANS} />
          <p className="-mt-8 text-center text-xs text-white/45">{"Press play to listen. Each bhajan plays from the singer's own channel on YouTube."}</p>
          <div className="grid gap-6 lg:grid-cols-2">
            {wisdomQuotes.map((q) => (
              <div
                key={q}
                className="flex items-center justify-center rounded-2xl border border-[#d4a017] bg-white/[0.02] p-12"
              >
                <p className="text-center font-serif text-3xl italic text-[#f5f1e8]">&quot;{q}&quot;</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DIVINE MOMENTS GALLERY */}
      <section className="bg-white px-6 py-16 lg:px-[100px] lg:py-[120px]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-16">
          <div className="flex flex-col items-center gap-4 text-center">
            <h2 className="font-serif text-4xl font-bold leading-[1.1] text-[#6b1f1f] lg:text-[48px]">
              {"Divine Moments Gallery"}
            </h2>
            <Ornament />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {galleryFilters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={() => setActiveFilter(filter.key)}
                className={
                  filter.key === activeFilter
                    ? "rounded-full bg-[#e87722] px-5 py-2.5 text-sm font-semibold text-white"
                    : "rounded-full bg-[#fdf6ec] px-5 py-2.5 text-sm font-semibold text-[#6b1f1f] transition-colors hover:bg-[#f3e6cf]"
                }
              >
                {filter.label}
              </button>
            ))}
          </div>
          <div className="columns-2 gap-3 sm:gap-6 lg:columns-3 [&>*]:mb-3 sm:[&>*]:mb-6">
            {visibleGallery.map((item) => (
              <div key={item.image} className={`relative w-full overflow-hidden rounded-2xl ${item.height}`}>
                <Image
                  src={item.image}
                  alt={item.category}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PLAN YOUR VISIT */}
      <section className="bg-white px-6 py-16 lg:px-[100px] lg:py-[120px]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-16">
          <div className="flex flex-col items-center gap-4 text-center">
            <h2 className="font-serif text-4xl font-bold leading-[1.1] text-[#6b1f1f] lg:text-[48px]">
              {"Plan Your Visit"}
            </h2>
            <Ornament />
          </div>
          <div className="mx-auto grid w-full max-w-[1200px] gap-8 sm:gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:items-start lg:gap-16">
            <div className="flex w-full flex-col gap-3 sm:gap-4">
              {visitFacts.map((fact) => (
                <div key={fact.label} className="flex items-center gap-5 rounded-xl bg-[#fdf6ec] p-5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white">
                    <fact.icon className="h-5 w-5 text-[#6b1f1f]" aria-hidden />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <p className="text-xs font-bold uppercase text-[#e87722]">{fact.label}</p>
                    <p className="text-[15px] text-[#6b1f1f]">{fact.value}</p>
                  </div>
                </div>
              ))}
              <SourceNote />
            </div>
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border-[6px] border-[#d4af37]/25 sm:border-8 lg:sticky lg:top-32">
              <Image
                src="/images/baba-shyam/map.png"
                alt="Illustrated map of Khatu Shyam Temple and Shyam Kund"
                fill
                sizes="(min-width: 1024px) 677px, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* WORDS OF DIVINE WISDOM CAROUSEL */}
      <section className="relative flex min-h-[686px] w-full flex-col items-center justify-center overflow-hidden bg-maroon px-6 py-16 lg:px-[100px]">
        <Image
          src="/images/baba-shyam/testimonial-bg.png"
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
        />
        <div className="relative flex w-full max-w-[1440px] flex-col items-center gap-14">
          <h2 className="font-serif text-4xl font-bold leading-[1.1] text-[#3e1815] lg:text-[48px]">
            {"Words of Divine Wisdom"}
          </h2>
          <WisdomCarousel items={WISDOM} />
        </div>
      </section>

      {/* AD - LARGE BANNER */}
      <AdSlot size="banner" cta={"Explore"} />
    </>
  );
}
