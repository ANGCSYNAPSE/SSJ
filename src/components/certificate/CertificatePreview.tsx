"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { drawCertificate, type CertificateData, type CertificateDesign, type CertificateLang } from "@/lib/certificate";

/**
 * The certificate as it will print, in the chosen design, shown at the width it is given. `scale` is how finely it is drawn
 * (1 is the printing size); a small picture needs far less. `onDrawn` hands over the drawing.
 */
export default function CertificatePreview({ data, lang, design = "shyam", scale = 0.5, onDrawn }: { data: CertificateData; lang: CertificateLang; design?: CertificateDesign; scale?: number; onDrawn?: (canvas: HTMLCanvasElement | null) => void }) {
  const holder = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<"drawing" | "ready" | "failed">("drawing");
  const drawn = useRef(onDrawn);
  drawn.current = onDrawn;
  const { name, memberId, since, city } = data;

  useEffect(() => {
    let cancelled = false;
    setState("drawing");
    drawn.current?.(null);
    drawCertificate({ name, memberId, since, city }, lang, design, scale)
      .then((canvas) => {
        if (cancelled || !holder.current) return;
        canvas.style.width = "100%";
        canvas.style.height = "auto";
        canvas.style.display = "block";
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", lang === "hi" ? `${name} का सम्मान पत्र` : `Certificate of appreciation for ${name}`);
        holder.current.replaceChildren(canvas);
        setState("ready");
        drawn.current?.(canvas);
      })
      .catch(() => !cancelled && setState("failed"));
    return () => {
      cancelled = true;
    };
  }, [name, memberId, since, city, lang, design, scale]);

  return (
    <span className="relative block aspect-[3508/2480] w-full overflow-hidden bg-white">
      <span ref={holder} className="notranslate block" translate="no" />
      {state !== "ready" && (
        <span className="absolute inset-0 flex items-center justify-center">
          {state === "drawing" ? (
            <Loader2 className="h-6 w-6 animate-spin text-[#e47105]" aria-label={lang === "hi" ? "प्रमाणपत्र बन रहा है" : "Preparing the certificate"} />
          ) : (
            <span className="notranslate px-3 text-center text-xs text-red-700" translate="no">{lang === "hi" ? "प्रमाणपत्र नहीं बन सका। कृपया पेज दोबारा खोलें।" : "The certificate could not be drawn. Please reload the page."}</span>
          )}
        </span>
      )}
    </span>
  );
}
