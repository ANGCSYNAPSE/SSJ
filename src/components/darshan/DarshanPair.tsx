import DarshanSchedule from "@/components/darshan/DarshanSchedule";
import LiveDarshanCard from "@/components/darshan/LiveDarshanCard";

function Heading({ title, text, compact }: { title: string; text: string; compact?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className={compact ? "font-serif text-2xl font-semibold leading-[1.15] text-white lg:text-[30px]" : "font-serif text-3xl font-semibold leading-[1.15] text-white lg:text-[40px]"}>{title}</h2>
      <span aria-hidden className="h-1 w-16 rounded-full bg-[#d4af37]" />
      <p className={compact ? "max-w-[520px] text-sm leading-relaxed text-white/85" : "max-w-[560px] text-base leading-relaxed text-white/85"}>{text}</p>
    </div>
  );
}

/**
 * "Live Aarti" and "Daily Darshan" side by side: each with its own heading and a line about it, then the player and the
 * timetable, which begin and end level with one another. On a phone each heading sits above its own card. `compact` is the
 * smaller version used on the home page.
 */
export default function DarshanPair({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`grid ${compact ? "gap-x-6 gap-y-4" : "gap-x-8 gap-y-5"} lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-[auto_1fr]`}>
      <Heading compact={compact} title="Live Aarti" text="Watch the aarti of Baba Shyam from Shri Shyam Mandir, Khatushyamji. When an aarti begins, it is streamed here live." />
      <LiveDarshanCard />
      <div className={compact ? "mt-6 lg:mt-0" : "mt-8 lg:mt-0"}>
        <Heading compact={compact} title="Daily Darshan" text="The daily aarti timings for your darshan at the mandir, for the winter and the summer months." />
      </div>
      <DarshanSchedule />
    </div>
  );
}
