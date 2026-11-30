"use client";

import { Check } from "lucide-react";
import CertificatePreview from "@/components/certificate/CertificatePreview";
import { DESIGNS, DESIGN_IDS, type CertificateData, type CertificateDesign, type CertificateLang } from "@/lib/certificate";
import { asWritten, useHindi } from "@/lib/hindi";
import { cn } from "@/lib/utils";

/** The designs as small pictures of the person's own certificate; pressing one chooses it. */
export default function DesignPicker({ data, lang, value, onChoose, className }: { data: CertificateData; lang: CertificateLang; value: CertificateDesign; onChoose: (design: CertificateDesign) => void; className?: string }) {
  const hindi = useHindi();
  return (
    <div key={String(hindi)} role="group" aria-label={hindi ? "प्रमाणपत्र का डिज़ाइन" : "Certificate design"} className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3", className)}>
      {DESIGN_IDS.map((id) => {
        const on = id === value;
        return (
          <button key={id} type="button" onClick={() => onChoose(id)} aria-pressed={on} className={cn("group flex flex-col gap-1.5 rounded-xl border-2 bg-white p-1.5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md", on ? "border-[#e47105] shadow-md" : "border-[#ecdfc4]")}>
            <span className="relative block overflow-hidden rounded-lg">
              <CertificatePreview data={data} lang={lang} design={id} scale={0.14} />
              {id === "shyam" && <span {...asWritten(hindi, "absolute left-1 top-1 rounded-full bg-[#6b1f1f] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white")}>{hindi ? "मुख्य" : "Default"}</span>}
            </span>
            <span className="notranslate flex items-center justify-between gap-1 px-1 text-xs font-bold text-[#6b1f1f]" translate="no">
              <span className="truncate">{hindi ? DESIGNS[id].nameHi : DESIGNS[id].name}</span>
              {on && <Check className="h-3.5 w-3.5 shrink-0 text-[#e47105]" aria-hidden />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
