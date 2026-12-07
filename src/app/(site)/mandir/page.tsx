import Image from "next/image";

/**
 * The Mandir page. Only its heading for now: what goes inside is still to be decided, and is added when it is.
 */
export default function MandirPage() {
  return (
    <section className="relative -mt-[112px] flex min-h-[520px] w-full items-center justify-center overflow-hidden pt-[112px]">
      <Image src="/images/about/Hero.png" alt="" fill priority sizes="100vw" className="object-cover object-center" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#140505]/40 to-[#140505]/70" />
      <div className="relative flex flex-col items-center gap-4 px-6 text-center">
        <p className="text-xl uppercase tracking-wide text-white/90">{"|| जय श्री श्याम ||"}</p>
        <h1 className="font-serif text-4xl font-bold text-white sm:text-7xl">{"Mandir"}</h1>
        <p className="text-lg font-light text-white/90 sm:text-[22px]">{"मंदिर"}</p>
      </div>
    </section>
  );
}
