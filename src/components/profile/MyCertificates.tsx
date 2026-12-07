"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Award, Clock, Loader2 } from "lucide-react";
import { certificatesApi, type MyCertificate } from "@/lib/api";
import { dateFor } from "@/lib/issuedCertificate";
import NameOnCertificates from "@/components/profile/NameOnCertificates";
import { cn } from "@/lib/utils";

const STATUS: Record<MyCertificate["status"], { label: string; style: string }> = {
  issued: { label: "Valid", style: "bg-[#eaf7ee] text-[#1e7b3a]" },
  pending: { label: "Waiting for approval", style: "bg-[#fff6e0] text-[#8a5a00]" },
  revoked: { label: "Revoked", style: "bg-[#fdf0ef] text-[#8b1d12]" },
  replaced: { label: "Replaced", style: "bg-[#eef0f3] text-[#6b6b6b]" },
  ended: { label: "Ended", style: "bg-[#eef0f3] text-[#6b6b6b]" },
};

/**
 * Every numbered certificate the person holds (events, team appointments, membership, seva, recognition), each opening its
 * own page to view in any language, save, print or share. Also where they write how their name should appear in Hindi:
 * certificates never spell it by themselves.
 */
export default function MyCertificates() {
  const [items, setItems] = useState<MyCertificate[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    certificatesApi
      .mine()
      .then((list) => !cancelled && setItems(list))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section id="my-certificates" className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-[#d4af37]/30 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-maroon">{"My certificates"}</h2>
        <p className="mt-1 text-sm text-[#595656]">{"Certificates the Shyam Jagat Foundation team has issued you, each with its own number that anyone can check."}</p>
      </div>

      {failed ? (
        <p className="text-sm text-[#8b1d12]">{"Your certificates could not be loaded. Please reload the page."}</p>
      ) : !items ? (
        <div className="flex justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-primary" aria-label="Loading" />
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-xl bg-[#fffbf3] px-4 py-5 text-center text-sm text-[#6b4f4f]">
          {"No certificates yet. They appear here when you take part in events, join a team or are recognised for your seva."}
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((c) => (
            <li key={c.id} className="flex items-start gap-3 rounded-xl border border-[#d4af37]/30 bg-[#fffdf8] p-4">
              {c.status === "pending" ? (
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#b8860b]" aria-hidden />
              ) : (
                <Award className={cn("mt-0.5 h-5 w-5 shrink-0", c.status === "issued" ? "text-primary" : "text-[#b5b5b5]")} aria-hidden />
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-sm font-bold text-[#3e1815]">{c.typeName}</p>
                <p className="line-clamp-2 text-xs text-[#595656]">{c.title}</p>
                <p className="text-[11px] text-[#8c8c8c]">
                  <span translate="no" className="notranslate font-mono">
                    {c.number}
                  </span>
                  {" · "}
                  {dateFor(c.issuedAt, "en")}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span className={cn("rounded-md px-2 py-0.5 text-[11px] font-bold", STATUS[c.status].style)}>{STATUS[c.status].label}</span>
                  {c.status !== "pending" && (
                    <Link href={`/certificates/${c.number}`} className="ml-auto rounded-lg border border-primary px-3 py-1 text-xs font-bold text-primary hover:bg-cream">
                      {c.status === "issued" ? "View, save or share" : "View"}
                    </Link>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <NameOnCertificates />
    </section>
  );
}
