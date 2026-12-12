"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, ChevronDown, ClipboardList, Gift, HandHeart, ReceiptText, Images, Award } from "lucide-react";
import RegistrationFeeCard from "@/components/payments/RegistrationFeeCard";
import { cn } from "@/lib/utils";

/** What opens with the full account. */
const OPENS = [
  { icon: ReceiptText, text: "Payments, receipts and every seva you give" },
  { icon: Gift, text: "Refer & Earn, with points for you and your friends" },
  { icon: Award, text: "Your appreciation certificate" },
  { icon: Images, text: "Your seva gallery, and messages in your profile" },
];

/**
 * For a volunteer-only account (free, and nothing else done yet): the three ways to do more. Any one of them opens the
 * full profile by itself; there is nothing to switch. Becoming a member is the registration fee, shown here in place.
 */
export default function VolunteerUpgrade({ onRegistrations }: { onRegistrations: () => void }) {
  const [member, setMember] = useState(false);
  const way = "group flex items-center gap-3 rounded-xl border border-[#e0b94f]/60 bg-white px-4 py-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-md";
  const dot = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f47700] to-[#ff9417] text-white";

  return (
    <section aria-labelledby="volunteer-more" className="overflow-hidden rounded-2xl border border-[#d4af37]/40 bg-gradient-to-br from-[#fff8ec] via-[#fdf0d8] to-[#fde9c8] shadow-sm">
      <div className="p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#e47105]">{"Your volunteer account is free"}</p>
        <h2 id="volunteer-more" className="mt-1 font-serif text-2xl font-bold text-maroon">
          {"Want to do more?"}
        </h2>
        <p className="mt-1 max-w-[640px] text-sm leading-relaxed text-[#595656]">
          {"Give a seva, pay the membership fee, or register as an artist, temple or mandal. Do any one, and your full profile opens with the same login:"}
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {OPENS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2 text-[13px] text-[#3e1815]">
              <Icon className="h-4 w-4 shrink-0 text-[#e47105]" aria-hidden />
              {text}
            </li>
          ))}
        </ul>

        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <Link href="/seva#give-seva" className={way}>
            <span className={dot}>
              <HandHeart className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-maroon">{"Give a seva"}</span>
              <span className="block text-[11px] text-[#7a746e]">{"Food, cows, children, water…"}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
          <button type="button" onClick={() => setMember((v) => !v)} aria-expanded={member} className={way}>
            <span className={dot}>
              <BadgeCheck className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-maroon">{"Pay the membership fee"}</span>
              <span className="block text-[11px] text-[#7a746e]">{"Membership card valid for a year"}</span>
            </span>
            <ChevronDown className={cn("h-4 w-4 shrink-0 text-primary transition-transform", member && "rotate-180")} aria-hidden />
          </button>
          <button type="button" onClick={onRegistrations} className={way}>
            <span className={dot}>
              <ClipboardList className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-maroon">{"Register with us"}</span>
              <span className="block text-[11px] text-[#7a746e]">{"Artist, temple, dharamshala, mandal"}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-1" aria-hidden />
          </button>
        </div>
      </div>
      {member && (
        <div className="border-t border-[#d4af37]/30 bg-white/60 p-4 sm:p-5">
          <RegistrationFeeCard />
        </div>
      )}
    </section>
  );
}
