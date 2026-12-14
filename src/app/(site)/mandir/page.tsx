import { siteImage } from "@/lib/siteImage";
import Image from "next/image";
import MandirList from "@/components/mandir/MandirList";

/** The Mandir page: Baba Shyam's mandirs across India, as cards; each opens its own page (history, darshan, how to reach). */
export default function MandirPage() {
  return (
    <>
      <section className="relative -mt-[112px] flex min-h-[520px] w-full items-center justify-center overflow-hidden pt-[112px]">
        <Image src={siteImage("/images/about/Hero.png")} alt="" fill priority sizes="100vw" className="object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#140505]/40 to-[#140505]/70" />
        <div className="relative flex flex-col items-center gap-4 px-6 text-center">
          <p className="text-xl uppercase tracking-wide text-white/90">{"|| जय श्री श्याम ||"}</p>
          <h1 className="font-serif text-4xl font-bold text-white sm:text-7xl">{"Mandir"}</h1>
          <p className="text-lg font-light text-white/90 sm:text-[22px]">{"मंदिर"}</p>
        </div>
      </section>

      <section className="bg-cream px-6 py-14 lg:px-20 lg:py-20">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-10">
          <div className="mx-auto flex max-w-[760px] flex-col items-center gap-3 text-center">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#c2570c]">{"Baba Shyam Mandir"}</p>
            <h2 className="font-serif text-3xl font-bold text-maroon sm:text-[42px]">{"Visit Baba Shyam's dhams"}</h2>
            <p className="text-[15px] leading-relaxed text-[#595656] sm:text-base">
              {"From the main dham at Khatu in Rajasthan to temples in Haryana, Bengal and Assam: open a mandir to read its story, darshan and aarti times, and how to reach it."}
            </p>
          </div>
          <MandirList />
          <p className="text-center text-xs text-[#8c8c8c]">
            {"Details are gathered from public sources. Timings change with seasons and festivals, so please confirm with the mandir before you travel."}
          </p>
        </div>
      </section>
    </>
  );
}
