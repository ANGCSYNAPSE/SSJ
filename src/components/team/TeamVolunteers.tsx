"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { HandHeart, MapPin, Search } from "lucide-react";
import { volunteersApi, type PublicVolunteer } from "@/lib/api";
import { asWritten, displayPersonName, useCopy } from "@/lib/hindi";

const EN = {
  eyebrow: "Seva with love",
  title: "Our Volunteers",
  text: "Devotees who give their time to serve Baba Shyam's devotees: at events, bhandaras and seva drives near them.",
  count: (n: number) => `${n} ${n === 1 ? "volunteer" : "volunteers"}`,
  search: "Search by name or city",
  none: "No volunteer matches your search.",
  empty: "Our volunteers will be shown here soon.",
  join: "Become a volunteer",
  more: (n: number) => `Show ${n} more`,
};
const HI: typeof EN = {
  eyebrow: "प्रेम से सेवा",
  title: "हमारे स्वयंसेवक",
  text: "वे श्रद्धालु जो बाबा श्याम के भक्तों की सेवा में अपना समय देते हैं: अपने पास के आयोजनों, भंडारों और सेवा कार्यों में।",
  count: (n) => `${n} स्वयंसेवक`,
  search: "नाम या शहर से खोजें",
  none: "आपकी खोज से कोई स्वयंसेवक नहीं मिला।",
  empty: "हमारे स्वयंसेवक जल्द ही यहाँ दिखेंगे।",
  join: "स्वयंसेवक बनें",
  more: (n) => `${n} और देखें`,
};

const PAGE = 24;

/** The approved volunteers, below the teams: photo, name, city and the seva they chose. No contact details are shown. */
export default function TeamVolunteers() {
  const { t, hindi } = useCopy(EN, HI);
  const [data, setData] = useState<{ total: number; items: PublicVolunteer[] } | null>(null);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    let cancelled = false;
    volunteersApi
      .list()
      .then((d) => !cancelled && setData(d))
      .catch(() => !cancelled && setData({ total: 0, items: [] }));
    return () => {
      cancelled = true;
    };
  }, []);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const items = data?.items ?? [];
    return q ? items.filter((v) => [v.name, v.city, v.state].some((x) => x?.toLowerCase().includes(q))) : items;
  }, [data, query]);

  // nothing to show yet: the section stays out of the way
  if (!data) return null;

  return (
    <section className="bg-[#fff8ee] px-6 py-14 lg:px-20 lg:py-16">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c0620a]">{t.eyebrow}</p>
            <h2 className="font-serif text-3xl font-bold text-[#3e1815]">{t.title}</h2>
            <p className="mt-1 max-w-[640px] text-sm text-[#6b5a4e]">{t.text}</p>
          </div>
          <div className="flex items-center gap-3">
            {data.total > 0 && <span className="rounded-full bg-[#fff1dc] px-3 py-1.5 text-xs font-bold text-[#7a1f1f]">{t.count(data.total)}</span>}
            <Link href="/signup?register=volunteer" className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:brightness-105">
              <HandHeart className="h-4 w-4" aria-hidden />
              {t.join}
            </Link>
          </div>
        </div>

        {data.items.length === 0 ? (
          <p className="rounded-2xl border border-[rgba(212,175,55,0.3)] bg-white px-6 py-10 text-center text-sm text-[#6b6b6b]">{t.empty}</p>
        ) : (
          <>
            {data.items.length > 8 && (
              <label className="flex max-w-[360px] items-center gap-2 rounded-xl border border-[rgba(212,175,55,0.4)] bg-white px-3 py-2.5">
                <Search className="h-4 w-4 text-[#8a7d72]" aria-hidden />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShown(PAGE);
                  }}
                  placeholder={t.search}
                  aria-label={t.search}
                  className="w-full bg-transparent text-sm outline-none placeholder:text-[#a99a8c]"
                />
              </label>
            )}
            {list.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#6b6b6b]">{t.none}</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {list.slice(0, shown).map((v) => (
                  <li key={v.id} className="flex flex-col items-center gap-2 rounded-2xl border border-[rgba(212,175,55,0.3)] bg-white px-3 py-4 text-center shadow-[0_8px_20px_rgba(139,0,0,0.05)]">
                    {v.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={v.photoUrl} alt="" loading="lazy" className="h-16 w-16 rounded-full border-2 border-[#f0c46a] object-cover" />
                    ) : (
                      <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#f0c46a] bg-[#fff1dc] font-serif text-xl font-bold text-[#7a1f1f]" aria-hidden>
                        {v.name.trim().charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span {...asWritten(hindi, "block w-full truncate font-serif text-[15px] font-bold text-[#3e1815]")}>{displayPersonName(v.name, hindi)}</span>
                    {(v.city || v.state) && (
                      <span className="flex max-w-full items-center gap-1 text-xs text-[#6b5a4e]">
                        <MapPin className="h-3 w-3 shrink-0" aria-hidden />
                        <span className="truncate">{[v.city, v.state].filter(Boolean).join(", ")}</span>
                      </span>
                    )}
                    {v.seva[0] && (
                      <span className="max-w-full truncate rounded-full bg-[#fff1d8] px-2.5 py-0.5 text-[11px] font-semibold text-[#7a1f1f]">
                        {v.seva[0]}
                        {v.seva.length > 1 && ` +${v.seva.length - 1}`}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {list.length > shown && (
              <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mx-auto rounded-lg border border-[#7a1f1f]/30 px-5 py-2.5 text-sm font-bold text-[#7a1f1f] transition hover:bg-[#fff1dc]">
                {t.more(Math.min(PAGE, list.length - shown))}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
